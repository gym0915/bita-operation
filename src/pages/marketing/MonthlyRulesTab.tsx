/**
 * [INPUT]: 依赖 antd Card/Drawer/Table/Alert/Button/Empty/Popconfirm/Space/Tag/Typography、@tanstack/react-query、@/api/marketing、@/lib/constants、@/lib/format、EntitlementUsageDrawer 与 ScheduleMonthlyRuleModal。
 * [OUTPUT]: 导出「权益管理」主视图组件 MonthlyRulesTab。
 * [POS]: 营销管理 → 权益管理页（/marketing/entitlements）核心视图，以 3 行表格展示基础权益列表（免费用户月度额度、Pro 试用权益、Pro 订阅权益），通过抽屉承接使用情况明细与免费月度额度变更记录。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  BarChartOutlined,
  EditOutlined,
  HistoryOutlined,
  ReloadOutlined,
  RollbackOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Drawer,
  Empty,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import { cancelScheduledMonthlyRule, fetchMonthlyRules, marketingQueryKeys } from '@/api/marketing'
import {
  MONTHLY_QUOTA_TIER_META,
  MONTHLY_RULE_DISPLAY_STATUS_META,
  SYSTEM_ENTITLEMENT_RULES,
} from '@/lib/constants'
import {
  formatBeijingDateTime,
  getCurrentShanghaiPeriodKey,
  listPeriodKeysDesc,
  shiftPeriodKey,
} from '@/lib/format'
import EntitlementUsageDrawer, {
  type EntitlementUsageTarget,
} from '@/pages/marketing/EntitlementUsageDrawer'
import ScheduleMonthlyRuleModal from '@/pages/marketing/ScheduleMonthlyRuleModal'
import type {
  MonthlyQuotaRuleDisplayStatus,
  MonthlyQuotaRuleDto,
  MonthlyQuotaTier,
} from '@/types/marketing'

type EntitlementTableRow = {
  key: 'free_monthly' | 'pro_trial' | 'pro_subscription'
  sourceKind: 'monthly_reset' | 'pro_trial' | 'pro_subscription_cycle'
  title: string
  audienceLabel: string
  audienceColor: string
  quotaValue: string
  resetCycle: string
  description: string
  editable: boolean
}

// ============================================================================
// 权益管理主视图
// ============================================================================

export default function MonthlyRulesTab() {
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const fallbackCurrentPeriodKey = useMemo(() => getCurrentShanghaiPeriodKey(), [])
  const [scheduleModalTier, setScheduleModalTier] = useState<MonthlyQuotaTier | null>(null)
  const [cancellingTier, setCancellingTier] = useState<MonthlyQuotaTier | null>(null)
  const [usageTarget, setUsageTarget] = useState<EntitlementUsageTarget | null>(null)
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false)

  const rulesQuery = useQuery({
    queryKey: marketingQueryKeys.monthlyRules(undefined),
    queryFn: ({ signal }) => fetchMonthlyRules(undefined, signal),
  })

  const cancelMutation = useMutation({
    mutationFn: (tier: MonthlyQuotaTier) => cancelScheduledMonthlyRule(tier),
    onMutate: (tier) => {
      setCancellingTier(tier)
    },
    onSuccess: async (_, tier) => {
      await queryClient.invalidateQueries({ queryKey: marketingQueryKeys.monthlyRulesAll })
      message.success(`已撤销${MONTHLY_QUOTA_TIER_META[tier].shortLabel}的下月待生效排期`)
    },
    onError: (error) => {
      message.error(extractErrorMessage(error, '撤销待生效排期失败'))
    },
    onSettled: () => {
      setCancellingTier(null)
    },
  })

  const data = rulesQuery.data
  const currentPeriodKey = data?.currentPeriodKey ?? fallbackCurrentPeriodKey
  const nextPeriodKey = data?.nextPeriodKey ?? shiftPeriodKey(currentPeriodKey, 1)

  const periodOptions = useMemo(() => {
    const earliestFromHistory = data?.history.reduce<string>((earliest, row) => {
      return row.effectivePeriodKey < earliest ? row.effectivePeriodKey : earliest
    }, '2026-01')
    const twelveMonthsAgo = shiftPeriodKey(currentPeriodKey, -11)
    const startKey =
      earliestFromHistory && earliestFromHistory < twelveMonthsAgo ? earliestFromHistory : twelveMonthsAgo
    const boundedStart = startKey > currentPeriodKey ? currentPeriodKey : startKey
    return listPeriodKeysDesc(boundedStart, currentPeriodKey)
  }, [currentPeriodKey, data?.history])

  const historyRows = data?.history ?? []
  const freeMeta = MONTHLY_QUOTA_TIER_META.free
  const freeOverview = data?.tiers.free
  const freeCurrentRule = freeOverview?.currentRule ?? null
  const freeScheduledRule = freeOverview?.scheduledRule ?? null
  const isCancellingFree = cancellingTier === 'free'

  const entitlementRows: EntitlementTableRow[] = [
    {
      key: 'free_monthly',
      sourceKind: 'monthly_reset',
      title: freeMeta.label,
      audienceLabel: freeMeta.shortLabel,
      audienceColor: freeMeta.tagColor,
      quotaValue: `${freeCurrentRule?.monthlyUnits ?? 0} 次 / 月`,
      resetCycle: freeMeta.resetCycle,
      description: freeMeta.description,
      editable: true,
    },
    ...SYSTEM_ENTITLEMENT_RULES.map((rule) => ({
      key: rule.key,
      sourceKind: (rule.key === 'pro_trial' ? 'pro_trial' : 'pro_subscription_cycle') as
        | 'pro_trial'
        | 'pro_subscription_cycle',
      title: rule.title,
      audienceLabel: rule.key === 'pro_trial' ? 'Pro 试用' : 'Pro 订阅',
      audienceColor: rule.tagColor,
      quotaValue: `${rule.quotaUnits} ${rule.quotaUnitLabel}`,
      resetCycle: rule.resetCycle,
      description: rule.description,
      editable: false,
    })),
  ]

  const entitlementColumns: ColumnsType<EntitlementTableRow> = [
    {
      title: '权益名称',
      dataIndex: 'title',
      key: 'title',
      width: 240,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Space size={6}>
            <Typography.Text strong>{record.title}</Typography.Text>
            <Tag color={record.editable ? 'green' : 'default'} style={{ margin: 0 }}>
              {record.editable ? '可调整' : '系统规则'}
            </Tag>
          </Space>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {record.description}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '适用身份',
      dataIndex: 'audienceLabel',
      key: 'audienceLabel',
      width: 110,
      render: (_, record) => (
        <Tag color={record.audienceColor} style={{ margin: 0 }}>
          {record.audienceLabel}
        </Tag>
      ),
    },
    {
      title: '当前额度',
      dataIndex: 'quotaValue',
      key: 'quotaValue',
      width: 148,
      render: (value: string, record) => (
        <Typography.Text
          strong
          style={{ fontSize: 15, color: record.editable ? 'var(--bita-primary)' : undefined }}
        >
          {value}
        </Typography.Text>
      ),
    },
    {
      title: '重置周期',
      dataIndex: 'resetCycle',
      key: 'resetCycle',
      width: 240,
      render: (value: string) => <Typography.Text style={{ fontSize: 13 }}>{value}</Typography.Text>,
    },
    {
      title: '生效与排期',
      key: 'schedule',
      width: 220,
      render: (_, record) => {
        if (!record.editable) {
          return <Typography.Text type="secondary">系统固定，只读展示</Typography.Text>
        }
        return (
          <Space direction="vertical" size={2}>
            <Typography.Text style={{ fontSize: 12 }}>
              当前生效：{currentPeriodKey}（配置人：{freeCurrentRule?.operatorName || '系统初始化'}）
            </Typography.Text>
            {freeScheduledRule ? (
              <Tag color="warning" style={{ margin: 0 }}>
                待生效：{freeScheduledRule.effectivePeriodKey}-01 起 {freeScheduledRule.monthlyUnits} 次
              </Tag>
            ) : (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                下月（{nextPeriodKey}）暂无变更
              </Typography.Text>
            )}
          </Space>
        )
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 260,
      render: (_, record) => (
        <Space size={4} wrap>
          <Button
            type="link"
            size="small"
            icon={<BarChartOutlined />}
            style={{ paddingInline: 4 }}
            onClick={() =>
              setUsageTarget({
                sourceKind: record.sourceKind,
                title: record.title,
                tagLabel: record.audienceLabel,
                tagColor: record.audienceColor,
                initialPeriodKey: record.sourceKind === 'monthly_reset' ? currentPeriodKey : undefined,
              })
            }
          >
            查看使用情况
          </Button>
          {record.editable && (
            <>
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                style={{ paddingInline: 4 }}
                onClick={() => setScheduleModalTier('free')}
              >
                {freeScheduledRule ? '修改排期' : '调整下月额度'}
              </Button>
              <Button
                type="link"
                size="small"
                icon={<HistoryOutlined />}
                style={{ paddingInline: 4 }}
                onClick={() => setHistoryDrawerOpen(true)}
              >
                变更记录
              </Button>
              {freeScheduledRule && (
                <Popconfirm
                  title="确认撤销下月待生效排期？"
                  description={`撤销后，${freeScheduledRule.effectivePeriodKey} 将继续沿用当前生效的 ${freeCurrentRule?.monthlyUnits ?? 0} 次规则。`}
                  okText="确认撤销"
                  cancelText="取消"
                  okButtonProps={{ danger: true, loading: isCancellingFree }}
                  onConfirm={() => cancelMutation.mutate('free')}
                >
                  <Button
                    type="link"
                    size="small"
                    danger
                    icon={<RollbackOutlined />}
                    loading={isCancellingFree}
                    style={{ paddingInline: 4 }}
                  >
                    撤销待生效
                  </Button>
                </Popconfirm>
              )}
            </>
          )}
        </Space>
      ),
    },
  ]

  const historyColumns: ColumnsType<MonthlyQuotaRuleDto> = [
    {
      title: '生效月份',
      dataIndex: 'effectivePeriodKey',
      key: 'effectivePeriodKey',
      width: 112,
      render: (value: string) => (
        <Typography.Text code style={{ fontSize: 12 }}>
          {value}
        </Typography.Text>
      ),
    },
    {
      title: '月度次数',
      dataIndex: 'monthlyUnits',
      key: 'monthlyUnits',
      width: 108,
      align: 'right',
      render: (value: number) => <Typography.Text strong>{value} 次</Typography.Text>,
    },
    {
      title: '状态',
      dataIndex: 'displayStatus',
      key: 'displayStatus',
      width: 108,
      render: (status: MonthlyQuotaRuleDisplayStatus) => {
        const meta = MONTHLY_RULE_DISPLAY_STATUS_META[status] ?? {
          label: status,
          color: 'default',
        }
        return (
          <Tag color={meta.color} style={{ margin: 0 }}>
            {meta.label}
          </Tag>
        )
      },
    },
    {
      title: '变更说明',
      dataIndex: 'note',
      key: 'note',
      ellipsis: true,
      render: (value: string | null) =>
        value ? <Typography.Text>{value}</Typography.Text> : <Typography.Text type="secondary">-</Typography.Text>,
    },
    {
      title: '操作人',
      dataIndex: 'operatorName',
      key: 'operatorName',
      width: 132,
      render: (value: string | null | undefined) => <Typography.Text>{value || '系统初始化'}</Typography.Text>,
    },
    {
      title: '操作时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 152,
      render: (value: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatBeijingDateTime(value)}
        </Typography.Text>
      ),
    },
  ]

  const modalTierData = scheduleModalTier ? data?.tiers[scheduleModalTier] : undefined

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {rulesQuery.isError && (
        <Alert
          type="error"
          showIcon
          message="加载权益规则失败"
          description={extractErrorMessage(rulesQuery.error)}
          action={
            <Button size="small" onClick={() => void rulesQuery.refetch()}>
              重试
            </Button>
          }
        />
      )}

      {/* 基础权益列表（3 行主表，与活动运营统一交互） */}
      <Card
        style={{ borderColor: 'var(--bita-border)' }}
        title="基础权益列表"
        extra={
          <Button
            size="small"
            icon={<ReloadOutlined />}
            loading={rulesQuery.isFetching}
            onClick={() => void rulesQuery.refetch()}
          >
            刷新
          </Button>
        }
      >
        <Table<EntitlementTableRow>
          rowKey="key"
          columns={entitlementColumns}
          dataSource={entitlementRows}
          loading={rulesQuery.isPending && !data}
          pagination={false}
          scroll={{ x: 1180 }}
        />
      </Card>

      <ScheduleMonthlyRuleModal
        open={scheduleModalTier !== null}
        tier={scheduleModalTier}
        currentPeriodKey={currentPeriodKey}
        nextPeriodKey={nextPeriodKey}
        currentRule={modalTierData?.currentRule ?? null}
        scheduledRule={modalTierData?.scheduledRule ?? null}
        onClose={() => setScheduleModalTier(null)}
      />

      <EntitlementUsageDrawer
        target={usageTarget}
        currentPeriodKey={currentPeriodKey}
        periodOptions={periodOptions}
        onClose={() => setUsageTarget(null)}
      />

      <Drawer
        title="免费用户月度额度 · 变更与待生效记录"
        open={historyDrawerOpen}
        onClose={() => setHistoryDrawerOpen(false)}
        width={920}
        extra={
          <Button
            size="small"
            icon={<ReloadOutlined />}
            loading={rulesQuery.isFetching}
            onClick={() => void rulesQuery.refetch()}
          >
            刷新
          </Button>
        }
      >
        <Table<MonthlyQuotaRuleDto>
          rowKey="id"
          columns={historyColumns}
          dataSource={historyRows}
          loading={rulesQuery.isPending || rulesQuery.isFetching}
          scroll={{ x: 760 }}
          pagination={{
            defaultPageSize: 20,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条变更记录`,
          }}
          locale={{
            emptyText: <Empty description="暂无规则变更记录" />,
          }}
        />
      </Drawer>
    </Space>
  )
}
