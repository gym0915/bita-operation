/**
 * [INPUT]: 依赖 antd Drawer/Form/Input/InputNumber/Select/Radio/Switch/Checkbox/Alert/Button、@tanstack/react-query、@/api/marketing、@/lib/constants、@/lib/format 与 @/types/marketing。
 * [OUTPUT]: 导出新建与编辑营销活动一体化抽屉组件 CampaignFormDrawer。
 * [POS]: 活动运营页「营销活动券」Tab 的配置表单抽屉，严格遵循活动状态机与可编辑字段白名单（草稿全量可编，发布/暂停锁定不可变规则字段）。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  App as AntdApp,
  Button,
  Checkbox,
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
  Switch,
  Typography,
} from 'antd'
import { useEffect, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import { createMarketingCampaign, marketingQueryKeys, updateMarketingCampaign } from '@/api/marketing'
import {
  CAMPAIGN_CODE_REGEX,
  MARKETING_ACTIVATION_MODE_LABEL,
  MARKETING_AUDIENCE_LABEL,
  MARKETING_TRIGGER_EVENT_LABEL,
} from '@/lib/constants'
import { formatBeijingDateTime, isoToShanghaiLocalInput, shanghaiLocalInputToIso } from '@/lib/format'
import type {
  MarketingActivationMode,
  MarketingAudienceType,
  MarketingCampaignCreateRequest,
  MarketingCampaignDto,
  MarketingCampaignStatus,
  MarketingCampaignUpdateRequest,
  MarketingTriggerEvent,
} from '@/types/marketing'

type ValidityMode = 'permanent' | 'range'

type CampaignFormValues = {
  name: string
  code?: string
  description?: string
  targetTiers: string[]
  proPlans: string[]
  targetShortIds: string[]
  maxRecipients: number
  maxUnits: number
  perUserLimit: number
  audienceType: MarketingAudienceType
  triggerEvent: MarketingTriggerEvent
  activationMode: MarketingActivationMode
  validityMode: ValidityMode
  startsAtLocal?: string
  endsAtLocal?: string
  rewardUnits: number | null
  rewardNeverExpires: boolean
  rewardValidityDays: number | null
  antiAbuseEnabled: boolean
}

type CampaignFormDrawerProps = {
  open: boolean
  campaign: MarketingCampaignDto | null
  onClose: () => void
  onSaved: (nextStatus: MarketingCampaignStatus) => void
}

const DEFAULT_FORM_VALUES: CampaignFormValues = {
  name: '',
  code: '',
  description: '',
  targetTiers: ['free'],
  proPlans: ['monthly', 'yearly'],
  targetShortIds: [],
  maxUnits: 100000,
  maxRecipients: 1000,
  perUserLimit: 1,
  audienceType: 'all',
  triggerEvent: 'user_registered',
  activationMode: 'auto_on_grant',
  validityMode: 'permanent',
  startsAtLocal: '',
  endsAtLocal: '',
  rewardUnits: 15,
  rewardNeverExpires: false,
  rewardValidityDays: 30,
  antiAbuseEnabled: true,
}

export default function CampaignFormDrawer({ open, campaign, onClose, onSaved }: CampaignFormDrawerProps) {
  const [form] = Form.useForm<CampaignFormValues>()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittingAction, setSubmittingAction] = useState<'draft' | 'published' | 'update' | null>(null)

  const tiers = Form.useWatch('targetTiers', form) ?? []
  const audience = Form.useWatch('audienceType', form)
  const event = Form.useWatch('triggerEvent', form)
  const budget = Form.useWatch('maxUnits', form)
  const validityMode = Form.useWatch('validityMode', form) ?? 'permanent'
  const rewardNeverExpires = Form.useWatch('rewardNeverExpires', form) ?? false

  const isEdit = campaign !== null
  const isDraft = !isEdit || campaign.status === 'draft'
  const isLockedMode = isEdit && (campaign.status === 'published' || campaign.status === 'paused')

  useEffect(() => {
    if (!open) return
    setSubmitError(null)
    setSubmittingAction(null)
    if (!campaign) {
      form.setFieldsValue(DEFAULT_FORM_VALUES)
      return
    }
    const hasRange = Boolean(campaign.campaignStartsAt || campaign.campaignEndsAt)
    form.setFieldsValue({
      name: campaign.name,
      code: campaign.code,
      description: campaign.description ?? '',
      targetTiers: campaign.targetTiers,
      proPlans: campaign.proPlans.length ? campaign.proPlans : ['monthly', 'yearly'],
      targetShortIds: campaign.targetShortIds,
      maxUnits: campaign.maxUnits,
      maxRecipients: campaign.maxRecipients,
      perUserLimit: campaign.perUserLimit,
      audienceType: campaign.audienceType === 'new_user' ? 'all' : campaign.audienceType,
      triggerEvent: campaign.triggerEvent,
      activationMode: campaign.activationMode,
      validityMode: hasRange ? 'range' : 'permanent',
      startsAtLocal: isoToShanghaiLocalInput(campaign.campaignStartsAt),
      endsAtLocal: isoToShanghaiLocalInput(campaign.campaignEndsAt),
      rewardUnits: campaign.rewardPayload?.units ?? 15,
      rewardNeverExpires: campaign.rewardValidityDays === null,
      rewardValidityDays: campaign.rewardValidityDays ?? 30,
      antiAbuseEnabled: campaign.antiAbuseScope === 'identity_fingerprint',
    })
  }, [campaign, form, open])

  const createMutation = useMutation({
    mutationFn: (payload: MarketingCampaignCreateRequest) => createMarketingCampaign(payload),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: MarketingCampaignUpdateRequest }) =>
      updateMarketingCampaign(id, payload),
  })

  const submitting = createMutation.isPending || updateMutation.isPending

  const handleClose = () => {
    if (submitting) return
    setSubmitError(null)
    onClose()
  }

  const handleSubmit = async (action: 'draft' | 'published' | 'update') => {
    setSubmitError(null)

    let values: CampaignFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }

    const units = values.rewardUnits
    if (typeof units !== 'number' || !Number.isInteger(units) || units < 1 || units > 100000) {
      setSubmitError('赠送 AI 次数须为 1 至 100000 之间的正整数')
      return
    }

    let rewardValidityDays: number | null = null
    if (!values.rewardNeverExpires) {
      const days = values.rewardValidityDays
      if (typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 3650) {
        setSubmitError('奖品有效天数须为 1 至 3650 之间的正整数')
        return
      }
      rewardValidityDays = days
    }

    let startsAtIso: string | null = null
    let endsAtIso: string | null = null

    if (isLockedMode && campaign) {
      startsAtIso = campaign.campaignStartsAt
      if (values.validityMode === 'range') {
        endsAtIso = shanghaiLocalInputToIso(values.endsAtLocal)
        if (!endsAtIso && !startsAtIso) {
          setSubmitError('选择指定时间范围时，请填写结束时间或切换为永久有效')
          return
        }
      } else {
        endsAtIso = null
      }
    } else if (values.validityMode === 'range') {
      startsAtIso = shanghaiLocalInputToIso(values.startsAtLocal)
      endsAtIso = shanghaiLocalInputToIso(values.endsAtLocal)
      if (!startsAtIso && !endsAtIso) {
        setSubmitError('选择指定时间范围时，请至少填写开始时间或结束时间')
        return
      }
    }

    if (startsAtIso && endsAtIso && Date.parse(endsAtIso) <= Date.parse(startsAtIso)) {
      setSubmitError('活动结束时间不能早于开始时间')
      return
    }

    const trimmedName = values.name.trim()
    const trimmedCode = values.code?.trim() || undefined
    const trimmedDescription = values.description?.trim() || null
    const targeting = {
      targetTiers: values.targetTiers,
      proPlans: values.targetTiers.includes('pro') ? values.proPlans : [],
      targetShortIds: values.audienceType === 'specific_users' ? values.targetShortIds : [],
      maxRecipients: values.maxRecipients,
      maxUnits: values.maxUnits,
      perUserLimit: values.triggerEvent === 'user_registered' ? 1 : values.perUserLimit,
    }
    const antiAbuseScope =
      values.triggerEvent === 'user_registered' && values.antiAbuseEnabled ? 'identity_fingerprint' : 'user'

    setSubmittingAction(action)
    try {
      let saved: MarketingCampaignDto

      if (!isEdit) {
        const targetStatus = action === 'published' ? 'published' : 'draft'
        saved = await createMutation.mutateAsync({
          name: trimmedName,
          ...(trimmedCode ? { code: trimmedCode } : {}),
          description: trimmedDescription,
          status: targetStatus,
          ...targeting,
          audienceType: values.audienceType,
          triggerEvent: values.triggerEvent,
          activationMode: values.activationMode,
          campaignStartsAt: startsAtIso,
          campaignEndsAt: endsAtIso,
          rewardType: 'ai_quota_pack',
          rewardPayload: { units },
          rewardValidityDays,

          antiAbuseScope,
        })
        message.success(targetStatus === 'published' ? '活动已创建并发布' : '活动草稿已保存')
      } else if (isLockedMode) {
        // 已发布或暂停活动仅提交后端允许编辑的白名单字段
        saved = await updateMutation.mutateAsync({
          id: campaign.id,
          payload: {
            name: trimmedName,
            description: trimmedDescription,
            campaignEndsAt: endsAtIso,
            rewardPayload: { units },
            rewardValidityDays,
          },
        })
        message.success('活动配置已更新（不影响已发出的券）')
      } else {
        const payload: MarketingCampaignUpdateRequest = {
          name: trimmedName,
          ...(trimmedCode && trimmedCode !== campaign.code ? { code: trimmedCode } : {}),
          description: trimmedDescription,
          ...targeting,
          audienceType: values.audienceType,
          triggerEvent: values.triggerEvent,
          activationMode: values.activationMode,
          campaignStartsAt: startsAtIso,
          campaignEndsAt: endsAtIso,
          rewardType: 'ai_quota_pack',
          rewardPayload: { units },
          rewardValidityDays,
          antiAbuseScope,
          ...(action === 'published' ? { status: 'published' } : {}),
        }
        saved = await updateMutation.mutateAsync({
          id: campaign.id,
          payload,
        })
        message.success(action === 'published' ? '活动已保存并发布' : '草稿已更新')
      }

      await queryClient.invalidateQueries({ queryKey: marketingQueryKeys.campaignsAll })
      onSaved(saved.status)
    } catch (error) {
      setSubmitError(extractErrorMessage(error, '保存活动失败，请检查表单后重试'))
    } finally {
      setSubmittingAction(null)
    }
  }

  return (
    <Drawer
      title={isEdit ? `编辑活动 · ${campaign.name}` : '新建营销活动'}
      open={open}
      onClose={handleClose}
      width={680}
      maskClosable={!submitting}
      closable={!submitting}
      destroyOnClose={false}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <Button onClick={handleClose} disabled={submitting}>
            取消
          </Button>
          {isDraft ? (
            <>
              <Button
                loading={submitting && submittingAction === 'draft'}
                disabled={submitting && submittingAction !== 'draft'}
                onClick={() => void handleSubmit('draft')}
              >
                保存草稿
              </Button>
              <Button
                type="primary"
                loading={submitting && submittingAction === 'published'}
                disabled={submitting && submittingAction !== 'published'}
                onClick={() => void handleSubmit('published')}
              >
                保存并发布
              </Button>
            </>
          ) : (
            <Button
              type="primary"
              loading={submitting && submittingAction === 'update'}
              onClick={() => void handleSubmit('update')}
            >
              保存修改
            </Button>
          )}
        </div>
      }
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {isLockedMode && (
          <Alert
            type="info"
            showIcon
            message="已发布/暂停活动的字段编辑约束"
            description="仅支持修改活动名称、活动说明、结束时间、赠送次数与有效天数；编码、活动对象、触发时机、激活方式、开始时间及防薅策略已锁定，且修改不影响此前已发出的券。"
          />
        )}

        {submitError && <Alert type="error" showIcon message={submitError} />}

        <Form<CampaignFormValues>
          form={form}
          layout="vertical"
          disabled={submitting}
          initialValues={DEFAULT_FORM_VALUES}
        >
          {/* 基础信息 */}
          <Typography.Text strong style={{ fontSize: 15, display: 'block', marginBottom: 12 }}>
            1. 基础信息
          </Typography.Text>

          <Row gutter={16}>
            <Col xs={24} sm={14}>
              <Form.Item
                label="活动名称"
                name="name"
                rules={[
                  { required: true, message: '请输入活动名称' },
                  {
                    validator: (_, value: string | undefined) => {
                      const trimmed = value?.trim() ?? ''
                      if (trimmed.length === 0) {
                        return Promise.reject(new Error('活动名称不能为空'))
                      }
                      if (trimmed.length > 100) {
                        return Promise.reject(new Error('活动名称不能超过 100 个字符'))
                      }
                      return Promise.resolve()
                    },
                  },
                ]}
              >
                <Input placeholder="例如：新客礼券 +15 次" maxLength={100} showCount />
              </Form.Item>
            </Col>

            <Col xs={24} sm={10}>
              <Form.Item
                label="活动编码（选填）"
                name="code"
                tooltip="留空由系统自动生成；仅支持小写字母、数字、下划线和短横线（2-64 位）"
                rules={[
                  {
                    validator: (_, value: string | undefined) => {
                      const trimmed = value?.trim() ?? ''
                      if (!trimmed) return Promise.resolve()
                      if (!CAMPAIGN_CODE_REGEX.test(trimmed)) {
                        return Promise.reject(new Error('须以小写字母或数字开头，2-64 位，仅含 a-z/0-9/_/-'))
                      }
                      return Promise.resolve()
                    },
                  },
                ]}
              >
                <Input placeholder="留空自动生成，如 camp_new_user_15" disabled={isLockedMode} maxLength={64} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="活动说明" name="description" rules={[{ max: 500, message: '活动说明不能超过 500 个字符' }]}>
            <Input.TextArea rows={2} placeholder="选填，记录活动目标、发放背景或运营备注" maxLength={500} showCount />
          </Form.Item>

          <Divider style={{ margin: '12px 0 16px' }} />

          {/* 规则配置 */}
          <Typography.Text strong style={{ fontSize: 15, display: 'block', marginBottom: 12 }}>
            2. 发放与奖品规则
          </Typography.Text>

          <Form.Item
            label="领取身份"
            name="targetTiers"
            rules={[{ required: true, message: '至少选择一种身份' }]}
            extra="仅在发券时检查身份。已领取的券在升级后仍然有效。"
          >
            <Checkbox.Group
              disabled={isLockedMode}
              options={[
                { value: 'free', label: '免费' },
                { value: 'trial', label: '试用' },
                { value: 'pro', label: 'Pro' },
              ]}
            />
          </Form.Item>
          {tiers.includes('pro') && (
            <Form.Item label="Pro 套餐" name="proPlans" rules={[{ required: true }]}>
              <Checkbox.Group
                disabled={isLockedMode}
                options={[
                  { value: 'monthly', label: '月卡' },
                  { value: 'yearly', label: '年卡' },
                ]}
              />
            </Form.Item>
          )}
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item label="用户范围" name="audienceType" rules={[{ required: true }]}>
                <Select
                  disabled={isLockedMode}
                  options={(['all', 'specific_users'] as const).map((value) => ({
                    value,
                    label: MARKETING_AUDIENCE_LABEL[value],
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="触发时机" name="triggerEvent" rules={[{ required: true }]}>
                <Select
                  disabled={isLockedMode}
                  options={(
                    [
                      'user_registered',
                      'user_login',
                      'trial_started',
                      'first_paid',
                      'paid_renewal',
                      'admin_grant',
                    ] as const
                  ).map((value) => ({ value, label: MARKETING_TRIGGER_EVENT_LABEL[value] }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="激活方式" name="activationMode" rules={[{ required: true }]}>
                <Select
                  disabled={isLockedMode}
                  options={[
                    { value: 'auto_on_grant', label: MARKETING_ACTIVATION_MODE_LABEL.auto_on_grant },
                    {
                      value: 'auto_on_first_use',
                      label: `${MARKETING_ACTIVATION_MODE_LABEL.auto_on_first_use}（后续）`,
                      disabled: true,
                    },
                    {
                      value: 'manual_claim',
                      label: `${MARKETING_ACTIVATION_MODE_LABEL.manual_claim}（后续）`,
                      disabled: true,
                    },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          {/* 活动有效期 */}
          <Form.Item
            label="活动有效期（北京时间 UTC+8）"
            name="validityMode"
            extra={
              isLockedMode && campaign?.campaignStartsAt
                ? `开始时间已锁定为 ${formatBeijingDateTime(campaign.campaignStartsAt)}，可在此调整结束时间或改为不限结束时间。`
                : '控制活动的发券时间；不影响已发出的券的有效期。'
            }
          >
            <Radio.Group>
              <Radio value="permanent">
                {isLockedMode && campaign?.campaignStartsAt ? '不限结束时间（长期有效）' : '永久有效'}
              </Radio>
              <Radio value="range">
                {isLockedMode && campaign?.campaignStartsAt ? '指定结束时间' : '指定时间范围'}
              </Radio>
            </Radio.Group>
          </Form.Item>

          {validityMode === 'range' && (
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="开始时间（北京时间，可选）"
                  name="startsAtLocal"
                  extra={isLockedMode ? '已发布活动的开始时间已锁定' : '留空表示发布即开始'}
                >
                  <Input type="datetime-local" disabled={isLockedMode} />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="结束时间（北京时间）"
                  name="endsAtLocal"
                  dependencies={['startsAtLocal']}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator: (_, value: string | undefined) => {
                        const startRaw = isLockedMode
                          ? campaign?.campaignStartsAt
                          : shanghaiLocalInputToIso(getFieldValue('startsAtLocal') as string | undefined)
                        const endIso = shanghaiLocalInputToIso(value)
                        if (startRaw && endIso && Date.parse(endIso) < Date.parse(startRaw)) {
                          return Promise.reject(new Error('结束时间不能早于开始时间'))
                        }
                        return Promise.resolve()
                      },
                    }),
                  ]}
                  extra="留空表示不限制领取截止时间"
                >
                  <Input type="datetime-local" />
                </Form.Item>
              </Col>
            </Row>
          )}

          {/* 奖品内容与有效期限 */}
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="赠送 AI 次数"
                name="rewardUnits"
                rules={[
                  { required: true, message: '请输入赠送 AI 次数' },
                  {
                    validator: (_, value: number | null | undefined) => {
                      if (value === null || value === undefined) return Promise.resolve()
                      if (!Number.isInteger(value) || value < 1 || value > 100000) {
                        return Promise.reject(new Error('须为 1 至 100000 之间的正整数'))
                      }
                      return Promise.resolve()
                    },
                  },
                ]}
              >
                <InputNumber style={{ width: '100%' }} placeholder="例如：15" addonAfter="次" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                label={
                  <Space size={12}>
                    <span>奖品有效期限</span>
                    <Form.Item name="rewardNeverExpires" valuePropName="checked" noStyle>
                      <Checkbox>永不过期</Checkbox>
                    </Form.Item>
                  </Space>
                }
                name="rewardValidityDays"
                dependencies={['rewardNeverExpires']}
                rules={[
                  ({ getFieldValue }) => ({
                    validator: (_, value: number | null | undefined) => {
                      if (getFieldValue('rewardNeverExpires')) {
                        return Promise.resolve()
                      }
                      if (value === null || value === undefined) {
                        return Promise.reject(new Error('请输入有效天数或勾选永不过期'))
                      }
                      if (!Number.isInteger(value) || value < 1 || value > 3650) {
                        return Promise.reject(new Error('有效天数须为 1 至 3650 之间的正整数'))
                      }
                      return Promise.resolve()
                    },
                  }),
                ]}
                extra="从激活券时间（activated_at）起精确计算 N × 24 小时，跨自然月不失效。"
              >
                <InputNumber
                  style={{ width: '100%' }}
                  disabled={rewardNeverExpires}
                  placeholder={rewardNeverExpires ? '已勾选永不过期' : '例如：30'}
                  addonAfter="天"
                />
              </Form.Item>
            </Col>
          </Row>

          {audience === 'specific_users' && (
            <Form.Item
              label="指定用户短 ID"
              name="targetShortIds"
              rules={[
                { required: true },
                {
                  type: 'array',
                  defaultField: { type: 'string', pattern: /^[1-9]\d{7}$/, message: '请输入 8 位短 ID' },
                },
              ]}
            >
              <Select
                mode="tags"
                placeholder="输入短 ID，回车确认"
                disabled={isLockedMode}
                tokenSeparators={[' ', ',', '，']}
              />
            </Form.Item>
          )}
          <Row gutter={16}>
            {event !== 'user_registered' && (
              <Col span={8}>
                <Form.Item name="perUserLimit" label="每人限领（张）" rules={[{ required: true }]}>
                  <InputNumber min={1} max={10000} precision={0} disabled={isLockedMode} />
                </Form.Item>
              </Col>
            )}
            <Col span={8}>
              <Form.Item name="maxRecipients" label="人数上限" rules={[{ required: true }]}>
                <InputNumber min={1} max={100000000} precision={0} disabled={isLockedMode} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="maxUnits" label="总次数上限" rules={[{ required: true }]}>
                <InputNumber min={1} max={2000000000} precision={0} disabled={isLockedMode} />
              </Form.Item>
            </Col>
          </Row>
          <Typography.Paragraph type="secondary">
            最多发放 {budget?.toLocaleString()} 次 AI 额度。预计最高支出：暂无估算。
          </Typography.Paragraph>
          {event === 'user_registered' && (
            <Form.Item
              label="防薅策略"
              name="antiAbuseEnabled"
              valuePropName="checked"
              extra="默认每人限领 1 次。开启后，同一 Apple 身份注销重登不会重复发券；关闭后，仅按当前账号限领 1 次。"
              style={{ marginBottom: 0 }}
            >
              <Switch
                disabled={isLockedMode}
                checkedChildren="每人限领 1 次（防注销重领）"
                unCheckedChildren="仅当前账号限领 1 次"
              />
            </Form.Item>
          )}
        </Form>
      </Space>
    </Drawer>
  )
}
