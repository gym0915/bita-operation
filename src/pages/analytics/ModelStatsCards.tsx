/**
 * [INPUT]: 依赖 antd Card/Row/Col/Statistic/Tooltip/Typography、@/lib/constants、@/lib/format 与 @/types/analytics。
 * [OUTPUT]: 导出调用和 Token 统计顶部 4 张实时概览卡片组件 ModelStatsCards。
 * [POS]: 模型统计页 KPI 摘要区，展示调用、Token 明细、费用、缓存命中率、节省金额和调用峰值。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  ApiOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Card, Col, Row, Statistic, Tooltip, Typography } from 'antd'
import { MODEL_JOB_TYPE_META } from '@/lib/constants'
import { formatOptionalCny, formatOptionalPercent } from '@/lib/format'
import type { ModelInvocationSummaryDto, ModelInvocationsResponseDto } from '@/types/analytics'

type ModelStatsCardsProps = {
  summary: ModelInvocationSummaryDto | undefined
  tokens?: ModelInvocationsResponseDto['tokens']['summary']
  loading: boolean
}

export default function ModelStatsCards({ summary, tokens, loading }: ModelStatsCardsProps) {
  const count = (value?: number) => value?.toLocaleString('zh-CN') ?? '—'
  const top = summary?.topJobType
  const cards = [
    {
      title: '区间调用与成功率',
      icon: <ApiOutlined style={{ color: 'var(--bita-primary)' }} />,
      value: summary?.totalCalls ?? '—',
      detail: `成功 ${count(summary?.succeededCalls)} / 失败 ${count(summary?.failedCalls)} · 成功率 ${formatOptionalPercent(summary?.successRate)}`,
    },
    {
      title: '区间 Token 消耗',
      icon: <ThunderboltOutlined style={{ color: '#0284c7' }} />,
      value: tokens?.totalTokens ?? '—',
      detail: (
        <>
          输入 {count(tokens?.inputTokens)} / 输出 {count(tokens?.outputTokens)} / 推理 {count(tokens?.reasoningTokens)}
          {' · '}
          <Tooltip title="按 deepseek-flash 高峰/空闲价估算，不含法定节假日">
            <span style={{ cursor: 'help', whiteSpace: 'nowrap' }}>
              预估 {formatOptionalCny(tokens?.estimatedCostCny)}
            </span>
          </Tooltip>
        </>
      ),
    },
    {
      title: 'Prompt 缓存命中率',
      icon: <CheckCircleOutlined style={{ color: 'var(--bita-primary)' }} />,
      value: formatOptionalPercent(tokens?.cacheHitRate),
      detail: (
        <>
          命中 {count(tokens?.cacheHitTokens)} / 未命中 {count(tokens?.cacheMissTokens)} Token
          {tokens?.cacheSavedCny != null && ` · 已省 ${formatOptionalCny(tokens.cacheSavedCny)}`}
        </>
      ),
    },
    {
      title: '峰值时段与热门类型',
      icon: <ClockCircleOutlined style={{ color: '#d97706' }} />,
      value: summary?.peakHourLabel ?? '—',
      detail: top
        ? `峰值 ${count(summary.peakHourCalls)} 次 · ${MODEL_JOB_TYPE_META[top].label} ${count(summary.topJobTypeCalls)} 次`
        : '当前区间暂无调用',
    },
  ]

  return (
    <Row gutter={[16, 16]}>
      {cards.map(({ title, icon, value, detail }) => (
        <Col key={title} xs={24} sm={12} xl={6}>
          <Card
            loading={loading && !summary}
            style={{ borderColor: 'var(--bita-border)', height: '100%' }}
          >
            <Statistic title={title} prefix={icon} value={value} valueStyle={{ fontSize: 22 }} />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {detail}
            </Typography.Text>
          </Card>
        </Col>
      ))}
    </Row>
  )
}
