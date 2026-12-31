/**
 * [INPUT]: 依赖 antd Drawer/Form/Steps/Alert/Button、@tanstack/react-query、@/api/plating、PlainPlateSelector、SlotImageUploader、PlateMetaFormFields 与 plate-form-utils。
 * [OUTPUT]: 导出新建器物抽屉组件 CreatePlateDrawer。
 * [POS]: 编排关联素盘选择（自动继承器型/形状/视角）、纹理与完整盘双图直传（含完整盘 WebP 缩略图）及器物参数发布闭环。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App as AntdApp, Button, Divider, Drawer, Form, Space, Steps, Typography } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import {
  createPlatingAsset,
  listPlainPlates,
  plainPlatesQueryKeys,
  platingAssetsQueryKeys,
} from '@/api/plating'
import PlainPlateSelector from '@/pages/plating/PlainPlateSelector'
import PlateMetaFormFields from '@/pages/plating/PlateMetaFormFields'
import SlotImageUploader, {
  createEmptySlotUploadState,
  revokeSlotPreviewUrls,
  type SlotUploadItemState,
  type SlotUploadStateMap,
} from '@/pages/plating/SlotImageUploader'
import {
  DEFAULT_PLATE_FORM_VALUES,
  formValuesToPlateMeta,
  type PlateFormValues,
  uploadPreparedSlotImage,
} from '@/pages/plating/plate-form-utils'
import {
  VESSEL_UPLOAD_SLOTS,
  type PlainPlateDto,
  type VesselUploadSlot,
} from '@/types/plating'

type CreatePlateDrawerProps = {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

type SubmitStage = 'idle' | 'texture' | 'complete' | 'saving'

const STAGE_STEP_INDEX: Record<Exclude<SubmitStage, 'idle'>, number> = {
  texture: 0,
  complete: 1,
  saving: 2,
}

export default function CreatePlateDrawer({
  open,
  onClose,
  onCreated,
}: CreatePlateDrawerProps) {
  const [form] = Form.useForm<PlateFormValues>()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const [slotState, setSlotState] = useState<SlotUploadStateMap<VesselUploadSlot>>(() =>
    createEmptySlotUploadState(VESSEL_UPLOAD_SLOTS),
  )
  const slotStateRef = useRef<SlotUploadStateMap<VesselUploadSlot>>(slotState)
  slotStateRef.current = slotState

  const [extraMeta, setExtraMeta] = useState<Record<string, unknown>>({})
  const [stage, setStage] = useState<SubmitStage>('idle')
  const [submitError, setSubmitError] = useState<string | null>(null)

  const selectedPlainPlateId = Form.useWatch('plainPlateId', form)

  const plainPlatesQuery = useQuery({
    queryKey: plainPlatesQueryKeys.list({ status: 'active' }),
    queryFn: ({ signal }) => listPlainPlates({ status: 'active' }, signal),
    enabled: open,
  })

  const plainPlates = plainPlatesQuery.data ?? []

  const selectedPlainPlate = useMemo(
    () => plainPlates.find((plate) => plate.id === selectedPlainPlateId) ?? null,
    [plainPlates, selectedPlainPlateId],
  )

  const submitting = stage !== 'idle'
  const anyPreprocessing = slotState.texture.preprocessing || slotState.complete.preprocessing

  const resetAllState = useCallback(() => {
    revokeSlotPreviewUrls(slotStateRef.current)
    setSlotState(createEmptySlotUploadState(VESSEL_UPLOAD_SLOTS))
    setExtraMeta({})
    setSubmitError(null)
    setStage('idle')
    form.setFieldsValue(DEFAULT_PLATE_FORM_VALUES)
  }, [form])

  useEffect(() => {
    if (open) {
      form.setFieldsValue(DEFAULT_PLATE_FORM_VALUES)
      setSubmitError(null)
      setStage('idle')
    }
  }, [form, open])

  useEffect(() => {
    return () => {
      revokeSlotPreviewUrls(slotStateRef.current)
    }
  }, [])

  const handleSelectPlainPlate = useCallback(
    (plate: PlainPlateDto | null) => {
      if (!plate) return
      form.setFieldsValue({
        vesselType: plate.vesselType,
        shape: plate.shape,
        innerShape: plate.innerShape ?? undefined,
        viewAngle: plate.viewAngle,
      })
      setSubmitError(null)
    },
    [form],
  )

  const handleChangeSlot = useCallback(
    (slot: VesselUploadSlot, updater: (prev: SlotUploadItemState) => SlotUploadItemState) => {
      setSlotState((prev) => ({
        ...prev,
        [slot]: updater(prev[slot]),
      }))
      setSubmitError(null)
    },
    [],
  )

  const handleFileSelected = useCallback(
    (slot: VesselUploadSlot, file: File) => {
      if (slot !== 'complete') return
      const currentName = form.getFieldValue('name') as string | undefined
      if (!currentName || !currentName.trim()) {
        const stem = file.name.replace(/\.[^/.]+$/, '').trim()
        if (stem) {
          form.setFieldValue('name', stem.slice(0, 100))
        }
      }
    },
    [form],
  )

  const handleClose = () => {
    if (submitting) return
    resetAllState()
    onClose()
  }

  const handleSubmit = async () => {
    setSubmitError(null)

    // 先校验纹理图与完整盘子图是否全部上传完成
    const missingSlots: VesselUploadSlot[] = []
    for (const slot of VESSEL_UPLOAD_SLOTS) {
      if (!slotState[slot].prepared) {
        missingSlots.push(slot)
      }
    }

    if (missingSlots.length > 0) {
      setSlotState((prev) => {
        const next = { ...prev }
        for (const slot of missingSlots) {
          next[slot] = { ...next[slot], error: '请上传该槽位图片' }
        }
        return next
      })
      setSubmitError('纹理图与完整盘子图两张素材均须上传后方可发布')
      return
    }

    let values: PlateFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }

    if (!values.plainPlateId) {
      setSubmitError('请先选择一个关联素盘')
      return
    }

    const texturePrepared = slotState.texture.prepared!
    const completePrepared = slotState.complete.prepared!

    try {
      // 依次上传纹理图与完整盘子图（含缩略图）至对象存储
      setStage('texture')
      const textureImage = await uploadPreparedSlotImage('texture', texturePrepared)

      setStage('complete')
      const completeImage = await uploadPreparedSlotImage('complete', completePrepared)

      const uploadedAt = new Date().toISOString()

      // 落库并发布器物
      setStage('saving')
      await createPlatingAsset({
        code: values.code?.trim() || undefined,
        name: values.name.trim(),
        nameEn: values.nameEn?.trim() || null,
        sortOrder: Number.isFinite(values.sortOrder) ? values.sortOrder : 0,
        plainPlateId: values.plainPlateId,
        textureImage,
        completeImage,
        uploadedAt,
        meta: formValuesToPlateMeta(values, extraMeta),
      })

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: platingAssetsQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: plainPlatesQueryKeys.all }),
      ])
      message.success('器物已发布到前端')
      resetAllState()
      onCreated()
    } catch (error) {
      setSubmitError(extractErrorMessage(error, '上传或发布失败，请重试'))
    } finally {
      setStage('idle')
    }
  }

  return (
    <Drawer
      title="新建器物"
      open={open}
      onClose={handleClose}
      width={760}
      maskClosable={!submitting}
      closable={!submitting}
      destroyOnClose={false}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <Button onClick={handleClose} disabled={submitting}>
            取消
          </Button>
          <Button
            type="primary"
            loading={submitting}
            disabled={anyPreprocessing}
            onClick={handleSubmit}
          >
            确认并发布
          </Button>
        </div>
      }
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {submitting && (
          <Steps
            size="small"
            current={STAGE_STEP_INDEX[stage]}
            items={[
              { title: '上传纹理图' },
              { title: '上传完整盘与缩略图' },
              { title: '写入并发布' },
            ]}
          />
        )}

        {submitError && <Alert type="error" showIcon message={submitError} />}

        <Form<PlateFormValues>
          form={form}
          layout="vertical"
          disabled={submitting}
          initialValues={DEFAULT_PLATE_FORM_VALUES}
        >
          {/* 区块 1：选择关联素盘 */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                marginBottom: 10,
                gap: 8,
              }}
            >
              <Typography.Text strong style={{ fontSize: 15 }}>
                1. 选择关联素盘（必填）
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                复用素盘底图并自动继承器皿类型、形状与视角
              </Typography.Text>
            </div>

            <Form.Item
              name="plainPlateId"
              rules={[{ required: true, message: '请选择一个关联素盘' }]}
              style={{ marginBottom: 0 }}
            >
              <PlainPlateSelector
                plainPlates={plainPlates}
                loading={plainPlatesQuery.isPending}
                disabled={submitting}
                onSelectPlate={handleSelectPlainPlate}
              />
            </Form.Item>
          </div>

          <Divider style={{ margin: '16px 0' }} />

          {/* 区块 2：上传纹理图与完整盘子图 */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                marginBottom: 10,
                gap: 8,
              }}
            >
              <Typography.Text strong style={{ fontSize: 15 }}>
                2. 上传纹理图与完整盘子图（全部必填）
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                素盘底图已由所选素盘提供，无需重复上传
              </Typography.Text>
            </div>

            <SlotImageUploader
              key={open ? 'open' : 'closed'}
              slots={VESSEL_UPLOAD_SLOTS}
              state={slotState}
              onChangeSlot={handleChangeSlot}
              onFileSelected={handleFileSelected}
              disabled={submitting}
              required
            />
          </div>

          <Divider style={{ margin: '16px 0' }} />

          {/* 区块 3：器物参数表单 */}
          <PlateMetaFormFields
            form={form}
            mode="create"
            disabled={submitting}
            selectedPlainPlate={selectedPlainPlate}
            onExtraMetaMerged={(incoming) =>
              setExtraMeta((prev) => ({ ...prev, ...incoming }))
            }
          />
        </Form>
      </Space>
    </Drawer>
  )
}
