/**
 * [INPUT]: 依赖 @/api/client 与 @/types/admin。
 * [OUTPUT]: 导出管理员登录、退出登录与当前会话查询接口函数。
 * [POS]: /api/admin/v1/auth/* 认证接口封装层。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { apiRequest } from '@/api/client'
import type { AdminAuthResponseDto, AdminProfileDto } from '@/types/admin'

export const adminAuthQueryKey = ['admin', 'auth', 'me'] as const

export async function fetchCurrentAdmin(signal?: AbortSignal): Promise<AdminProfileDto> {
  const data = await apiRequest<AdminAuthResponseDto>('/api/admin/v1/auth/me', {
    signal,
    suppressUnauthorizedEvent: true,
  })
  return data.admin
}

export async function loginAdmin(input: {
  username: string
  password: string
}): Promise<AdminProfileDto> {
  const data = await apiRequest<AdminAuthResponseDto>('/api/admin/v1/auth/login', {
    method: 'POST',
    body: input,
    suppressUnauthorizedEvent: true,
  })
  return data.admin
}

export async function logoutAdmin(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/admin/v1/auth/logout', {
    method: 'POST',
    suppressUnauthorizedEvent: true,
  })
}
