/**
 * [INPUT]: 依赖 antd Card/Row/Col/Statistic/Typography、@/lib/constants、@/lib/format 与 @/types/analytics。
 * [OUTPUT]: 导出调用和 Token 统计顶部 4 张实时概览卡片组件 ModelStatsCards。
 * [POS]: 模型统计页 KPI 摘要区，展示区间总调用、最繁忙时段、调用最多类型与整体成功率。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  ApiOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Card, Col, Row, Statistic, Typography } from 'antd'
import { MODEL_JOB_TYPE_META } from '@/lib/constants'
import { formatOptionalPercent, formatPercent } from '@/lib/format'
import type { ModelInvocationSummaryDto, ModelInvocationsResponseDto } from '@/types/analytics'

type ModelStatsCardsProps = {
  summary: ModelInvocationSummaryDto | undefined
  tokens?: ModelInvocationsResponseDto['tokens']['summary']
  loading: boolean
}

export default function ModelStatsCards({ summary, tokens, loading }: ModelStatsCardsProps) {
  const unit = tokens ? 'Token' : '次'
  const total = tokens?.totalTokens ?? summary?.totalCalls ?? 0
  const succeeded = tokens?.succeededTokens ?? summary?.succeededCalls ?? 0
  const failed = tokens?.failedTokens ?? summary?.failedCalls ?? 0
  const peakHourLabel = (tokens ?? summary)?.peakHourLabel
  const peak = tokens?.peakHourTokens ?? summary?.peakHourCalls ?? 0
  const topJobType = (tokens ?? summary)?.topJobType
  const top = tokens?.topJobTypeTokens ?? summary?.topJobTypeCalls ?? 0
  const topJobTypeLabel = topJobType ? MODEL_JOB_TYPE_META[topJobType].label : '—'
  const topJobTypeShare = total > 0 ? formatPercent(top / total) : null
  const empty = tokens ? '当前区间暂无 Token 消耗' : '当前区间暂无调用'

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title={tokens ? '区间 Token 总消耗' : '区间总调用次数'}
            value={total}
            prefix={<ApiOutlined style={{ color: 'var(--bita-primary)' }} />}
            suffix={unit}
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            成功调用 {succeeded.toLocaleString()} / 失败调用 {failed.toLocaleString()}
          </Typography.Text>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title={tokens ? '消耗最高时段' : '最繁忙时段'}
            value={peakHourLabel ?? '—'}
            prefix={<ClockCircleOutlined style={{ color: '#d97706' }} />}
            valueStyle={{ fontSize: 22 }}
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {peakHourLabel ? `共 ${peak.toLocaleString()} ${unit}` : empty}
          </Typography.Text>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title={tokens ? '消耗最高的类型' : '调用最多的类型'}
            value={topJobTypeLabel}
            prefix={<ThunderboltOutlined style={{ color: '#0284c7' }} />}
            valueStyle={{ fontSize: 22 }}
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {topJobType && topJobTypeShare
              ? `${top.toLocaleString()} ${unit}，占比 ${topJobTypeShare}`
              : empty}
          </Typography.Text>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title="整体调用成功率"
            value={formatOptionalPercent(summary?.successRate)}
            prefix={<CheckCircleOutlined style={{ color: '#2f6f4e' }} />}
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {(summary?.totalCalls ?? 0) > 0
              ? `成功 ${summary?.succeededCalls} / 总计 ${summary?.totalCalls} 次`
              : '当前区间暂无调用'}
          </Typography.Text>
        </Card>
      </Col>
    </Row>
  )
}
