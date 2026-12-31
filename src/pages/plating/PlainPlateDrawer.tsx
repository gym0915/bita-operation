/**
 * [INPUT]: 依赖 antd Drawer/Form/Input/InputNumber/Select/AutoComplete/Radio/Alert/Button、@tanstack/react-query、@/api/plating、@/lib/constants、SlotImageUploader 与 plate-form-utils。
 * [OUTPUT]: 导出素盘新建与编辑一体化抽屉组件 PlainPlateDrawer。
 * [POS]: 编排素盘底图上传（复用 slot=plain 预签名直传）与基础物理参数（器型/形状/内圈/视角/排序/状态）落库流程。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  App as AntdApp,
  AutoComplete,
  Button,
  Col,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd'
import { useCallback, useEffect, useRef, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import {
  createPlainPlate,
  plainPlatesQueryKeys,
  platingAssetsQueryKeys,
  updatePlainPlate,
} from '@/api/plating'
import {
  PLAIN_PLATE_INNER_SHAPE_OPTIONS,
  VESSEL_SHAPE_OPTIONS,
  VESSEL_TYPE_OPTIONS,
  VESSEL_VIEW_ANGLE_OPTIONS,
} from '@/lib/constants'
import SlotImageUploader, {
  createEmptySlotUploadState,
  revokeSlotPreviewUrls,
  type SlotUploadItemState,
  type SlotUploadStateMap,
} from '@/pages/plating/SlotImageUploader'
import { uploadPreparedSlotImage } from '@/pages/plating/plate-form-utils'
import type {
  PlainPlateDto,
  PlainPlateShape,
  PlainPlateStatus,
  PlainPlateUpdateRequest,
  PlainPlateVesselType,
} from '@/types/plating'

const PLAIN_ONLY_SLOTS = ['plain'] as const
type PlainOnlySlot = (typeof PLAIN_ONLY_SLOTS)[number]

type PlainPlateFormValues = {
  name: string
  code?: string
  status?: PlainPlateStatus
  sortOrder: number
  vesselType: PlainPlateVesselType
  shape: PlainPlateShape
  innerShape?: PlainPlateShape | null
  viewAngle: string
}

const DEFAULT_PLAIN_PLATE_FORM_VALUES: PlainPlateFormValues = {
  name: '',
  code: '',
  status: 'active',
  sortOrder: 0,
  vesselType: 'plate',
  shape: 'circle',
  innerShape: 'circle',
  viewAngle: 'top',
}

type PlainPlateDrawerProps = {
  open: boolean
  editingPlate: PlainPlateDto | null
  onClose: () => void
  onSaved: (mode: 'create' | 'edit') => void
}

export default function PlainPlateDrawer({
  open,
  editingPlate,
  onClose,
  onSaved,
}: PlainPlateDrawerProps) {
  const isEdit = Boolean(editingPlate)
  const [form] = Form.useForm<PlainPlateFormValues>()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const [slotState, setSlotState] = useState<SlotUploadStateMap<PlainOnlySlot>>(() =>
    createEmptySlotUploadState(PLAIN_ONLY_SLOTS),
  )
  const slotStateRef = useRef(slotState)
  slotStateRef.current = slotState

  const [submitting, setSubmitting] = useState(false)
  const [progressLabel, setProgressLabel] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const clearSlots = useCallback(() => {
    revokeSlotPreviewUrls(slotStateRef.current)
    setSlotState(createEmptySlotUploadState(PLAIN_ONLY_SLOTS))
  }, [])

  useEffect(() => {
    if (!open) return
    clearSlots()
    setSubmitError(null)
    setProgressLabel(null)
    if (editingPlate) {
      form.setFieldsValue({
        name: editingPlate.name,
        code: editingPlate.code,
        status: editingPlate.status,
        sortOrder: editingPlate.sortOrder,
        vesselType: editingPlate.vesselType,
        shape: editingPlate.shape,
        innerShape: editingPlate.innerShape ?? undefined,
        viewAngle: editingPlate.viewAngle,
      })
    } else {
      form.setFieldsValue(DEFAULT_PLAIN_PLATE_FORM_VALUES)
    }
  }, [clearSlots, editingPlate, form, open])

  useEffect(() => {
    return () => {
      revokeSlotPreviewUrls(slotStateRef.current)
    }
  }, [])

  const handleChangeSlot = useCallback(
    (slot: PlainOnlySlot, updater: (prev: SlotUploadItemState) => SlotUploadItemState) => {
      setSlotState((prev) => ({
        ...prev,
        [slot]: updater(prev[slot]),
      }))
      setSubmitError(null)
    },
    [],
  )

  const handleFileSelected = useCallback(
    (_slot: PlainOnlySlot, file: File) => {
      if (isEdit) return
      const currentName = form.getFieldValue('name') as string | undefined
      if (!currentName || !currentName.trim()) {
        const stem = file.name.replace(/\.[^/.]+$/, '').trim()
        if (stem) {
          form.setFieldValue('name', stem.slice(0, 100))
        }
      }
    },
    [form, isEdit],
  )

  const handleClose = () => {
    if (submitting) return
    clearSlots()
    setSubmitError(null)
    onClose()
  }

  const handleSubmit = async () => {
    setSubmitError(null)

    if (!isEdit && !slotState.plain.prepared) {
      setSlotState((prev) => ({
        ...prev,
        plain: { ...prev.plain, error: '请上传素盘底图' },
      }))
      setSubmitError('请先上传素盘底图后再保存')
      return
    }

    let values: PlainPlateFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }

    setSubmitting(true)
    try {
      if (editingPlate) {
        const payload: PlainPlateUpdateRequest = {
          name: values.name.trim(),
          status: values.status ?? editingPlate.status,
          sortOrder: Number.isFinite(values.sortOrder) ? values.sortOrder : 0,
          vesselType: values.vesselType,
          shape: values.shape,
          innerShape: values.innerShape || null,
          viewAngle: values.viewAngle.trim() || 'top',
        }

        if (slotState.plain.prepared) {
          setProgressLabel('正在上传新的素盘底图...')
          payload.plainImage = await uploadPreparedSlotImage('plain', slotState.plain.prepared)
        }

        setProgressLabel('正在保存素盘修改...')
        await updatePlainPlate(editingPlate.id, payload)
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: plainPlatesQueryKeys.all }),
          queryClient.invalidateQueries({ queryKey: platingAssetsQueryKeys.all }),
        ])
        message.success('素盘信息已更新')
        clearSlots()
        onSaved('edit')
      } else {
        setProgressLabel('正在上传素盘底图...')
        const plainImage = await uploadPreparedSlotImage('plain', slotState.plain.prepared!)

        setProgressLabel('正在创建素盘...')
        await createPlainPlate({
          code: values.code?.trim() || undefined,
          name: values.name.trim(),
          plainImage,
          vesselType: values.vesselType,
          shape: values.shape,
          innerShape: values.innerShape || null,
          viewAngle: values.viewAngle.trim() || 'top',
          sortOrder: Number.isFinite(values.sortOrder) ? values.sortOrder : 0,
        })
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: plainPlatesQueryKeys.all }),
          queryClient.invalidateQueries({ queryKey: platingAssetsQueryKeys.all }),
        ])
        message.success('素盘已创建并启用')
        clearSlots()
        onSaved('create')
      }
    } catch (error) {
      setSubmitError(extractErrorMessage(error, isEdit ? '保存素盘失败，请重试' : '创建素盘失败，请重试'))
    } finally {
      setSubmitting(false)
      setProgressLabel(null)
    }
  }

  return (
    <Drawer
      title={
        editingPlate ? (
          <Space size={8}>
            <span>编辑素盘 · {editingPlate.name}</span>
            <Tag style={{ margin: 0, fontFamily: 'ui-monospace, monospace' }}>
              {editingPlate.code}
            </Tag>
          </Space>
        ) : (
          '新建素盘'
        )
      }
      open={open}
      onClose={handleClose}
      width={620}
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
            {progressLabel ??
              (isEdit
                ? '未重选素盘图时将保持当前线上底图不变'
                : '上传后将自动提取宽高尺寸并供新建器物引用')}
          </Typography.Text>
          <Space size={10}>
            <Button onClick={handleClose} disabled={submitting}>
              取消
            </Button>
            <Button
              type="primary"
              loading={submitting}
              disabled={slotState.plain.preprocessing || Boolean(slotState.plain.error)}
              onClick={handleSubmit}
            >
              {isEdit ? '保存修改' : '确认创建'}
            </Button>
          </Space>
        </div>
      }
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {submitError && <Alert type="error" showIcon message={submitError} />}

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
              1. 素盘底图（{isEdit ? '可选替换' : '必填'}）
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              同一器型/轮廓下的多个成品器物将复用此素盘底图
            </Typography.Text>
          </div>

          <SlotImageUploader
            key={editingPlate?.id ?? (open ? 'create-open' : 'create-closed')}
            slots={PLAIN_ONLY_SLOTS}
            state={slotState}
            onChangeSlot={handleChangeSlot}
            onFileSelected={handleFileSelected}
            existingUrls={editingPlate ? { plain: editingPlate.imageUrl } : undefined}
            disabled={submitting}
            required={!isEdit}
          />
        </div>

        <Divider style={{ margin: '4px 0' }} />

        <div>
          <Typography.Text strong style={{ fontSize: 15, display: 'block', marginBottom: 12 }}>
            2. 素盘基础信息与物理参数
          </Typography.Text>

          <Form<PlainPlateFormValues>
            form={form}
            layout="vertical"
            disabled={submitting}
            initialValues={DEFAULT_PLAIN_PLATE_FORM_VALUES}
          >
            <Row gutter={12}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="素盘中文名"
                  name="name"
                  rules={[
                    { required: true, whitespace: true, message: '请输入素盘中文名' },
                    { max: 100, message: '名称不超过 100 个字符' },
                  ]}
                >
                  <Input placeholder="例如：标准正圆盘素盘" maxLength={100} />
                </Form.Item>
              </Col>

              {isEdit ? (
                <Col xs={24} sm={12}>
                  <Form.Item label="启用状态" name="status">
                    <Radio.Group optionType="button" buttonStyle="solid">
                      <Radio.Button value="active">已启用</Radio.Button>
                      <Radio.Button value="retired">已停用</Radio.Button>
                    </Radio.Group>
                  </Form.Item>
                </Col>
              ) : (
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="自定义 Code（选填）"
                    name="code"
                    tooltip="留空由后端自动生成唯一编码"
                    rules={[
                      {
                        pattern: /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/,
                        message: '仅支持字母、数字、下划线和短横线，长度 2-64',
                      },
                    ]}
                  >
                    <Input placeholder="留空自动生成，如 plain_plate_round_01" maxLength={64} />
                  </Form.Item>
                </Col>
              )}

              <Col xs={24} sm={12}>
                <Form.Item
                  label="器皿类型（vesselType）"
                  name="vesselType"
                  rules={[{ required: true, message: '请选择器皿类型' }]}
                >
                  <Select options={[...VESSEL_TYPE_OPTIONS]} />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="外轮廓形状（shape）"
                  name="shape"
                  rules={[{ required: true, message: '请选择外轮廓形状' }]}
                >
                  <Select options={[...VESSEL_SHAPE_OPTIONS]} />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="内圈形状（innerShape）"
                  name="innerShape"
                  tooltip="留空表示该素盘无单独内圈形状"
                >
                  <Select
                    allowClear
                    placeholder="留空表示无内圈"
                    options={[...PLAIN_PLATE_INNER_SHAPE_OPTIONS]}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="视角（viewAngle）"
                  name="viewAngle"
                  rules={[
                    { required: true, whitespace: true, message: '请选择或输入视角' },
                    { max: 64, message: '视角不超过 64 个字符' },
                  ]}
                >
                  <AutoComplete options={[...VESSEL_VIEW_ANGLE_OPTIONS]} placeholder="默认 top" />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="排序权重"
                  name="sortOrder"
                  tooltip="数值越小越靠前，支持负数置顶"
                  rules={[{ required: true, message: '请输入排序权重' }]}
                >
                  <InputNumber min={-100000} max={100000} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          </Form>
        </div>
      </Space>
    </Drawer>
  )
}
