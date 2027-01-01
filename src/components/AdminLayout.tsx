/**
 * [INPUT]: 依赖 antd Layout/Menu、react-router-dom、@tanstack/react-query 与 @/api/auth。
 * [OUTPUT]: 导出受保护页面的统一框架组件 AdminLayout。
 * [POS]: 渲染左侧导航栏（用户管理 / 数据统计→模型统计 / 素材管理→器物素材 / 营销管理→活动运营、权益管理）、顶栏管理员信息与退出登录动作。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  AppstoreOutlined,
  BarChartOutlined,
  GiftOutlined,
  LogoutOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { App as AntdApp, Avatar, Button, Layout, Menu, Space, Typography } from 'antd'
import type { MenuProps } from 'antd'
import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { adminAuthQueryKey, logoutAdmin } from '@/api/auth'
import { extractErrorMessage } from '@/api/client'
import type { AdminProfileDto } from '@/types/admin'

const { Sider, Header, Content } = Layout

const ANALYTICS_GROUP_KEY = '/analytics'
const PLATING_GROUP_KEY = '/plating'
const MARKETING_GROUP_KEY = '/marketing'

const NAV_ITEMS: MenuProps['items'] = [
  {
    key: '/users',
    icon: <TeamOutlined />,
    label: '用户管理',
  },
  {
    key: ANALYTICS_GROUP_KEY,
    icon: <BarChartOutlined />,
    label: '数据统计',
    children: [
      {
        key: '/analytics/models',
        label: '模型统计',
      },
    ],
  },
  {
    key: PLATING_GROUP_KEY,
    icon: <AppstoreOutlined />,
    label: '素材管理',
    children: [
      {
        key: '/plating/assets',
        label: '器物素材',
      },
    ],
  },
  {
    key: MARKETING_GROUP_KEY,
    icon: <GiftOutlined />,
    label: '营销管理',
    children: [
      {
        key: '/marketing/campaigns',
        label: '活动运营',
      },
      {
        key: '/marketing/entitlements',
        label: '权益管理',
      },
    ],
  },
]

const PAGE_TITLES: Record<string, string> = {
  '/users': '用户留存与列表',
  '/analytics/models': '模型调用统计',
  '/plating/assets': '器物素材',
  '/marketing/campaigns': '活动运营',
  '/marketing/entitlements': '权益管理',
}

function resolveActiveMenuKey(pathname: string): string {
  if (pathname.startsWith('/analytics')) return '/analytics/models'
  if (pathname.startsWith('/plating')) return '/plating/assets'
  if (pathname.startsWith('/marketing/entitlements')) return '/marketing/entitlements'
  if (pathname.startsWith('/marketing')) return '/marketing/campaigns'
  return '/users'
}

export default function AdminLayout() {
  const admin = useOutletContext<AdminProfileDto>()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const logoutMutation = useMutation({
    mutationFn: logoutAdmin,
    onSuccess: () => {
      queryClient.clear()
      message.success('已退出登录')
      navigate('/login', { replace: true })
    },
    onError: (error) => {
      // 即便服务端已失效，仍清理本地态回到登录页
      queryClient.removeQueries({ queryKey: adminAuthQueryKey })
      message.warning(extractErrorMessage(error, '会话已退出'))
      navigate('/login', { replace: true })
    },
  })

  const activeKey = resolveActiveMenuKey(location.pathname)
  const pageTitle = PAGE_TITLES[activeKey] ?? '运营后台'
  const [openKeys, setOpenKeys] = useState<string[]>([
    ANALYTICS_GROUP_KEY,
    PLATING_GROUP_KEY,
    MARKETING_GROUP_KEY,
  ])

  // 刷新或直达分组子路由时确保对应分组菜单保持展开态
  useEffect(() => {
    const targetGroup = location.pathname.startsWith(ANALYTICS_GROUP_KEY)
      ? ANALYTICS_GROUP_KEY
      : location.pathname.startsWith(PLATING_GROUP_KEY)
        ? PLATING_GROUP_KEY
        : location.pathname.startsWith(MARKETING_GROUP_KEY)
          ? MARKETING_GROUP_KEY
          : null
    if (targetGroup) {
      setOpenKeys((prev) => (prev.includes(targetGroup) ? prev : [...prev, targetGroup]))
    }
  }, [location.pathname])

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        width={220}
        breakpoint="lg"
        collapsedWidth={64}
        style={{
          borderRight: '1px solid var(--bita-border)',
          position: 'sticky',
          top: 0,
          height: '100vh',
          left: 0,
        }}
      >
        <div
          style={{
            height: 60,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '0 20px',
            borderBottom: '1px solid var(--bita-border)',
          }}
        >
          <img
            src="/favicon.svg"
            alt="食不食"
            style={{ width: 28, height: 28, flexShrink: 0 }}
          />
          <Typography.Text
            strong
            ellipsis
            style={{ fontSize: 15, color: 'var(--bita-text)', letterSpacing: 0.2 }}
          >
            食不食运营后台
          </Typography.Text>
        </div>

        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          openKeys={openKeys}
          onOpenChange={(keys) => setOpenKeys(keys)}
          items={NAV_ITEMS}
          onClick={({ key }) => navigate(key)}
          style={{ borderInlineEnd: 'none', padding: '12px 8px' }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            height: 60,
            lineHeight: '60px',
            padding: '0 24px',
            borderBottom: '1px solid var(--bita-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          <Typography.Title level={5} style={{ margin: 0, fontWeight: 600 }}>
            {pageTitle}
          </Typography.Title>

          <Space size={16}>
            <Space size={8}>
              <Avatar
                size="small"
                icon={<UserOutlined />}
                style={{ backgroundColor: 'var(--bita-primary)' }}
              />
              <Typography.Text strong style={{ fontSize: 13 }}>
                {admin.displayName || admin.username}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                @{admin.username}
              </Typography.Text>
            </Space>

            <Button
              size="small"
              icon={<LogoutOutlined />}
              loading={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              退出登录
            </Button>
          </Space>
        </Header>

        <Content style={{ padding: 24, maxWidth: 1440, width: '100%', margin: '0 auto' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
