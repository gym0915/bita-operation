/**
 * [INPUT]: 依赖 recharts、antd Card/Empty/Spin/Typography、@/lib/format 与 @/types/admin。
 * [OUTPUT]: 导出每日新增与老用户登录双系列趋势图组件 UserTrendChart。
 * [POS]: 用户管理页核心可视化模块，Tooltip 同步展示当日 DAU 与前日新增次日留存人数。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Card, Empty, Spin, Typography } from 'antd'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatShortDate } from '@/lib/format'
import type { AdminUserDailyStatsDto } from '@/types/admin'

type UserTrendChartProps = {
  daily: AdminUserDailyStatsDto[]
  days: number
  loading: boolean
}

type CustomTooltipProps = {
  active?: boolean
  payload?: ReadonlyArray<{
    payload?: AdminUserDailyStatsDto
  }>
}

function TrendTooltip({ active, payload }: CustomTooltipProps) {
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
        minWidth: 196,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--bita-text)' }}>{row.date}</div>
      <div style={{ display: 'grid', gap: 5, fontSize: 13 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ color: '#2f6f4e' }}>● 新用户注册</span>
          <strong>{row.newUsers} 人</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ color: '#d97706' }}>● 老用户登录</span>
          <strong>{row.returningUsers} 人</strong>
        </div>
        <div
          style={{
            borderTop: '1px dashed var(--bita-border)',
            marginTop: 4,
            paddingTop: 6,
            display: 'grid',
            gap: 4,
            color: 'var(--bita-text-secondary)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
            <span>当日活跃（DAU）</span>
            <strong style={{ color: 'var(--bita-text)' }}>{row.dau} 人</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
            <span>前日新增次日留存</span>
            <strong style={{ color: 'var(--bita-text)' }}>{row.d1RetainedFromPrevDay} 人</strong>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function UserTrendChart({ daily, days, loading }: UserTrendChartProps) {
  return (
    <Card
      title={`近 ${days} 天新增与回访趋势`}
      extra={
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          自然日时区：Asia/Shanghai
        </Typography.Text>
      }
      style={{ borderColor: 'var(--bita-border)' }}
    >
      <Spin spinning={loading}>
        {daily.length === 0 ? (
          <div style={{ padding: '48px 0' }}>
            <Empty description="暂无趋势数据" />
          </div>
        ) : (
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ top: 10, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9ede8" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  tick={{ fontSize: 12, fill: '#5c6b62' }}
                  axisLine={{ stroke: '#dce2dc' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#5c6b62' }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip content={<TrendTooltip />} />
                <Legend wrapperStyle={{ fontSize: 13, paddingTop: 8 }} />
                <Line
                  type="monotone"
                  dataKey="newUsers"
                  name="新用户注册"
                  stroke="#2f6f4e"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#2f6f4e' }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="returningUsers"
                  name="老用户登录"
                  stroke="#d97706"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#d97706' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Spin>
    </Card>
  )
}
