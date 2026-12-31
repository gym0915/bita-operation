/**
 * [INPUT]: 依赖 @/api/client、@/lib/constants 与 @/types/analytics。
 * [OUTPUT]: 导出模型调用统计查询函数 fetchModelInvocations 及 TanStack Query Keys。
 * [POS]: /api/admin/v1/analytics/* 业务接口封装层。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { apiRequest } from '@/api/client'
import { MODEL_JOB_TYPE_ORDER } from '@/lib/constants'
import type {
  ModelInvocationRange,
  ModelInvocationsResponseDto,
  ModelInvocationStatusFilter,
  ModelJobType,
} from '@/types/analytics'

export type ModelInvocationsQuery = {
  range: ModelInvocationRange
  status: ModelInvocationStatusFilter
  jobTypes: ModelJobType[]
}

function normalizeJobTypes(jobTypes: ModelJobType[]): ModelJobType[] {
  if (jobTypes.length === 0 || jobTypes.length >= MODEL_JOB_TYPE_ORDER.length) {
    return []
  }
  const selected = new Set(jobTypes)
  const ordered = MODEL_JOB_TYPE_ORDER.filter((type) => selected.has(type))
  return ordered.length === MODEL_JOB_TYPE_ORDER.length ? [] : ordered
}

export const adminAnalyticsQueryKeys = {
  all: ['admin', 'analytics'] as const,
  modelInvocations: (query: ModelInvocationsQuery) =>
    [
      'admin',
      'analytics',
      'model-invocations',
      {
        range: query.range,
        status: query.status,
        jobTypes: normalizeJobTypes(query.jobTypes),
      },
    ] as const,
}

export async function fetchModelInvocations(
  query: ModelInvocationsQuery,
  signal?: AbortSignal,
): Promise<ModelInvocationsResponseDto> {
  const params = new URLSearchParams({
    range: query.range,
    status: query.status,
  })
  const normalizedJobTypes = normalizeJobTypes(query.jobTypes)
  if (normalizedJobTypes.length > 0) {
    params.set('jobTypes', normalizedJobTypes.join(','))
  }
  return apiRequest<ModelInvocationsResponseDto>(
    `/api/admin/v1/analytics/model-invocations?${params.toString()}`,
    { signal },
  )
}
