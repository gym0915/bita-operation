/**
 * [INPUT]: 依赖 @tanstack/react-query、react-router-dom、antd 与 @/api/auth、@/api/client。
 * [OUTPUT]: 导出 AuthGuard 路由守卫组件。
 * [POS]: 启动时调用 GET /api/admin/v1/auth/me 校验会话，监听全局 401 并自动跳转 /login。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { App as AntdApp, Button, Result, Spin } from 'antd'
import { useEffect, useRef } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { adminAuthQueryKey, fetchCurrentAdmin } from '@/api/auth'
import { ApiError, extractErrorMessage, subscribeUnauthorized } from '@/api/client'

export default function AuthGuard() {
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()
  const redirectingRef = useRef(false)

  const authQuery = useQuery({
    queryKey: adminAuthQueryKey,
    queryFn: ({ signal }) => fetchCurrentAdmin(signal),
    retry: false,
    staleTime: 60_000,
  })

  useEffect(() => {
    return subscribeUnauthorized(() => {
      if (redirectingRef.current) return
      redirectingRef.current = true
      queryClient.removeQueries({ queryKey: adminAuthQueryKey })
      message.warning('登录状态已失效，请重新登录')
      navigate('/login', {
        replace: true,
        state: { from: location.pathname + location.search },
      })
    })
  }, [location.pathname, location.search, message, navigate, queryClient])

  if (authQuery.isPending) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bita-bg)',
        }}
      >
        <Spin size="large" tip="正在校验管理员会话...">
          <div style={{ padding: 48 }} />
        </Spin>
      </div>
    )
  }

  if (authQuery.isError) {
    const isUnauthorized =
      authQuery.error instanceof ApiError && authQuery.error.status === 401

    if (isUnauthorized) {
      return (
        <Navigate
          to="/login"
          replace
          state={{ from: location.pathname + location.search }}
        />
      )
    }

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Result
          status="warning"
          title="无法连接运营后台服务"
          subTitle={extractErrorMessage(authQuery.error, '请确认后端服务已启动')}
          extra={
            <Button type="primary" onClick={() => authQuery.refetch()}>
              重新检测
            </Button>
          }
        />
      </div>
    )
  }

  return <Outlet context={authQuery.data} />
}
