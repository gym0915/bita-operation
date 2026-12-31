/**
 * [INPUT]: 依赖 antd Drawer/Form/Alert/Button/Tag、@tanstack/react-query、@/api/plating、PlainPlateSelector、SlotImageUploader、PlateMetaFormFields 与 plate-form-utils。
 * [OUTPUT]: 导出编辑器物抽屉组件 EditPlateDrawer。
 * [POS]: 切换器物关联素盘、基础信息、发布状态、vessels.json 参数，并支持按需重新上传替换纹理图或完整盘子图。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App as AntdApp, Button, Divider, Drawer, Form, Space, Tag, Typography } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import {
  listPlainPlates,
  plainPlatesQueryKeys,
  platingAssetsQueryKeys,
  updatePlatingAsset,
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
  formValuesToPlateMeta,
  plateDtoToFormValues,
  type PlateFormValues,
  uploadPreparedSlotImage,
} from '@/pages/plating/plate-form-utils'
import {
  VESSEL_UPLOAD_SLOTS,
  type PlainPlateDto,
  type PlatingAssetDto,
  type PlatingAssetUpdateRequest,
  type VesselUploadSlot,
} from '@/types/plating'

type EditPlateDrawerProps = {
  asset: PlatingAssetDto | null
  onClose: () => void
}

export default function EditPlateDrawer({ asset, onClose }: EditPlateDrawerProps) {
  const [form] = Form.useForm<PlateFormValues>()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const [slotState, setSlotState] = useState<SlotUploadStateMap<VesselUploadSlot>>(() =>
    createEmptySlotUploadState(VESSEL_UPLOAD_SLOTS),
  )
  const slotStateRef = useRef<SlotUploadStateMap<VesselUploadSlot>>(slotState)
  slotStateRef.current = slotState

  const [extraMeta, setExtraMeta] = useState<Record<string, unknown>>({})
  const [submitting, setSubmitting] = useState(false)
  const [progressLabel, setProgressLabel] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const selectedPlainPlateId = Form.useWatch('plainPlateId', form)

  const plainPlatesQuery = useQuery({
    queryKey: plainPlatesQueryKeys.list({}),
    queryFn: ({ signal }) => listPlainPlates({}, signal),
    enabled: Boolean(asset),
  })

  const plainPlates = plainPlatesQuery.data ?? []

  const selectedPlainPlate = useMemo(
    () => plainPlates.find((plate) => plate.id === selectedPlainPlateId) ?? null,
    [plainPlates, selectedPlainPlateId],
  )

  const anyPreprocessing = slotState.texture.preprocessing || slotState.complete.preprocessing

  const clearSlots = useCallback(() => {
    revokeSlotPreviewUrls(slotStateRef.current)
    setSlotState(createEmptySlotUploadState(VESSEL_UPLOAD_SLOTS))
  }, [])

  useEffect(() => {
    if (asset) {
      const mapped = plateDtoToFormValues(asset)
      form.setFieldsValue(mapped.values)
      setExtraMeta(mapped.extraMeta)
      clearSlots()
      setSubmitError(null)
      setProgressLabel(null)
    }
  }, [asset, clearSlots, form])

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

  const handleClose = () => {
    if (submitting) return
    clearSlots()
    onClose()
  }

  const handleSubmit = async () => {
    if (!asset) return
    setSubmitError(null)

    let values: PlateFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }

    setSubmitting(true)
    try {
      const payload: PlatingAssetUpdateRequest = {
        name: values.name.trim(),
        nameEn: values.nameEn?.trim() || null,
        sortOrder: Number.isFinite(values.sortOrder) ? values.sortOrder : 0,
        status: values.status ?? asset.status,
        meta: formValuesToPlateMeta(values, extraMeta),
      }

      // 仅在切换素盘时提交新的关联。
      if (values.plainPlateId !== asset.plainPlateId) {
        payload.plainPlateId = values.plainPlateId
      }

      if (slotState.texture.prepared) {
        setProgressLabel('正在上传新的纹理图...')
        payload.textureImage = await uploadPreparedSlotImage('texture', slotState.texture.prepared)
      }

      if (slotState.complete.prepared) {
        setProgressLabel('正在上传新的完整盘子图与缩略图...')
        payload.completeImage = await uploadPreparedSlotImage(
          'complete',
          slotState.complete.prepared,
        )
      }

      setProgressLabel('正在保存器物修改...')
      await updatePlatingAsset(asset.id, payload)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: platingAssetsQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: plainPlatesQueryKeys.all }),
      ])
      message.success('器物信息已更新')
      clearSlots()
      onClose()
    } catch (error) {
      setSubmitError(extractErrorMessage(error, '保存修改失败，请重试'))
    } finally {
      setSubmitting(false)
      setProgressLabel(null)
    }
  }

  return (
    <Drawer
      title={
        asset ? (
          <Space size={8}>
            <span>编辑器物 · {asset.name}</span>
            <Tag style={{ margin: 0, fontFamily: 'ui-monospace, monospace' }}>{asset.code}</Tag>
          </Space>
        ) : (
          '编辑器物'
        )
      }
      open={Boolean(asset)}
      onClose={handleClose}
      width={760}
      maskClosable={!submitting}
      closable={!submitting}
      footer={
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {progressLabel ?? '未重选的图片将保持当前线上版本不变'}
          </Typography.Text>
          <Space size={10}>
            <Button onClick={handleClose} disabled={submitting}>
              取消
            </Button>
            <Button
              type="primary"
              loading={submitting}
              disabled={anyPreprocessing || Object.values(slotState).some((slot) => slot.error)}
              onClick={handleSubmit}
            >
              保存修改
            </Button>
          </Space>
        </div>
      }
    >
      {asset && (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          {submitError && <Alert type="error" showIcon message={submitError} />}

          <Form<PlateFormValues> form={form} layout="vertical" disabled={submitting}>
            {/* 区块 1：关联素盘 */}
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
                  1. 关联素盘（必选）
                </Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  切换素盘将同步更新素盘底图及继承的器型/形状/视角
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
                  currentBoundId={asset.plainPlateId}
                  onSelectPlate={handleSelectPlainPlate}
                />
              </Form.Item>
            </div>

            <Divider style={{ margin: '16px 0' }} />

            {/* 区块 2：素材图片（纹理图 + 完整盘子图） */}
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
                  2. 素材图片（可选替换纹理图或完整盘子图）
                </Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  仅重选的槽位会重新上传至对象存储
                </Typography.Text>
              </div>

              <SlotImageUploader
                key={asset.id}
                slots={VESSEL_UPLOAD_SLOTS}
                state={slotState}
                onChangeSlot={handleChangeSlot}
                existingUrls={{
                  texture: asset.textureImageUrl,
                  complete: asset.imageUrl,
                }}
                disabled={submitting}
                required={false}
              />
            </div>

            <Divider style={{ margin: '16px 0' }} />

            {/* 区块 3：器物参数表单 */}
            <PlateMetaFormFields
              form={form}
              mode="edit"
              disabled={submitting}
              selectedPlainPlate={selectedPlainPlate}
              onExtraMetaMerged={(incoming) =>
                setExtraMeta((prev) => ({ ...prev, ...incoming }))
              }
            />
          </Form>
        </Space>
      )}
    </Drawer>
  )
}
