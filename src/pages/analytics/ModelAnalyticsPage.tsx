/**
 * [INPUT]: 依赖 antd Alert/Button/Card/Segmented/Select/Space/Typography、@tanstack/react-query、@/api/analytics、@/lib/constants 与同目录子组件。
 * [OUTPUT]: 导出模型统计主页面组件 ModelAnalyticsPage。
 * [POS]: 路由 /analytics/models 的页面容器，切换调用次数与 Token 消耗，整合多维筛选工具栏、4 卡实时概览、24 小时堆叠柱状图与 6 档/24 行明细表。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { ReloadOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Segmented, Select, Space, Typography } from 'antd'
import { useState } from 'react'
import { adminAnalyticsQueryKeys, fetchModelInvocations } from '@/api/analytics'
import { extractErrorMessage } from '@/api/client'
import {
  MODEL_INVOCATION_RANGE_OPTIONS,
  MODEL_INVOCATION_STATUS_OPTIONS,
  MODEL_JOB_TYPE_META,
  MODEL_JOB_TYPE_ORDER,
} from '@/lib/constants'
import ModelBreakdownTable from '@/pages/analytics/ModelBreakdownTable'
import ModelHourlyChart from '@/pages/analytics/ModelHourlyChart'
import ModelStatsCards from '@/pages/analytics/ModelStatsCards'
import type {
  ModelInvocationRange,
  ModelInvocationStatusFilter,
  ModelJobType,
} from '@/types/analytics'

const JOB_TYPE_SELECT_OPTIONS = MODEL_JOB_TYPE_ORDER.map((jobType) => ({
  value: jobType,
  label: MODEL_JOB_TYPE_META[jobType].label,
}))

export default function ModelAnalyticsPage() {
  const [metric, setMetric] = useState<'calls' | 'tokens'>('calls')
  const [range, setRange] = useState<ModelInvocationRange>('7d')
  const [status, setStatus] = useState<ModelInvocationStatusFilter>('all')
  const [jobTypes, setJobTypes] = useState<ModelJobType[]>([])

  const analyticsQuery = useQuery({
    queryKey: adminAnalyticsQueryKeys.modelInvocations({ range, status, jobTypes }),
    queryFn: ({ signal }) => fetchModelInvocations({ range, status, jobTypes }, signal),
    placeholderData: keepPreviousData,
  })

  const data = analyticsQuery.data
  const tokens = metric === 'tokens' ? data?.tokens : undefined
  const hourly = tokens
    ? tokens.hourly.map((row, i) => ({ ...row, successRate: data?.hourly[i]?.successRate ?? null }))
    : data?.hourly ?? []
  const periods = tokens
    ? tokens.periods.map((row, i) => ({ ...row, successRate: data?.periods[i]?.successRate ?? null }))
    : data?.periods ?? []

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {/* 顶部筛选工具栏 */}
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
            <Segmented<'calls' | 'tokens'>
              value={metric}
              onChange={setMetric}
              options={[
                { label: '调用次数', value: 'calls' },
                { label: 'Token 消耗', value: 'tokens', disabled: !data?.tokens },
              ]}
            />
            <Space size={8}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                日期范围
              </Typography.Text>
              <Segmented<ModelInvocationRange>
                value={range}
                onChange={setRange}
                options={MODEL_INVOCATION_RANGE_OPTIONS.map((opt) => ({
                  label: opt.label,
                  value: opt.value,
                }))}
              />
            </Space>

            <Space size={8}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                调用状态
              </Typography.Text>
              <Select<ModelInvocationStatusFilter>
                value={status}
                onChange={setStatus}
                style={{ width: 112 }}
                options={MODEL_INVOCATION_STATUS_OPTIONS.map((opt) => ({
                  label: opt.label,
                  value: opt.value,
                }))}
              />
            </Space>

            <Space size={8}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                模型类型
              </Typography.Text>
              <Select<ModelJobType[]>
                mode="multiple"
                allowClear
                maxTagCount="responsive"
                placeholder="全部类型"
                value={jobTypes}
                onChange={(next) => setJobTypes(next ?? [])}
                options={JOB_TYPE_SELECT_OPTIONS}
                style={{ minWidth: 220, maxWidth: 360 }}
              />
            </Space>
          </Space>

          <Button
            type="primary"
            ghost
            icon={<ReloadOutlined />}
            loading={analyticsQuery.isFetching}
            onClick={() => void analyticsQuery.refetch()}
          >
            刷新实时数据
          </Button>
        </div>
      </Card>

      {analyticsQuery.isError && (
        <Alert
          type="error"
          showIcon
          message="加载模型调用统计失败"
          description={extractErrorMessage(analyticsQuery.error)}
          action={
            <Button size="small" onClick={() => void analyticsQuery.refetch()}>
              重试
            </Button>
          }
        />
      )}

      <ModelStatsCards tokens={tokens?.summary} summary={data?.summary} loading={analyticsQuery.isFetching} />

      <ModelHourlyChart
        hourly={hourly}
        tokens={!!tokens}
        totalCalls={tokens?.summary.totalTokens ?? data?.summary.totalCalls ?? 0}
        timezone={data?.timezone}
        startAt={data?.startAt}
        endAt={data?.endAt}
        loading={analyticsQuery.isFetching}
      />

      <ModelBreakdownTable
        periods={periods}
        hourly={hourly}
        tokens={!!tokens}
        loading={analyticsQuery.isFetching}
      />
    </Space>
  )
}
