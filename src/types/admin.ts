/**
 * [INPUT]: 无外部运行期依赖，对齐后端 src/schemas/admin.ts 的静态 DTO 契约。
 * [OUTPUT]: 导出管理员资料、用户筛选枚举、用户留存统计与分页列表类型。
 * [POS]: 运营后台认证与用户分析域共享类型定义。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */

export const ADMIN_USER_PROVIDER_FILTERS = ['all', 'apple', 'dev_password'] as const
export type AdminUserProviderFilter = (typeof ADMIN_USER_PROVIDER_FILTERS)[number]

export type AdminProfileDto = {
  id: string
  username: string
  displayName: string
  lastLoginAt: string | null
}

export type AdminAuthResponseDto = {
  admin: AdminProfileDto
}

export type AdminUserDailyStatsDto = {
  date: string
  newUsers: number
  returningUsers: number
  dau: number
  d1RetainedFromPrevDay: number
}

export type AdminUserStatsResponseDto = {
  timezone: 'Asia/Shanghai'
  summary: {
    totalUsers: number
    todayNewUsers: number
    todayReturningUsers: number
    todayDau: number
    yesterdayNewUsers: number
    yesterdayD1RetainedUsers: number
    yesterdayD1RetentionRate: number
  }
  daily: AdminUserDailyStatsDto[]
}

export type AdminUserListItemDto = {
  id: string
  displayName: string
  status: string
  provider: string | null
  account: string | null
  email: string | null
  createdAt: string
  registeredDate: string
  lastActiveDate: string | null
  lastSeenAt: string | null
  activeDaysAfterRegister: number
  returnedAfterRegister: boolean
}

export type AdminUsersListResponseDto = {
  page: number
  pageSize: number
  total: number
  items: AdminUserListItemDto[]
}
