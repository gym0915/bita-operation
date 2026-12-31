/**
 * [INPUT]: 依赖 recharts、antd Card/Empty/Spin/Typography、@/lib/constants、@/lib/format 与 @/types/analytics。
 * [OUTPUT]: 导出 24 小时调用与 Token 堆叠柱状图组件 ModelHourlyChart。
 * [POS]: 模型统计页核心可视化模块，按小时堆叠展示 6 类模型调用量并在 Tooltip 呈现各类型分布与成功率。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Card, Empty, Spin, Typography } from 'antd'
import { useMemo } from 'react'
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
import { formatDateTime, formatOptionalPercent } from '@/lib/format'
import type { ModelInvocationHourlyDto, ModelJobType } from '@/types/analytics'

type ModelHourlyChartProps = {
  hourly: ModelInvocationHourlyDto[]
  totalCalls: number
  timezone?: string
  startAt?: string
  endAt?: string
  tokens: boolean
  loading: boolean
}

type FlattenedHourlyRow = ModelInvocationHourlyDto & Record<ModelJobType, number>

type CustomTooltipProps = {
  tokens: boolean
  active?: boolean
  payload?: ReadonlyArray<{
    payload?: FlattenedHourlyRow
  }>
}

function HourlyTooltip({ active, payload, tokens }: CustomTooltipProps) {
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
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ color: 'var(--bita-text-secondary)' }}>{tokens ? '该小时总消耗' : '该小时总调用'}</span>
          <strong>{row.total.toLocaleString()} {tokens ? 'Token' : '次'}</strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ color: 'var(--bita-text-secondary)' }}>调用成功率</span>
          <strong>
            {formatOptionalPercent(row.successRate)}
            {row.total > 0 ? `（${row.succeeded}/${row.total}）` : ''}
          </strong>
        </div>

        <div
          style={{
            borderTop: '1px dashed var(--bita-border)',
            marginTop: 4,
            paddingTop: 6,
            display: 'grid',
            gap: 4,
          }}
        >
          {MODEL_JOB_TYPE_ORDER.map((jobType) => {
            const meta = MODEL_JOB_TYPE_META[jobType]
            const count = row.byType[jobType] ?? 0
            return (
              <div
                key={jobType}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  color: count > 0 ? 'var(--bita-text)' : 'var(--bita-text-secondary)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: meta.color,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  {meta.label}
                </span>
                <strong style={{ fontWeight: count > 0 ? 600 : 400 }}>{count.toLocaleString()} {tokens ? 'Token' : '次'}</strong>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function ModelHourlyChart({
  hourly,
  totalCalls,
  timezone = 'Asia/Shanghai',
  startAt,
  endAt,
  tokens,
  loading,
}: ModelHourlyChartProps) {
  const chartData = useMemo<FlattenedHourlyRow[]>(
    () =>
      hourly.map((item) => ({
        ...item,
        recipe_generate: item.byType.recipe_generate ?? 0,
        recipe_nutrition: item.byType.recipe_nutrition ?? 0,
        meal_image_analysis: item.byType.meal_image_analysis ?? 0,
        meal_edit: item.byType.meal_edit ?? 0,
        recipe_triage: item.byType.recipe_triage ?? 0,
        plating_recognition: item.byType.plating_recognition ?? 0,
      })),
    [hourly],
  )

  const hasData = chartData.length > 0 && totalCalls > 0

  return (
    <Card
      title={tokens ? '24 小时 Token 消耗分布' : '24 小时模型调用分布'}
      extra={
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {startAt && endAt
            ? `${formatDateTime(startAt)} ~ ${formatDateTime(endAt)}（${timezone}）`
            : `统计时区：${timezone}`}
        </Typography.Text>
      }
      style={{ borderColor: 'var(--bita-border)' }}
    >
      <Spin spinning={loading}>
        {!hasData ? (
          <div style={{ padding: '48px 0' }}>
            <Empty description={tokens ? '当前筛选条件下暂无 Token 消耗' : '当前筛选条件下暂无模型调用记录'} />
          </div>
        ) : (
          <div style={{ width: '100%', height: 340 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 4 }}>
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
                  width={44}
                />
                <Tooltip content={<HourlyTooltip tokens={tokens} />} cursor={{ fill: 'rgba(47, 111, 78, 0.06)' }} />
                <Legend wrapperStyle={{ fontSize: 13, paddingTop: 10 }} />
                {MODEL_JOB_TYPE_ORDER.map((jobType) => {
                  const meta = MODEL_JOB_TYPE_META[jobType]
                  return (
                    <Bar
                      key={jobType}
                      dataKey={jobType}
                      name={meta.label}
                      stackId="calls"
                      fill={meta.color}
                      maxBarSize={28}
                    />
                  )
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Spin>
    </Card>
  )
}
