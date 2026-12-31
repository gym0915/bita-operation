/**
 * [INPUT]: 依赖 React 19、@ant-design/v5-patch-for-react-19、antd ConfigProvider/App、TanStack Query 与根组件 App。
 * [OUTPUT]: 挂载食不食运营后台 SPA 到 #root，统一注入中文语言包、Bita 主题 Token 与 QueryClient。
 * [POS]: 前端应用唯一入口，收口全局上下文与样式加载。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import '@ant-design/v5-patch-for-react-19'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntdApp, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import '@/styles/global.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
})

const bitaTheme = {
  token: {
    colorPrimary: '#2f6f4e',
    colorInfo: '#2f6f4e',
    colorSuccess: '#2f855a',
    colorWarning: '#d97706',
    colorError: '#dc2626',
    colorBgLayout: '#f6f7f5',
    borderRadius: 10,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
  },
  components: {
    Layout: {
      siderBg: '#ffffff',
      headerBg: '#ffffff',
      bodyBg: '#f6f7f5',
    },
    Menu: {
      itemSelectedBg: '#edf5f0',
      itemSelectedColor: '#2f6f4e',
      itemBorderRadius: 8,
    },
    Card: {
      borderRadiusLG: 12,
    },
  },
}

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('找不到挂载节点 #root')
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ConfigProvider locale={zhCN} theme={bitaTheme}>
        <AntdApp>
          <App />
        </AntdApp>
      </ConfigProvider>
    </QueryClientProvider>
  </StrictMode>,
)
