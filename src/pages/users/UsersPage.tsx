/**
 * [INPUT]: 依赖 antd Card/Segmented/Table/Input/Tag、@tanstack/react-query、@/api/users 与同目录子组件。
 * [OUTPUT]: 导出用户管理主页面组件 UsersPage。
 * [POS]: 路由 /users 的页面容器，整合实时指标卡、双系列留存趋势图与可搜索分页用户明细表。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { ReloadOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Input,
  Segmented,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { extractErrorMessage } from '@/api/client'
import {
  adminUsersQueryKeys,
  fetchAdminUsersList,
  fetchAdminUserStats,
} from '@/api/users'
import {
  DEFAULT_USERS_PAGE_SIZE,
  USER_PROVIDER_FILTER_OPTIONS,
  USER_PROVIDER_LABEL,
  USER_STATS_DAYS_OPTIONS,
} from '@/lib/constants'
import { formatDateTime } from '@/lib/format'
import UserStatsCards from '@/pages/users/UserStatsCards'
import UserTrendChart from '@/pages/users/UserTrendChart'
import type {
  AdminUserListItemDto,
  AdminUserProviderFilter,
} from '@/types/admin'

export default function UsersPage() {
  const [days, setDays] = useState<number>(14)
  const [provider, setProvider] = useState<AdminUserProviderFilter>('all')
  const [page, setPage] = useState<number>(1)
  const [pageSize, setPageSize] = useState<number>(DEFAULT_USERS_PAGE_SIZE)
  const [searchInput, setSearchInput] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')

  const statsQuery = useQuery({
    queryKey: adminUsersQueryKeys.stats({ days, provider }),
    queryFn: ({ signal }) => fetchAdminUserStats({ days, provider }, signal),
  })

  const usersQuery = useQuery({
    queryKey: adminUsersQueryKeys.list({ page, pageSize, q: keyword, provider }),
    queryFn: ({ signal }) =>
      fetchAdminUsersList({ page, pageSize, q: keyword, provider }, signal),
    placeholderData: keepPreviousData,
  })

  const handleProviderChange = (nextProvider: AdminUserProviderFilter) => {
    setProvider(nextProvider)
    setPage(1)
  }

  const handleSearch = (value: string) => {
    setKeyword(value.trim())
    setPage(1)
  }

  const handleRefreshAll = () => {
    void Promise.all([statsQuery.refetch(), usersQuery.refetch()])
  }

  const columns: ColumnsType<AdminUserListItemDto> = [
    {
      title: '用户昵称',
      dataIndex: 'displayName',
      key: 'displayName',
      width: 240,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{record.displayName || '未命名用户'}</Typography.Text>
          {(record.account || record.email) && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {record.account || record.email}
            </Typography.Text>
          )}
        </Space>
      ),
    },
    {
      title: '登录方式',
      dataIndex: 'provider',
      key: 'provider',
      width: 130,
      render: (value: string | null) => {
        const meta = value ? USER_PROVIDER_LABEL[value] : undefined
        if (!meta) {
          return <Tag>{value || '未知'}</Tag>
        }
        return <Tag color={meta.color}>{meta.label}</Tag>
      },
    },
    {
      title: '注册日期',
      dataIndex: 'registeredDate',
      key: 'registeredDate',
      width: 140,
      render: (value: string, record) => (
        <Tooltip title={`注册时间：${formatDateTime(record.createdAt)}`}>
          <span>{value}</span>
        </Tooltip>
      ),
    },
    {
      title: '最近活跃日期',
      dataIndex: 'lastActiveDate',
      key: 'lastActiveDate',
      width: 140,
      render: (value: string | null, record) =>
        value ? (
          <Tooltip title={`最近活跃时间：${formatDateTime(record.lastSeenAt)}`}>
            <span>{value}</span>
          </Tooltip>
        ) : (
          <Typography.Text type="secondary">-</Typography.Text>
        ),
    },
    {
      title: '注册后活跃天数',
      dataIndex: 'activeDaysAfterRegister',
      key: 'activeDaysAfterRegister',
      width: 140,
      align: 'right',
      render: (value: number) => <span>{value} 天</span>,
    },
    {
      title: '次日及以后回访',
      dataIndex: 'returnedAfterRegister',
      key: 'returnedAfterRegister',
      width: 150,
      render: (returned: boolean) =>
        returned ? (
          <Tag color="success">已回访</Tag>
        ) : (
          <Tag color="default">未回访</Tag>
        ),
    },
  ]

  const isRefreshing = statsQuery.isFetching || usersQuery.isFetching

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {/* 顶部筛选控制栏 */}
      <Card
        style={{ borderColor: 'var(--bita-border)' }}
        styles={{ body: { padding: '14px 20px' } }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <Space wrap size={16}>
            <Space size={8}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                时间范围
              </Typography.Text>
              <Segmented<number>
                value={days}
                onChange={setDays}
                options={USER_STATS_DAYS_OPTIONS.map((opt) => ({
                  label: opt.label,
                  value: opt.value,
                }))}
              />
            </Space>

            <Space size={8}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                来源筛选
              </Typography.Text>
              <Segmented<AdminUserProviderFilter>
                value={provider}
                onChange={handleProviderChange}
                options={USER_PROVIDER_FILTER_OPTIONS.map((opt) => ({
                  label: opt.label,
                  value: opt.value,
                }))}
              />
            </Space>
          </Space>

          <Button
            type="primary"
            ghost
            icon={<ReloadOutlined />}
            loading={isRefreshing}
            onClick={handleRefreshAll}
          >
            刷新实时数据
          </Button>
        </div>
      </Card>

      {statsQuery.isError && (
        <Alert
          type="error"
          showIcon
          message="加载用户实时统计失败"
          description={extractErrorMessage(statsQuery.error)}
          action={
            <Button size="small" onClick={() => statsQuery.refetch()}>
              重试
            </Button>
          }
        />
      )}

      <UserStatsCards
        summary={statsQuery.data?.summary}
        loading={statsQuery.isFetching}
      />

      <UserTrendChart
        daily={statsQuery.data?.daily ?? []}
        days={days}
        loading={statsQuery.isFetching}
      />

      {/* 用户分页明细表 */}
      <Card
        title="用户明细列表"
        style={{ borderColor: 'var(--bita-border)' }}
        extra={
          <Input.Search
            placeholder="搜索昵称 / 账号 / 邮箱"
            allowClear
            value={searchInput}
            onChange={(event) => {
              const nextValue = event.target.value
              setSearchInput(nextValue)
              if (nextValue === '') {
                setKeyword('')
                setPage(1)
              }
            }}
            onSearch={handleSearch}
            style={{ width: 280 }}
          />
        }
      >
        {usersQuery.isError && (
          <Alert
            type="error"
            showIcon
            message="加载用户列表失败"
            description={extractErrorMessage(usersQuery.error)}
            style={{ marginBottom: 16 }}
            action={
              <Button size="small" onClick={() => usersQuery.refetch()}>
                重试
              </Button>
            }
          />
        )}

        <Table<AdminUserListItemDto>
          rowKey="id"
          columns={columns}
          dataSource={usersQuery.data?.items ?? []}
          loading={usersQuery.isFetching}
          scroll={{ x: 860 }}
          pagination={{
            current: page,
            pageSize,
            total: usersQuery.data?.total ?? 0,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `共 ${total} 位用户`,
            onChange: (nextPage, nextPageSize) => {
              setPage(nextPage)
              if (nextPageSize !== pageSize) {
                setPageSize(nextPageSize)
                setPage(1)
              }
            },
          }}
        />
      </Card>
    </Space>
  )
}
