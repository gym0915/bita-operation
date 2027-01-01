/**
 * [INPUT]: 依赖 antd Drawer/Card/Row/Col/Statistic/Table/Input/Select/Tag/Alert/Button、@tanstack/react-query、@/api/marketing、@/lib/constants、@/lib/format 与 @/types/marketing。
 * [OUTPUT]: 导出活动使用情况抽屉组件 CampaignUsageDrawer。
 * [POS]: 展示单个营销活动的 4 张实时概览指标卡（含已注销匿名归档）及支持 8 位短 ID / 昵称 / 券状态筛选的分页持券使用明细表。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  CheckCircleOutlined,
  FireOutlined,
  HourglassOutlined,
  ReloadOutlined,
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
import { fetchCampaignVouchers, marketingQueryKeys } from '@/api/marketing'
import {
  DEFAULT_VOUCHERS_PAGE_SIZE,
  MARKETING_CAMPAIGN_STATUS_META,
  VOUCHER_EFFECTIVE_STATUS_META,
  VOUCHER_STATUS_FILTER_OPTIONS,
} from '@/lib/constants'
import { formatBeijingDateTime, formatPercent } from '@/lib/format'
import type {
  CampaignVoucherItemDto,
  MarketingCampaignDto,
  VoucherEffectiveStatus,
} from '@/types/marketing'

type VoucherStatusFilter = VoucherEffectiveStatus | 'all'

type CampaignUsageDrawerProps = {
  campaign: MarketingCampaignDto | null
  onClose: () => void
}

export default function CampaignUsageDrawer({ campaign, onClose }: CampaignUsageDrawerProps) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_VOUCHERS_PAGE_SIZE)
  const [statusFilter, setStatusFilter] = useState<VoucherStatusFilter>('all')
  const [searchInput, setSearchInput] = useState('')
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    setPage(1)
    setPageSize(DEFAULT_VOUCHERS_PAGE_SIZE)
    setStatusFilter('all')
    setSearchInput('')
    setKeyword('')
  }, [campaign?.id])

  const queryParams = {
    campaignId: campaign?.id ?? '',
    page,
    pageSize,
    status: statusFilter === 'all' ? undefined : statusFilter,
    q: keyword || undefined,
  }

  const vouchersQuery = useQuery({
    queryKey: marketingQueryKeys.campaignVouchers(queryParams),
    queryFn: ({ signal }) => fetchCampaignVouchers(queryParams, signal),
    enabled: Boolean(campaign),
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
      title: '券状态',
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
      title: '发券时间',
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
      title: '激活时间',
      dataIndex: 'activatedAt',
      key: 'activatedAt',
      width: 148,
      render: (value: string | null) => (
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
          <Tag color="green" style={{ margin: 0, fontSize: 11 }}>
            永不过期
          </Tag>
        ),
    },
  ]

  const statusMeta = campaign ? MARKETING_CAMPAIGN_STATUS_META[campaign.status] : null

  return (
    <Drawer
      open={Boolean(campaign)}
      onClose={onClose}
      width={1080}
      styles={{ wrapper: { maxWidth: '95vw' } }}
      title={
        campaign ? (
          <Space wrap size={8}>
            <span>活动使用情况 · {campaign.name}</span>
            {statusMeta && (
              <Tag color={statusMeta.color} style={{ margin: 0 }}>
                {statusMeta.label}
              </Tag>
            )}
            <Typography.Text code style={{ fontSize: 12 }}>
              {campaign.code}
            </Typography.Text>
          </Space>
        ) : (
          '活动使用情况'
        )
      }
      extra={
        <Button
          size="small"
          icon={<ReloadOutlined />}
          loading={vouchersQuery.isFetching}
          onClick={() => void vouchersQuery.refetch()}
        >
          刷新
        </Button>
      }
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {vouchersQuery.isError && (
          <Alert
            type="error"
            showIcon
            message="加载活动使用情况失败"
            description={extractErrorMessage(vouchersQuery.error)}
            action={
              <Button size="small" onClick={() => void vouchersQuery.refetch()}>
                重试
              </Button>
            }
          />
        )}

        {/* 顶部 4 张实时概览卡 */}
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} lg={6}>
            <Card
              size="small"
              loading={vouchersQuery.isPending && !summary}
              style={{ borderColor: 'var(--bita-border)', height: '100%' }}
            >
              <Statistic
                title="累计发放人数"
                value={summary?.grantedUsers ?? 0}
                prefix={<TeamOutlined style={{ color: 'var(--bita-primary)' }} />}
                suffix="人"
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {(summary?.deletedUsersCount ?? 0) > 0
                  ? `含已注销匿名归档 ${summary?.deletedUsersCount} 人`
                  : '现存持券账号实时聚合'}
              </Typography.Text>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              size="small"
              loading={vouchersQuery.isPending && !summary}
              style={{ borderColor: 'var(--bita-border)', height: '100%' }}
            >
              <Statistic
                title="已激活人数（激活率）"
                value={summary?.activatedUsers ?? 0}
                prefix={<CheckCircleOutlined style={{ color: '#2f6f4e' }} />}
                suffix={
                  <span style={{ fontSize: 14, color: 'var(--bita-primary)', marginLeft: 4 }}>
                    人（{formatPercent(summary?.activationRate ?? 0)}）
                  </span>
                }
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                已激活人数 / 累计发放人数
              </Typography.Text>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              size="small"
              loading={vouchersQuery.isPending && !summary}
              style={{ borderColor: 'var(--bita-border)', height: '100%' }}
            >
              <Statistic
                title="成功核销 / 总发放次数"
                value={`${summary?.totalSettledUnits ?? 0} / ${summary?.totalGrantedUnits ?? 0}`}
                prefix={<FireOutlined style={{ color: '#d97706' }} />}
                valueStyle={{ fontSize: 22 }}
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                核销率 {formatPercent(summary?.redemptionRate ?? 0)} · 失败退回{' '}
                {summary?.totalReleasedUnits ?? 0} 次
              </Typography.Text>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              size="small"
              loading={vouchersQuery.isPending && !summary}
              style={{ borderColor: 'var(--bita-border)', height: '100%' }}
            >
              <Statistic
                title="已用完 / 已过期人数"
                value={`${summary?.exhaustedUsers ?? 0} / ${summary?.expiredUsers ?? 0}`}
                prefix={<HourglassOutlined style={{ color: '#0284c7' }} />}
                valueStyle={{ fontSize: 22 }}
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                已用完 {summary?.exhaustedUsers ?? 0} 人 · 已过期 {summary?.expiredUsers ?? 0} 人
              </Typography.Text>
            </Card>
          </Col>
        </Row>

        {(summary?.deletedUsersCount ?? 0) > 0 && (
          <Alert
            type="info"
            showIcon
            message={`另有 ${summary?.deletedUsersCount} 位已注销用户的领券与核销记录已按零 PII 规则计入上方概览卡，下方明细表仅展示未注销账号。`}
          />
        )}

        {/* 明细筛选栏与表格 */}
        <Card
          size="small"
          title="用户持券使用明细"
          style={{ borderColor: 'var(--bita-border)' }}
          extra={
            <Space wrap size={10}>
              <Input.Search
                placeholder="按 8 位短 ID 或昵称搜索"
                allowClear
                value={searchInput}
                onChange={(event) => {
                  const nextVal = event.target.value
                  setSearchInput(nextVal)
                  if (nextVal === '') {
                    setKeyword('')
                    setPage(1)
                  }
                }}
                onSearch={handleSearch}
                style={{ width: 230 }}
              />
              <Select<VoucherStatusFilter>
                value={statusFilter}
                onChange={handleStatusChange}
                style={{ width: 130 }}
                options={VOUCHER_STATUS_FILTER_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                }))}
              />
            </Space>
          }
        >
          <Table<CampaignVoucherItemDto>
            rowKey={(record) => record.id || `${record.userShortId}-${record.grantedAt}`}
            columns={columns}
            dataSource={items}
            loading={vouchersQuery.isFetching}
            scroll={{ x: 1120 }}
            size="middle"
            pagination={{
              current: page,
              pageSize,
              total: totalCount,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条持券记录`,
              onChange: (nextPage, nextPageSize) => {
                setPage(nextPage)
                if (nextPageSize !== pageSize) {
                  setPageSize(nextPageSize)
                  setPage(1)
                }
              },
            }}
            locale={{
              emptyText: (
                <Empty
                  description={
                    keyword || statusFilter !== 'all'
                      ? '当前筛选条件下暂无持券记录'
                      : '该活动暂未发出任何活动券'
                  }
                />
              ),
            }}
          />
        </Card>
      </Space>
    </Drawer>
  )
}
