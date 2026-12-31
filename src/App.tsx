/**
 * [INPUT]: 依赖 react lazy/Suspense、react-router-dom、antd Spin、@/components/AuthGuard、@/components/AdminLayout 与业务页面组件。
 * [OUTPUT]: 导出 SPA 路由表根组件 App（/login、/users、/analytics/models、/plating/plain-plates、/plating/vessels 及兼容重定向）。
 * [POS]: 全站客户端路由拓扑中枢，按页面懒加载受保护业务路由并统一嵌套于 AuthGuard 与 AdminLayout 下。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Spin } from 'antd'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import LoginPage from '@/pages/LoginPage'

const PlainPlatesPage = lazy(() => import('@/pages/plating/PlainPlatesPage'))
const PlatingPage = lazy(() => import('@/pages/plating/PlatingPage'))
const UsersPage = lazy(() => import('@/pages/users/UsersPage'))
const ModelAnalyticsPage = lazy(() => import('@/pages/analytics/ModelAnalyticsPage'))

function PageFallback() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '72px 0' }}>
      <Spin size="large" />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<AuthGuard />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="/users" replace />} />
            <Route
              path="/users"
              element={
                <Suspense fallback={<PageFallback />}>
                  <UsersPage />
                </Suspense>
              }
            />
            <Route
              path="/analytics"
              element={<Navigate to="/analytics/models" replace />}
            />
            <Route
              path="/analytics/models"
              element={
                <Suspense fallback={<PageFallback />}>
                  <ModelAnalyticsPage />
                </Suspense>
              }
            />
            <Route
              path="/plating"
              element={<Navigate to="/plating/vessels" replace />}
            />
            <Route
              path="/plating/plain-plates"
              element={
                <Suspense fallback={<PageFallback />}>
                  <PlainPlatesPage />
                </Suspense>
              }
            />
            <Route
              path="/plating/vessels"
              element={
                <Suspense fallback={<PageFallback />}>
                  <PlatingPage />
                </Suspense>
              }
            />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/users" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
