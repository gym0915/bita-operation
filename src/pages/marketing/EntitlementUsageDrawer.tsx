/**
 * [INPUT]: 依赖 antd Drawer/Card/Row/Col/Statistic/Table/Input/Select/Tag/Alert/Button、@tanstack/react-query、@/api/marketing、@/lib/constants、@/lib/format 与 @/types/marketing。
 * [OUTPUT]: 导出基础权益使用情况抽屉组件 EntitlementUsageDrawer。
 * [POS]: 展示免费用户月度额度 / Pro 试用权益 / Pro 订阅权益的 4 张实时概览指标卡及支持 8 位短 ID / 昵称 / 状态筛选的分页使用明细表，交互与活动运营抽屉完全一致。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  CheckCircleOutlined,
  FireOutlined,
  HourglassOutlined,
  LeftOutlined,
  ReloadOutlined,
  RightOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Col,
  Drawer,
  Empty,
  Input,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useEffect, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import { fetchEntitlementVouchers, marketingQueryKeys } from '@/api/marketing'
import {
  DEFAULT_VOUCHERS_PAGE_SIZE,
  VOUCHER_EFFECTIVE_STATUS_META,
  VOUCHER_STATUS_FILTER_OPTIONS,
} from '@/lib/constants'
import { formatBeijingDateTime, formatPercent, shiftPeriodKey } from '@/lib/format'
import type {
  CampaignVoucherItemDto,
  EntitlementVoucherSourceKind,
  VoucherEffectiveStatus,
} from '@/types/marketing'

type VoucherStatusFilter = VoucherEffectiveStatus | 'all'

export type EntitlementUsageTarget = {
  sourceKind: EntitlementVoucherSourceKind
  title: string
  tagLabel: string
  tagColor: string
  initialPeriodKey?: string
}

type EntitlementUsageDrawerProps = {
  target: EntitlementUsageTarget | null
  currentPeriodKey: string
  periodOptions: string[]
  onClose: () => void
}

export default function EntitlementUsageDrawer({
  target,
  currentPeriodKey,
  periodOptions,
  onClose,
}: EntitlementUsageDrawerProps) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_VOUCHERS_PAGE_SIZE)
  const [statusFilter, setStatusFilter] = useState<VoucherStatusFilter>('all')
  const [searchInput, setSearchInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string>(currentPeriodKey)

  useEffect(() => {
    setPage(1)
    setPageSize(DEFAULT_VOUCHERS_PAGE_SIZE)
    setStatusFilter('all')
    setSearchInput('')
    setKeyword('')
    setSelectedPeriodKey(target?.initialPeriodKey ?? currentPeriodKey)
  }, [target?.sourceKind, target?.initialPeriodKey, currentPeriodKey])

  const isMonthlyReset = target?.sourceKind === 'monthly_reset'
  const earliestPeriodKey = periodOptions[periodOptions.length - 1] ?? currentPeriodKey
  const canGoPrevMonth = selectedPeriodKey > earliestPeriodKey
  const canGoNextMonth = selectedPeriodKey < currentPeriodKey

  const queryParams = {
    sourceKind: target?.sourceKind ?? 'monthly_reset',
    periodKey: isMonthlyReset ? selectedPeriodKey : undefined,
    page,
    pageSize,
    status: statusFilter === 'all' ? undefined : statusFilter,
    q: keyword || undefined,
  }

  const vouchersQuery = useQuery({
    queryKey: marketingQueryKeys.entitlementVouchers(queryParams),
    queryFn: ({ signal }) => fetchEntitlementVouchers(queryParams, signal),
    enabled: Boolean(target),
    refetchOnMount: 'always',
  })

  const summary = vouchersQuery.data?.summary
  const items = vouchersQuery.data?.items ?? []
  const totalCount = vouchersQuery.data?.pagination.total ?? 0

  const handleSearch = (value: string) => {
    setKeyword(value.trim())
    setPage(1)
  }

  const handleStatusChange = (nextStatus: VoucherStatusFilter) => {
    setStatusFilter(nextStatus)
    setPage(1)
  }

  const columns: ColumnsType<CampaignVoucherItemDto> = [
    {
      title: '用户短 ID',
      dataIndex: 'userShortId',
      key: 'userShortId',
      width: 132,
      render: (value: string) => (
        <Typography.Text code copyable={{ text: value }} style={{ fontSize: 12 }}>
          {value}
        </Typography.Text>
      ),
    },
    {
      title: '用户昵称',
      dataIndex: 'displayName',
      key: 'displayName',
      width: 150,
      ellipsis: true,
      render: (value: string) => (
        <Typography.Text strong>{value || '未命名用户'}</Typography.Text>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 96,
      render: (status: VoucherEffectiveStatus) => {
        const meta = VOUCHER_EFFECTIVE_STATUS_META[status] ?? { label: status, color: 'default' }
        return (
          <Tag color={meta.color} style={{ margin: 0 }}>
            {meta.label}
          </Tag>
        )
      },
    },
    {
      title: '已用 / 总次数',
      key: 'usage',
      width: 132,
      render: (_, record) => (
        <Space size={6} wrap>
          <Typography.Text strong>
            {record.usedUnits} / {record.totalUnits}
          </Typography.Text>
          {record.reservedUnits > 0 && (
            <Tag color="processing" style={{ margin: 0, fontSize: 11 }}>
              预占 {record.reservedUnits}
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: '成功消耗',
      dataIndex: 'succeededCount',
      key: 'succeededCount',
      width: 96,
      align: 'right',
      render: (value: number) => (
        <Typography.Text style={{ color: 'var(--bita-primary)', fontWeight: 500 }}>
          {value} 次
        </Typography.Text>
      ),
    },
    {
      title: '失败退回',
      dataIndex: 'failedCount',
      key: 'failedCount',
      width: 96,
      align: 'right',
      render: (value: number) => (
        <Typography.Text type={value > 0 ? 'warning' : 'secondary'}>{value} 次</Typography.Text>
      ),
    },
    {
      title: '发放时间',
      dataIndex: 'grantedAt',
      key: 'grantedAt',
      width: 148,
      render: (value: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatBeijingDateTime(value)}
        </Typography.Text>
      ),
    },
    {
      title: '到期时间',
      dataIndex: 'expiresAt',
      key: 'expiresAt',
      width: 148,
      render: (value: string | null) =>
        value ? (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {formatBeijingDateTime(value)}
          </Typography.Text>
        ) : (
          <Tag style={{ margin: 0 }}>永不过期</Tag>
        ),
    },
  ]

  return (
    <Drawer
      title={
        target ? (
          <Space size={8} wrap>
            <span>{target.title} · 使用情况</span>
            <Tag color={target.tagColor} style={{ margin: 0 }}>
              {target.tagLabel}
            </Tag>
            {isMonthlyReset && (
              <Tag style={{ margin: 0 }}>{selectedPeriodKey}</Tag>
            )}
          </Space>
        ) : (
          '权益使用情况'
        )
      }
      open={Boolean(target)}
      onClose={onClose}
      width={1040}
      destroyOnHidden
      extra={
        <Space size={8} wrap>
          {isMonthlyReset && (
            <>
              <Button
                size="small"
                icon={<LeftOutlined />}
                disabled={!canGoPrevMonth}
                aria-label="上一个月"
                onClick={() => {
                  setSelectedPeriodKey(shiftPeriodKey(selectedPeriodKey, -1))
                  setPage(1)
                }}
              />
              <Select<string>
                size="small"
                value={selectedPeriodKey}
                style={{ width: 128 }}
                onChange={(nextPeriod) => {
                  setSelectedPeriodKey(nextPeriod)
                  setPage(1)
                }}
                options={periodOptions.map((key) => ({
                  value: key,
                  label: key === currentPeriodKey ? `${key}（当月）` : key,
                }))}
              />
              <Button
                size="small"
                icon={<RightOutlined />}
                disabled={!canGoNextMonth}
                aria-label="下一个月"
                onClick={() => {
                  setSelectedPeriodKey(shiftPeriodKey(selectedPeriodKey, 1))
                  setPage(1)
                }}
              />
            </>
          )}
          <Button
            size="small"
            icon={<ReloadOutlined />}
            loading={vouchersQuery.isFetching}
            onClick={() => void vouchersQuery.refetch()}
          >
            刷新
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {vouchersQuery.isError && (
          <Alert
            type="error"
            showIcon
            message="加载权益使用明细失败"
            description={extractErrorMessage(vouchersQuery.error)}
            action={
              <Button size="small" onClick={() => void vouchersQuery.refetch()}>
                重试
              </Button>
            }
          />
        )}

        {/* 顶部 4 张实时概览卡（与活动运营抽屉一致） */}
        <Row gutter={[12, 12]}>
          <Col xs={12} md={6}>
            <Card size="small" style={{ borderColor: 'var(--bita-border)', height: '100%' }}>
              <Statistic
                title="累计发放人数"
                value={summary?.grantedUsers ?? 0}
                prefix={<TeamOutlined style={{ color: 'var(--bita-primary)' }} />}
                suffix="人"
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                现存活跃账号实时聚合
              </Typography.Text>
            </Card>
          </Col>

          <Col xs={12} md={6}>
            <Card size="small" style={{ borderColor: 'var(--bita-border)', height: '100%' }}>
              <Statistic
                title="已激活人数（激活率）"
                value={summary?.activatedUsers ?? 0}
                prefix={<CheckCircleOutlined style={{ color: '#2b7a4b' }} />}
                suffix={
                  <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    人（{formatPercent(summary?.activationRate ?? 0)}）
                  </Typography.Text>
                }
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                已激活人数 / 累计发放人数
              </Typography.Text>
            </Card>
          </Col>

          <Col xs={12} md={6}>
            <Card size="small" style={{ borderColor: 'var(--bita-border)', height: '100%' }}>
              <Statistic
                title="成功核销 / 总发放次数"
                value={`${summary?.totalSettledUnits ?? 0} / ${summary?.totalGrantedUnits ?? 0}`}
                prefix={<FireOutlined style={{ color: '#d46b08' }} />}
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                核销率 {formatPercent(summary?.redemptionRate ?? 0)} · 失败退回{' '}
                {summary?.totalReleasedUnits ?? 0} 次
              </Typography.Text>
            </Card>
          </Col>

          <Col xs={12} md={6}>
            <Card size="small" style={{ borderColor: 'var(--bita-border)', height: '100%' }}>
              <Statistic
                title="已用完 / 已过期人数"
                value={`${summary?.exhaustedUsers ?? 0} / ${summary?.expiredUsers ?? 0}`}
                prefix={<HourglassOutlined style={{ color: '#1677ff' }} />}
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                已用完 {summary?.exhaustedUsers ?? 0} 人 · 已过期 {summary?.expiredUsers ?? 0} 人
              </Typography.Text>
            </Card>
          </Col>
        </Row>

        {/* 用户权益使用明细表 */}
        <Card
          size="small"
          style={{ borderColor: 'var(--bita-border)' }}
          title="用户权益使用明细"
          extra={
            <Space wrap size={8}>
              <Input.Search
                allowClear
                placeholder="按 8 位短 ID 或昵称搜索"
                value={searchInput}
                onChange={(event) => {
                  const nextValue = event.target.value
                  setSearchInput(nextValue)
                  if (!nextValue.trim()) {
                    setKeyword('')
                    setPage(1)
                  }
                }}
                onSearch={handleSearch}
                style={{ width: 220 }}
              />
              <Select<VoucherStatusFilter>
                value={statusFilter}
                onChange={handleStatusChange}
                options={[...VOUCHER_STATUS_FILTER_OPTIONS]}
                style={{ width: 128 }}
              />
            </Space>
          }
        >
          <Table<CampaignVoucherItemDto>
            rowKey="id"
            columns={columns}
            dataSource={items}
            loading={vouchersQuery.isPending || vouchersQuery.isFetching}
            scroll={{ x: 940 }}
            pagination={{
              current: page,
              pageSize,
              total: totalCount,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条权益记录`,
              onChange: (nextPage, nextPageSize) => {
                setPage(nextPage)
                setPageSize(nextPageSize)
              },
            }}
            locale={{
              emptyText: <Empty description="暂无符合条件的用户权益记录" />,
            }}
          />
        </Card>
      </Space>
    </Drawer>
  )
}
