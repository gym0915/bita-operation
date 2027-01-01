/**
 * [INPUT]: 依赖 antd Card/Segmented/Space/Table/Tag/Typography、@/lib/constants、@/lib/format 与 @/types/analytics。
 * [OUTPUT]: 导出调用与 Token 时段明细表组件 ModelBreakdownTable。
 * [POS]: 按饮食时段或小时展示调用、Token、预估费用和缓存概览，或按模型类型拆解调用量和 Token。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Card, Segmented, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import { MODEL_JOB_TYPE_META, MODEL_JOB_TYPE_ORDER } from '@/lib/constants'
import { formatOptionalCny, formatOptionalPercent, formatPercent } from '@/lib/format'
import type {
  ModelInvocationHourlyDto,
  ModelInvocationPeriodDto,
  ModelStatsRow,
} from '@/types/analytics'

type BreakdownViewMode = 'periods' | 'hourly'

type BreakdownRow = ModelStatsRow<ModelInvocationHourlyDto> | ModelStatsRow<ModelInvocationPeriodDto>
type DetailView = 'overview' | 'byType'

type ModelBreakdownTableProps = {
  periods: ModelStatsRow<ModelInvocationPeriodDto>[]
  hourly: ModelStatsRow<ModelInvocationHourlyDto>[]
  loading: boolean
}

function renderCountCell(value: number, bold = false) {
  if (value === 0) {
    return (
      <Typography.Text type="secondary" style={{ fontVariantNumeric: 'tabular-nums' }}>
        0
      </Typography.Text>
    )
  }
  return (
    <Typography.Text strong={bold} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {value.toLocaleString('zh-CN')}
    </Typography.Text>
  )
}

function renderSuccessRateCell(rate: number | null) {
  if (rate === null || !Number.isFinite(rate)) {
    return <Typography.Text type="secondary">—</Typography.Text>
  }
  const color = rate >= 0.95 ? 'success' : rate >= 0.8 ? 'warning' : 'error'
  return (
    <Tag color={color} style={{ marginInlineEnd: 0, fontVariantNumeric: 'tabular-nums' }}>
      {formatOptionalPercent(rate)}
    </Tag>
  )
}

export default function ModelBreakdownTable({
  periods,
  hourly,
  loading,
}: ModelBreakdownTableProps) {
  const [viewMode, setViewMode] = useState<BreakdownViewMode>('periods')

  const [detailView, setDetailView] = useState<DetailView>('overview')
  const dataSource = viewMode === 'periods' ? periods : hourly

  const columns = useMemo<ColumnsType<BreakdownRow>>(() => {
    const typeColumns: ColumnsType<BreakdownRow> = MODEL_JOB_TYPE_ORDER.map((jobType) => {
      const meta = MODEL_JOB_TYPE_META[jobType]
      return {
        title: (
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
        ),
        key: jobType,
        width: 120,
        align: 'right',
        render: (_, record) => (
          <Space direction="vertical" size={0}>
            {renderCountCell(record.byType[jobType], true)}
            {renderCountCell(record.tokens.byType[jobType])}
          </Space>
        ),
      }
    })

    const timeColumn: ColumnsType<BreakdownRow>[number] = {
      title: detailView === 'overview' ? '时间段' : '时间段（调用数 / Token）',
      dataIndex: 'label',
      key: 'timeBucket',
      width: 170,
      fixed: 'left',
      render: (_, record) =>
        viewMode === 'periods' ? (
          <Space direction="vertical" size={0}>
            <Typography.Text strong>{record.label}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {record.rangeLabel}
            </Typography.Text>
          </Space>
        ) : (
          <Typography.Text strong style={{ fontVariantNumeric: 'tabular-nums' }}>
            {record.rangeLabel || record.label}
          </Typography.Text>
        ),
    }
    if (detailView === 'byType') return [timeColumn, ...typeColumns]

    return [
      timeColumn,
      {
        title: '调用数（占比）',
        key: 'total',
        align: 'right',
        render: (_, row) => (
          <Space size={4}>
            {renderCountCell(row.total, true)}
            <Typography.Text type="secondary">({formatPercent(row.ratio)})</Typography.Text>
          </Space>
        ),
      },
      {
        title: '成功率',
        dataIndex: 'successRate',
        align: 'right',
        render: renderSuccessRateCell,
      },
      {
        title: '总 Token',
        key: 'tokens',
        align: 'right',
        render: (_, row) => renderCountCell(row.tokens.total, true),
      },
      {
        title: '预估费用',
        dataIndex: ['tokens', 'estimatedCostCny'],
        align: 'right',
        render: formatOptionalCny,
      },
      {
        title: '缓存命中',
        key: 'cacheHitTokens',
        align: 'right',
        render: (_, row) => renderCountCell(row.tokens.cacheHitTokens),
      },
      {
        title: '缓存未命中',
        key: 'cacheMissTokens',
        align: 'right',
        render: (_, row) => renderCountCell(row.tokens.cacheMissTokens),
      },
      {
        title: '缓存命中率',
        key: 'cacheHitRate',
        align: 'right',
        render: (_, row) => formatOptionalPercent(row.tokens.cacheHitRate),
      },
    ]
  }, [viewMode, detailView])

  return (
    <Card title="时段明细" style={{ borderColor: 'var(--bita-border)' }}>
      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented<DetailView>
          value={detailView}
          onChange={setDetailView}
          options={[
            { label: '概览视图', value: 'overview' },
            { label: '按模型类型拆解', value: 'byType' },
          ]}
        />
        <Segmented<BreakdownViewMode>
          value={viewMode}
          onChange={setViewMode}
          options={[
            { label: '按饮食时段（6 档）', value: 'periods' },
            { label: '按小时（24 行）', value: 'hourly' },
          ]}
        />
      </Space>
      <Table<BreakdownRow>
        rowKey={(row) => 'hour' in row ? `hour-${row.hour}` : `period-${row.key}`}
        columns={columns}
        dataSource={dataSource}
        loading={loading}
        pagination={false}
        size="middle"
        scroll={{ x: detailView === 'overview' ? 1000 : 890 }}
      />
    </Card>
  )
}
