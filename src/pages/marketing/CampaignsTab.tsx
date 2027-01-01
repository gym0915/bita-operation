/**
 * [INPUT]: 依赖 antd Card/Table/Input/Segmented/Button/Tag/Popconfirm/Tooltip/Empty、@tanstack/react-query、@/api/marketing、@/lib/constants、@/lib/format 与同目录表单/使用情况抽屉组件。
 * [OUTPUT]: 导出「营销活动券」Tab 页面组件 CampaignsTab。
 * [POS]: 活动运营页 Tab 1 容器，负责营销活动搜索筛选、状态流转（发布/暂停/恢复/结束）以及新建/编辑与使用明细抽屉编排。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  BarChartOutlined,
  CheckCircleOutlined,
  EditOutlined,
  PauseCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Modal,
  App as AntdApp,
  Button,
  Card,
  Empty,
  Input,
  Popconfirm,
  Segmented,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useEffect, useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import {
  listMarketingCampaigns,
  fetchGrantRecipient,
  grantCampaignVoucher,
  marketingQueryKeys,
  updateMarketingCampaign,
} from '@/api/marketing'
import {
  MARKETING_ACTIVATION_MODE_LABEL,
  MARKETING_AUDIENCE_LABEL,
  MARKETING_CAMPAIGN_STATUS_FILTER_OPTIONS,
  MARKETING_CAMPAIGN_STATUS_META,
  MARKETING_TRIGGER_EVENT_LABEL,
} from '@/lib/constants'
import { formatBeijingDateTime } from '@/lib/format'
import CampaignFormDrawer from '@/pages/marketing/CampaignFormDrawer'
import CampaignUsageDrawer from '@/pages/marketing/CampaignUsageDrawer'
import type { MarketingCampaignDto, MarketingCampaignStatus } from '@/types/marketing'

type StatusFilter = MarketingCampaignStatus | 'all'

export default function CampaignsTab() {
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const [grant, setGrant] = useState<{
    campaign: MarketingCampaignDto
    shortId: string
    reason: string
    requestId: string
  } | null>(null)
  const grantId = grant?.shortId ?? ''
  const recipient = useQuery({
    queryKey: [...marketingQueryKeys.all, 'recipient', grantId],
    enabled: /^[1-9]\d{7}$/.test(grantId),
    queryFn: ({ signal }) => fetchGrantRecipient(grantId, signal),
  })
  const issue = useMutation({
    mutationFn: grantCampaignVoucher,
    onSuccess: async () => {
      setGrant(null)
      message.success('已发放活动券')
      await queryClient.invalidateQueries({ queryKey: marketingQueryKeys.campaignsAll })
    },
    onError: (error) => message.error(extractErrorMessage(error)),
  })
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const [formOpen, setFormOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<MarketingCampaignDto | null>(null)
  const [usageCampaign, setUsageCampaign] = useState<MarketingCampaignDto | null>(null)
  const [mutatingId, setMutatingId] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim())
    }, 280)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const listQueryParams = {
    status: statusFilter === 'all' ? undefined : statusFilter,
    q: debouncedQuery || undefined,
  }

  const campaignsQuery = useQuery({
    queryKey: marketingQueryKeys.campaignsList(listQueryParams),
    queryFn: ({ signal }) => listMarketingCampaigns(listQueryParams, signal),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: MarketingCampaignStatus }) =>
      updateMarketingCampaign(id, { status }),
    onMutate: ({ id }) => {
      setMutatingId(id)
    },
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: marketingQueryKeys.campaignsAll })
      const statusText: Record<MarketingCampaignStatus, string> = {
        draft: '活动已转为草稿',
        published: '活动已发布上线',
        paused: '活动已暂停发券',
        ended: '活动已永久结束',
      }
      message.success(statusText[updated.status])
    },
    onError: (error) => {
      message.error(extractErrorMessage(error, '状态变更失败'))
    },
    onSettled: () => {
      setMutatingId(null)
    },
  })

  const campaigns = campaignsQuery.data ?? []

  const openCreateDrawer = () => {
    setEditingCampaign(null)
    setFormOpen(true)
  }

  const openEditDrawer = (record: MarketingCampaignDto) => {
    setEditingCampaign(record)
    setFormOpen(true)
  }

  const columns: ColumnsType<MarketingCampaignDto> = [
    {
      title: '活动名称 / 编码',
      key: 'identity',
      width: 230,
      render: (_, record) => (
        <Space direction="vertical" size={2} style={{ maxWidth: 210 }}>
          <Typography.Text strong ellipsis={{ tooltip: record.name }}>
            {record.name}
          </Typography.Text>
          {record.description && (
            <Typography.Text type="secondary" ellipsis={{ tooltip: record.description }} style={{ fontSize: 12 }}>
              {record.description}
            </Typography.Text>
          )}
          <Typography.Text
            code
            copyable={{ text: record.code }}
            ellipsis={{ tooltip: record.code }}
            style={{ fontSize: 11, maxWidth: 200 }}
          >
            {record.code}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '活动对象',
      dataIndex: 'audienceType',
      key: 'audienceType',
      width: 100,
      render: (value: MarketingCampaignDto['audienceType'], record) => (
        <Space direction="vertical" size={2}>
          <span>
            {record.targetTiers.map((t) => (t === 'free' ? '免费' : t === 'trial' ? '试用' : 'Pro')).join('、')}
          </span>
          {record.proPlans.length === 1 && <span>{record.proPlans[0] === 'monthly' ? 'Pro 月卡' : 'Pro 年卡'}</span>}
          <Tag color="geekblue" style={{ margin: 0 }}>
            {MARKETING_AUDIENCE_LABEL[value] ?? value}
          </Tag>
        </Space>
      ),
    },
    {
      title: '触发时机',
      key: 'trigger',
      width: 156,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Typography.Text style={{ fontSize: 13 }}>
            {MARKETING_TRIGGER_EVENT_LABEL[record.triggerEvent] ?? record.triggerEvent}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            {MARKETING_ACTIVATION_MODE_LABEL[record.activationMode] ?? record.activationMode}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '奖品内容',
      key: 'reward',
      width: 210,
      render: (_, record) => {
        const units = record.rewardPayload?.units ?? 0
        const validityText =
          record.rewardValidityDays === null ? '永不过期' : `激活起 ${record.rewardValidityDays} 天有效`
        return (
          <Space direction="vertical" size={4}>
            <Typography.Text strong style={{ color: 'var(--bita-primary)' }}>
              送 {units} 次 · {validityText}
            </Typography.Text>
            {record.triggerEvent === 'user_registered' && record.antiAbuseScope === 'identity_fingerprint' && (
              <Tag color="cyan" bordered={false} style={{ margin: 0, fontSize: 11 }}>
                跨注销身份限领 1 次
              </Tag>
            )}
          </Space>
        )
      },
    },
    {
      title: '活动有效期',
      key: 'validity',
      width: 185,
      render: (_, record) => {
        if (!record.campaignStartsAt && !record.campaignEndsAt) {
          return (
            <Tag color="green" style={{ margin: 0 }}>
              永久有效
            </Tag>
          )
        }
        return (
          <Space direction="vertical" size={2}>
            <Typography.Text style={{ fontSize: 12 }}>
              起：{record.campaignStartsAt ? formatBeijingDateTime(record.campaignStartsAt) : '发布即开始'}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              止：{record.campaignEndsAt ? formatBeijingDateTime(record.campaignEndsAt) : '长期有效'}
            </Typography.Text>
          </Space>
        )
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 92,
      render: (status: MarketingCampaignStatus) => {
        const meta = MARKETING_CAMPAIGN_STATUS_META[status] ?? { label: status, color: 'default' }
        return (
          <Tag color={meta.color} style={{ margin: 0 }}>
            {meta.label}
          </Tag>
        )
      },
    },
    {
      title: '实时数据摘要',
      key: 'metrics',
      width: 190,
      render: (_, record) => {
        const m = record
        return (
          <Tooltip
            title={`总发放 ${m.totalGrantedUnits} 次 · 成功核销 ${m.totalUsedUnits} 次 · 失败退回 ${m.totalReleasedUnits} 次 · 已用完 ${m.exhaustedUsers} 人 · 已过期 ${m.expiredUsers} 人`}
          >
            <Space direction="vertical" size={2}>
              <Typography.Text style={{ fontSize: 12 }}>
                已发 {m.grantedUsers}/{m.maxRecipients} 人 · {m.totalGrantedUnits}/{m.maxUnits} 次
                <br />
                {m.remainingUnits < m.rewardPayload.units
                  ? '剩余预算不足一张'
                  : m.grantedUsers >= m.maxRecipients
                    ? '人数已满，仅限已领用户'
                    : `预算剩余 ${m.remainingUnits} 次`}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                已核销 <strong>{m.totalUsedUnits}</strong> / {m.totalGrantedUnits} 次
              </Typography.Text>
            </Space>
          </Tooltip>
        )
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 148,
      render: (value: string, record) => (
        <Tooltip title={record.publishedAt ? `首次发布：${formatBeijingDateTime(record.publishedAt)}` : '尚未发布'}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {formatBeijingDateTime(value)}
          </Typography.Text>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 268,
      fixed: 'right',
      render: (_, record) => {
        const isMutating = mutatingId === record.id
        const isEnded = record.status === 'ended'

        return (
          <Space size={4} wrap>
            <Button
              type="link"
              size="small"
              icon={<BarChartOutlined />}
              style={{ paddingInline: 4 }}
              onClick={() => setUsageCampaign(record)}
            >
              查看使用情况
            </Button>
            {record.triggerEvent === 'admin_grant' && record.status === 'published' && (
              <Button
                type="link"
                size="small"
                onClick={() => setGrant({ campaign: record, shortId: '', reason: '', requestId: crypto.randomUUID() })}
              >
                手动发券
              </Button>
            )}

            {isEnded ? (
              <Tooltip title="已结束活动为只读终态，不可编辑">
                <Button type="link" size="small" icon={<EditOutlined />} disabled style={{ paddingInline: 4 }}>
                  编辑
                </Button>
              </Tooltip>
            ) : (
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                style={{ paddingInline: 4 }}
                onClick={() => openEditDrawer(record)}
              >
                编辑
              </Button>
            )}

            {record.status === 'draft' && (
              <Popconfirm
                title="确认发布该活动？"
                description="发布后符合条件的用户将按触发条件获发活动券。"
                okText="确认发布"
                cancelText="取消"
                okButtonProps={{ loading: isMutating }}
                onConfirm={() => statusMutation.mutate({ id: record.id, status: 'published' })}
              >
                <Button
                  type="link"
                  size="small"
                  icon={<CheckCircleOutlined />}
                  loading={isMutating}
                  style={{ paddingInline: 4 }}
                >
                  发布
                </Button>
              </Popconfirm>
            )}

            {record.status === 'published' && (
              <Popconfirm
                title="确认暂停该活动？"
                description="暂停后用户不再领券，但已发出的券不受影响，后续可随时恢复。"
                okText="确认暂停"
                cancelText="取消"
                okButtonProps={{ loading: isMutating }}
                onConfirm={() => statusMutation.mutate({ id: record.id, status: 'paused' })}
              >
                <Button
                  type="link"
                  size="small"
                  icon={<PauseCircleOutlined />}
                  loading={isMutating}
                  style={{ paddingInline: 4 }}
                >
                  暂停
                </Button>
              </Popconfirm>
            )}

            {record.status === 'paused' && (
              <Popconfirm
                title="确认恢复发布该活动？"
                description="恢复后符合条件的用户将继续按当前配置领券。"
                okText="确认恢复"
                cancelText="取消"
                okButtonProps={{ loading: isMutating }}
                onConfirm={() => statusMutation.mutate({ id: record.id, status: 'published' })}
              >
                <Button
                  type="link"
                  size="small"
                  icon={<CheckCircleOutlined />}
                  loading={isMutating}
                  style={{ paddingInline: 4 }}
                >
                  恢复
                </Button>
              </Popconfirm>
            )}

            {!isEnded && (
              <Popconfirm
                title="确认永久结束该活动？"
                description="结束后不可逆，无法恢复或重新发布；此前已发出的券在有效期内仍可正常使用。"
                okText="确认结束"
                cancelText="取消"
                okButtonProps={{ danger: true, loading: isMutating }}
                onConfirm={() => statusMutation.mutate({ id: record.id, status: 'ended' })}
              >
                <Button
                  type="link"
                  size="small"
                  danger
                  icon={<StopOutlined />}
                  loading={isMutating}
                  style={{ paddingInline: 4 }}
                >
                  结束
                </Button>
              </Popconfirm>
            )}
          </Space>
        )
      },
    },
  ]

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {/* 顶部工具栏 */}
      <Card style={{ borderColor: 'var(--bita-border)' }} styles={{ body: { padding: '14px 20px' } }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <Space wrap size={12}>
            <Input
              allowClear
              prefix={<SearchOutlined style={{ color: 'var(--bita-text-secondary)' }} />}
              placeholder="按活动名称 / 编码搜索"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onPressEnter={() => setDebouncedQuery(searchInput.trim())}
              style={{ width: 240 }}
            />

            <Segmented<StatusFilter>
              value={statusFilter}
              onChange={setStatusFilter}
              options={MARKETING_CAMPAIGN_STATUS_FILTER_OPTIONS.map((opt) => ({
                label: opt.label,
                value: opt.value,
              }))}
            />
          </Space>

          <Space wrap size={10}>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              共 <strong>{campaigns.length}</strong> 个活动
            </Typography.Text>

            <Button
              icon={<ReloadOutlined />}
              loading={campaignsQuery.isFetching}
              onClick={() => void campaignsQuery.refetch()}
            >
              刷新
            </Button>

            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateDrawer}>
              新建活动
            </Button>
          </Space>
        </div>
      </Card>

      {campaignsQuery.isError && (
        <Alert
          type="error"
          showIcon
          message="加载营销活动列表失败"
          description={extractErrorMessage(campaignsQuery.error)}
          action={
            <Button size="small" onClick={() => void campaignsQuery.refetch()}>
              重试
            </Button>
          }
        />
      )}

      {/* 活动管理表格 */}
      <Card style={{ borderColor: 'var(--bita-border)' }} styles={{ body: { padding: 0 } }}>
        <Table<MarketingCampaignDto>
          rowKey="id"
          columns={columns}
          dataSource={campaigns}
          loading={campaignsQuery.isPending || campaignsQuery.isFetching}
          scroll={{ x: 1620 }}
          pagination={{
            defaultPageSize: 20,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 个活动`,
          }}
          locale={{
            emptyText: (
              <Empty
                description={
                  debouncedQuery || statusFilter !== 'all'
                    ? '当前筛选条件下暂无营销活动'
                    : '暂无营销活动，点击右上角「新建活动」配置新客活动券'
                }
              >
                {!debouncedQuery && statusFilter === 'all' && (
                  <Button type="primary" icon={<PlusOutlined />} onClick={openCreateDrawer}>
                    新建首个活动
                  </Button>
                )}
              </Empty>
            ),
          }}
        />
      </Card>

      <Modal
        title="手动发券"
        open={!!grant}
        onCancel={() => {
          if (!issue.isPending) setGrant(null)
        }}
        okText="确认发放"
        cancelText="取消"
        confirmLoading={issue.isPending}
        okButtonProps={{ disabled: !recipient.data?.recipient || recipient.isFetching || !grant?.reason.trim() }}
        onOk={() => {
          if (grant)
            issue.mutate({
              campaignId: grant.campaign.id,
              shortId: grant.shortId,
              reason: grant.reason.trim(),
              requestId: grant.requestId,
            })
        }}
      >
        {grant && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Typography.Text>
              {grant.campaign.name} · 赠送 {grant.campaign.rewardPayload.units} 次
            </Typography.Text>
            <Input
              aria-label="用户短 ID"
              placeholder="输入 8 位用户短 ID"
              disabled={issue.isPending}
              maxLength={8}
              value={grant.shortId}
              onChange={(e) => setGrant({ ...grant, shortId: e.target.value.trim(), requestId: crypto.randomUUID() })}
            />
            <Typography.Text type="secondary">
              {recipient.isFetching
                ? '正在核对用户…'
                : recipient.isError
                  ? '查询失败，请重试'
                  : recipient.data?.recipient
                    ? `${recipient.data.recipient.displayName} · ${recipient.data.recipient.tier}`
                    : grantId.length === 8
                      ? '找不到该用户'
                      : '请先核对用户昵称和身份'}
            </Typography.Text>
            <Input.TextArea
              aria-label="发放原因"
              disabled={issue.isPending}
              maxLength={200}
              showCount
              placeholder="填写发放原因"
              value={grant.reason}
              onChange={(e) => setGrant({ ...grant, reason: e.target.value })}
            />
          </Space>
        )}
      </Modal>
      <CampaignFormDrawer
        open={formOpen}
        campaign={editingCampaign}
        onClose={() => {
          setFormOpen(false)
          setEditingCampaign(null)
        }}
        onSaved={(nextStatus) => {
          setFormOpen(false)
          setEditingCampaign(null)
          if (statusFilter !== 'all' && statusFilter !== nextStatus) {
            setStatusFilter('all')
          }
        }}
      />

      <CampaignUsageDrawer campaign={usageCampaign} onClose={() => setUsageCampaign(null)} />
    </Space>
  )
}
