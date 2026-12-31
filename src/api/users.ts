/**
 * [INPUT]: 依赖 @/api/client 与 @/types/admin。
 * [OUTPUT]: 导出用户实时统计查询与用户分页列表查询函数及 TanStack Query Keys。
 * [POS]: /api/admin/v1/users/* 业务接口封装层。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { apiRequest } from '@/api/client'
import type {
  AdminUserProviderFilter,
  AdminUsersListResponseDto,
  AdminUserStatsResponseDto,
} from '@/types/admin'

export type UserStatsQuery = {
  days: number
  provider: AdminUserProviderFilter
}

export type UsersListQuery = {
  page: number
  pageSize: number
  q: string
  provider: AdminUserProviderFilter
}

export const adminUsersQueryKeys = {
  all: ['admin', 'users'] as const,
  stats: (query: UserStatsQuery) => ['admin', 'users', 'stats', query] as const,
  list: (query: UsersListQuery) => ['admin', 'users', 'list', query] as const,
}

export async function fetchAdminUserStats(
  query: UserStatsQuery,
  signal?: AbortSignal,
): Promise<AdminUserStatsResponseDto> {
  const params = new URLSearchParams({
    days: String(query.days),
    provider: query.provider,
  })
  return apiRequest<AdminUserStatsResponseDto>(`/api/admin/v1/users/stats?${params.toString()}`, {
    signal,
  })
}

export async function fetchAdminUsersList(
  query: UsersListQuery,
  signal?: AbortSignal,
): Promise<AdminUsersListResponseDto> {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    q: query.q,
    provider: query.provider,
  })
  return apiRequest<AdminUsersListResponseDto>(`/api/admin/v1/users?${params.toString()}`, {
    signal,
  })
}
