/**
 * [INPUT]: 依赖 antd Modal/Form/InputNumber/Input/Alert/Typography、@tanstack/react-query、@/api/marketing、@/lib/constants 与 @/types/marketing。
 * [OUTPUT]: 导出月度重置下月排期设置与修改弹窗组件 ScheduleMonthlyRuleModal。
 * [POS]: 活动运营页「月度重置规则」Tab 的排期弹窗，用于设置或覆盖下月 1 日 00:00（北京时间）生效的免费 月度次数。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, App as AntdApp, Form, Input, InputNumber, Modal, Space, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import { marketingQueryKeys, scheduleMonthlyRule } from '@/api/marketing'
import { MONTHLY_QUOTA_TIER_META } from '@/lib/constants'
import type { MonthlyQuotaRuleDto, MonthlyQuotaTier } from '@/types/marketing'

type ScheduleFormValues = {
  monthlyUnits: number | null
  note?: string
}

type ScheduleMonthlyRuleModalProps = {
  open: boolean
  tier: MonthlyQuotaTier | null
  currentPeriodKey: string
  nextPeriodKey: string
  currentRule: MonthlyQuotaRuleDto | null
  scheduledRule: MonthlyQuotaRuleDto | null
  onClose: () => void
}

export default function ScheduleMonthlyRuleModal({
  open,
  tier,
  currentPeriodKey,
  nextPeriodKey,
  currentRule,
  scheduledRule,
  onClose,
}: ScheduleMonthlyRuleModalProps) {
  const [form] = Form.useForm<ScheduleFormValues>()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const tierMeta = tier ? MONTHLY_QUOTA_TIER_META[tier] : null
  const isModifySchedule = Boolean(scheduledRule)

  useEffect(() => {
    if (!open || !tier) return
    setSubmitError(null)
    form.setFieldsValue({
      monthlyUnits: scheduledRule?.monthlyUnits ?? currentRule?.monthlyUnits ?? 20,
      note: scheduledRule?.note ?? '',
    })
  }, [currentRule, form, open, scheduledRule, tier])

  const scheduleMutation = useMutation({
    mutationFn: ({
      targetTier,
      monthlyUnits,
      note,
    }: {
      targetTier: MonthlyQuotaTier
      monthlyUnits: number
      note?: string
    }) => scheduleMonthlyRule(targetTier, { monthlyUnits, ...(note ? { note } : {}) }),
  })

  const handleClose = () => {
    if (scheduleMutation.isPending) return
    setSubmitError(null)
    onClose()
  }

  const handleOk = async () => {
    if (!tier) return
    setSubmitError(null)

    let values: ScheduleFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }

    const monthlyUnits = values.monthlyUnits
    if (
      typeof monthlyUnits !== 'number' ||
      !Number.isInteger(monthlyUnits) ||
      monthlyUnits < 0 ||
      monthlyUnits > 100000
    ) {
      setSubmitError('月度重置次数须为 0 至 100000 之间的整数')
      return
    }

    const trimmedNote = values.note?.trim() || undefined

    try {
      await scheduleMutation.mutateAsync({
        targetTier: tier,
        monthlyUnits,
        note: trimmedNote,
      })
      await queryClient.invalidateQueries({ queryKey: marketingQueryKeys.monthlyRulesAll })
      message.success(`${tierMeta?.shortLabel ?? tier}下月（${nextPeriodKey}）排期已设置为 ${monthlyUnits} 次`)
      onClose()
    } catch (error) {
      setSubmitError(extractErrorMessage(error, '保存下月排期失败，请稍后重试'))
    }
  }

  return (
    <Modal
      open={open && Boolean(tier)}
      title={
        tierMeta
          ? isModifySchedule
            ? `修改${tierMeta.shortLabel}下月排期`
            : `调整${tierMeta.shortLabel}下月额度`
          : '调整下月额度'
      }
      okText="确认排期"
      cancelText="取消"
      confirmLoading={scheduleMutation.isPending}
      maskClosable={!scheduleMutation.isPending}
      closable={!scheduleMutation.isPending}
      onCancel={handleClose}
      onOk={() => void handleOk()}
    >
      <Space direction="vertical" size={14} style={{ width: '100%', marginTop: 8 }}>
        <Alert
          type="info"
          showIcon
          message={`本修改将于 ${nextPeriodKey}-01 00:00（北京时间）统一生效，不影响当月（${currentPeriodKey}）所有用户。`}
        />

        {submitError && <Alert type="error" showIcon message={submitError} />}

        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          当前生效（{currentPeriodKey}）：
          <Typography.Text strong style={{ marginLeft: 4 }}>
            {currentRule ? `${currentRule.monthlyUnits} 次 / 月` : '-'}
          </Typography.Text>
          {scheduledRule && (
            <span style={{ marginLeft: 12 }}>
              现有待生效（{scheduledRule.effectivePeriodKey}）：
              <Typography.Text strong style={{ color: '#d97706', marginLeft: 4 }}>
                {scheduledRule.monthlyUnits} 次 / 月
              </Typography.Text>
            </span>
          )}
        </Typography.Text>

        <Form<ScheduleFormValues> form={form} layout="vertical" disabled={scheduleMutation.isPending}>
          <Form.Item
            label={`下月（${nextPeriodKey}）月度重置次数`}
            name="monthlyUnits"
            rules={[
              { required: true, message: '请输入月度重置次数' },
              {
                validator: (_, value: number | null | undefined) => {
                  if (value === null || value === undefined) return Promise.resolve()
                  if (!Number.isInteger(value) || value < 0 || value > 100000) {
                    return Promise.reject(new Error('须为 0 至 100000 之间的整数（允许设为 0）'))
                  }
                  return Promise.resolve()
                },
              },
            ]}
            extra="支持填写 0 至 100000 的整数；设为 0 表示下月该档位基础重置额度为 0 次（不影响活动券）。"
          >
            <InputNumber style={{ width: '100%' }} placeholder={'例如：20'} addonAfter="次 / 月" />
          </Form.Item>

          <Form.Item
            label="变更备注（选填）"
            name="note"
            rules={[{ max: 200, message: '变更备注不能超过 200 个字符' }]}
            style={{ marginBottom: 0 }}
          >
            <Input.TextArea
              rows={3}
              placeholder="记录调整原因，便于后续审计与回溯（最多 200 字）"
              maxLength={200}
              showCount
            />
          </Form.Item>
        </Form>
      </Space>
    </Modal>
  )
}
