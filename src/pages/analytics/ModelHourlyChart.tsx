/**
 * [INPUT]: 依赖 recharts、antd Card/Empty/Segmented/Spin/Typography、@/lib/constants、@/lib/format 与 @/types/analytics。
 * [OUTPUT]: 导出 24 小时调用与 Token 堆叠柱状图组件 ModelHourlyChart。
 * [POS]: 模型统计页核心可视化模块，按小时展示调用、Token 或缓存分布，悬浮提示包含预估费用和缓存节省金额。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Card, Empty, Segmented, Spin, Typography } from 'antd'
import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { MODEL_JOB_TYPE_META, MODEL_JOB_TYPE_ORDER } from '@/lib/constants'
import { formatBeijingDateTime, formatOptionalCny, formatOptionalPercent } from '@/lib/format'
import type { ModelInvocationHourlyDto, ModelStatsRow } from '@/types/analytics'

type ModelHourlyChartProps = {
  hourly: HourlyRow[]
  timezone?: string
  startAt?: string
  endAt?: string
  loading: boolean
}

type HourlyRow = ModelStatsRow<ModelInvocationHourlyDto>
type Metric = 'calls' | 'tokens' | 'cache'

type CustomTooltipProps = {
  active?: boolean
  payload?: ReadonlyArray<{
    payload?: HourlyRow
  }>
}

function HourlyTooltip({ active, payload }: CustomTooltipProps) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid var(--bita-border)',
        borderRadius: 10,
        padding: '10px 14px',
        boxShadow: '0 8px 24px rgba(28, 36, 31, 0.1)',
        minWidth: 224,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--bita-text)' }}>
        {row.rangeLabel || row.label}
      </div>

      <div style={{ display: 'grid', gap: 5, fontSize: 13 }}>
        {[
          ['调用次数', row.total.toLocaleString()],
          ['成功率', formatOptionalPercent(row.successRate)],
          ['总 Token', row.tokens.total.toLocaleString()],
          ['缓存命中 Token', row.tokens.cacheHitTokens.toLocaleString()],
          ['缓存未命中 Token', row.tokens.cacheMissTokens.toLocaleString()],
          ['缓存命中率', formatOptionalPercent(row.tokens.cacheHitRate)],
          ['预估费用', formatOptionalCny(row.tokens.estimatedCostCny)],
          ['缓存已省', formatOptionalCny(row.tokens.cacheSavedCny)],
        ].map(([label, value]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
            <Typography.Text type="secondary">{label}</Typography.Text>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ModelHourlyChart({
  hourly,
  timezone = 'Asia/Shanghai',
  startAt,
  endAt,
  loading,
}: ModelHourlyChartProps) {
  const [metric, setMetric] = useState<Metric>('calls')
  const series = metric === 'cache'
    ? [
        { key: 'tokens.cacheHitTokens', label: '命中 Token', color: 'var(--bita-primary)' },
        { key: 'tokens.cacheMissTokens', label: '未命中 Token', color: '#d97706' },
      ]
    : MODEL_JOB_TYPE_ORDER.map((type) => ({
        key: `${metric === 'tokens' ? 'tokens.' : ''}byType.${type}`,
        ...MODEL_JOB_TYPE_META[type],
      }))
  const hasData = hourly.some(({ total, tokens }) => {
    if (metric === 'cache') return tokens.cacheHitRate !== null
    return (metric === 'calls' ? total : tokens.total) > 0
  })

  return (
    <Card
      title="24 小时分布"
      extra={
        <Segmented<Metric>
          size="small"
          value={metric}
          onChange={setMetric}
          options={[
            { label: '调用次数', value: 'calls' },
            { label: 'Token 消耗', value: 'tokens' },
            { label: '缓存命中分布', value: 'cache' },
          ]}
        />
      }
      style={{ borderColor: 'var(--bita-border)' }}
    >
      <Spin spinning={loading}>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {startAt && endAt
            ? `${formatBeijingDateTime(startAt)} ~ ${formatBeijingDateTime(endAt)}（${timezone}）`
            : `统计时区：${timezone}`}
        </Typography.Text>
        {!hasData ? (
          <div style={{ padding: '48px 0' }}>
            <Empty description={metric === 'cache' ? '当前区间暂无缓存数据' : metric === 'tokens' ? '当前区间暂无 Token 消耗' : '当前区间暂无调用'} />
          </div>
        ) : (
          <div style={{ width: '100%', height: 340 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly} margin={{ top: 10, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9ede8" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#5c6b62' }}
                  axisLine={{ stroke: '#dce2dc' }}
                  tickLine={false}
                  minTickGap={6}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#5c6b62' }}
                  axisLine={false}
                  tickLine={false}
                  width={80}
                />
                <Tooltip content={<HourlyTooltip />} cursor={{ fill: 'rgba(47, 111, 78, 0.06)' }} />
                <Legend wrapperStyle={{ fontSize: 13, paddingTop: 10 }} />
                {series.map(({ key, label, color }) => (
                  <Bar key={key} dataKey={key} name={label} stackId={metric} fill={color} maxBarSize={28} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Spin>
    </Card>
  )
}
