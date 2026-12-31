/**
 * [INPUT]: 依赖 antd Card/Segmented/Table/Tag/Typography、@/lib/constants、@/lib/format 与 @/types/analytics。
 * [OUTPUT]: 导出调用与 Token 时段明细表组件 ModelBreakdownTable。
 * [POS]: 模型统计页下方明细区，支持在「按饮食时段（6 档）」与「按小时（24 行）」维度间切换查看各类型分布与成功率。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Card, Segmented, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import { MODEL_JOB_TYPE_META, MODEL_JOB_TYPE_ORDER } from '@/lib/constants'
import { formatOptionalPercent, formatPercent } from '@/lib/format'
import type {
  ModelInvocationHourlyDto,
  ModelInvocationPeriodDto,
  ModelJobTypeCounts,
} from '@/types/analytics'

type BreakdownViewMode = 'periods' | 'hourly'

type BreakdownRow = {
  rowKey: string
  label: string
  rangeLabel: string
  total: number
  ratio: number
  succeeded: number
  failed: number
  successRate: number | null
  byType: ModelJobTypeCounts
}

type ModelBreakdownTableProps = {
  periods: ModelInvocationPeriodDto[]
  hourly: ModelInvocationHourlyDto[]
  tokens: boolean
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
  tokens,
  loading,
}: ModelBreakdownTableProps) {
  const [viewMode, setViewMode] = useState<BreakdownViewMode>('periods')

  const dataSource = useMemo<BreakdownRow[]>(() => {
    if (viewMode === 'periods') {
      return periods.map((item) => ({
        rowKey: `period-${item.key}`,
        label: item.label,
        rangeLabel: item.rangeLabel,
        total: item.total,
        ratio: item.ratio,
        succeeded: item.succeeded,
        failed: item.failed,
        successRate: item.successRate,
        byType: item.byType,
      }))
    }
    return hourly.map((item) => ({
      rowKey: `hour-${item.hour}`,
      label: item.label,
      rangeLabel: item.rangeLabel,
      total: item.total,
      ratio: item.ratio,
      succeeded: item.succeeded,
      failed: item.failed,
      successRate: item.successRate,
      byType: item.byType,
    }))
  }, [hourly, periods, viewMode])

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
        render: (_, record) => renderCountCell(record.byType[jobType] ?? 0),
      }
    })

    return [
      {
        title: '时间段',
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
      },
      {
        title: tokens ? '总 Token' : '总调用数',
        dataIndex: 'total',
        key: 'total',
        width: 100,
        align: 'right',
        render: (value: number) => renderCountCell(value, true),
      },
      {
        title: '占比',
        dataIndex: 'ratio',
        key: 'ratio',
        width: 90,
        align: 'right',
        render: (value: number) => (
          <Typography.Text
            type={value > 0 ? undefined : 'secondary'}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {formatPercent(value)}
          </Typography.Text>
        ),
      },
      ...typeColumns,
      {
        title: '调用成功率',
        dataIndex: 'successRate',
        key: 'successRate',
        width: 100,
        align: 'right',
        render: (value: number | null) => renderSuccessRateCell(value),
      },
    ]
  }, [viewMode, tokens])

  return (
    <Card
      title={tokens ? '时段 Token 消耗明细' : '时段调用明细'}
      style={{ borderColor: 'var(--bita-border)' }}
      extra={
        <Segmented<BreakdownViewMode>
          value={viewMode}
          onChange={setViewMode}
          options={[
            { label: '按饮食时段（6 档）', value: 'periods' },
            { label: '按小时（24 行）', value: 'hourly' },
          ]}
        />
      }
    >
      <Table<BreakdownRow>
        rowKey="rowKey"
        columns={columns}
        dataSource={dataSource}
        loading={loading}
        pagination={false}
        size="middle"
        scroll={{ x: 1180 }}
      />
    </Card>
  )
}
