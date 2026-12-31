/**
 * [INPUT]: 无外部运行期依赖。
 * [OUTPUT]: 导出模型调用与 Token 统计查询参数枚举与后端 /api/admin/v1/analytics/model-invocations 响应 DTO 类型。
 * [POS]: 模型调用统计域的前端类型契约单一真相源，与后端实时聚合响应结构严格对齐。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */

export type ModelInvocationRange = 'today' | 'yesterday' | '7d' | '30d'

export type ModelInvocationStatusFilter = 'all' | 'succeeded' | 'failed'

export type ModelJobType =
  | 'recipe_generate'
  | 'recipe_nutrition'
  | 'meal_image_analysis'
  | 'meal_edit'
  | 'recipe_triage'
  | 'plating_recognition'

export type ModelJobTypeCounts = Record<ModelJobType, number>

export type ModelInvocationSummaryDto = {
  totalCalls: number
  succeededCalls: number
  failedCalls: number
  successRate: number | null
  peakHour: number | null
  peakHourLabel: string | null
  peakHourCalls: number
  topJobType: ModelJobType | null
  topJobTypeCalls: number
}

export type ModelInvocationHourlyDto = {
  hour: number
  label: string
  rangeLabel: string
  total: number
  ratio: number
  succeeded: number
  failed: number
  successRate: number | null
  byType: ModelJobTypeCounts
}

export type ModelInvocationPeriodDto = {
  key: string
  label: string
  rangeLabel: string
  total: number
  ratio: number
  succeeded: number
  failed: number
  successRate: number | null
  byType: ModelJobTypeCounts
}

export type ModelInvocationsResponseDto = {
  timezone: 'Asia/Shanghai' | string
  range: ModelInvocationRange
  startAt: string
  endAt: string
  tokens: {
    summary: {
      totalTokens: number
      succeededTokens: number
      failedTokens: number
      peakHourLabel: string | null
      peakHour: number | null
      peakHourTokens: number
      topJobType: ModelJobType | null
      topJobTypeTokens: number
    }
    hourly: Omit<ModelInvocationHourlyDto, 'successRate'>[]
    periods: Omit<ModelInvocationPeriodDto, 'successRate'>[]
  }
  summary: ModelInvocationSummaryDto
  hourly: ModelInvocationHourlyDto[]
  periods: ModelInvocationPeriodDto[]
}
