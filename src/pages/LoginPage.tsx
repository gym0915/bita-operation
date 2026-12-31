/**
 * [INPUT]: 依赖 antd Form/Card、@tanstack/react-query、react-router-dom 与 @/api/auth。
 * [OUTPUT]: 导出运营后台居中登录页 LoginPage。
 * [POS]: 公开路由 /login，登录成功后写入管理员缓存并跳转 /users。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App as AntdApp, Button, Card, Form, Input, Typography } from 'antd'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { adminAuthQueryKey, fetchCurrentAdmin, loginAdmin } from '@/api/auth'
import { extractErrorMessage } from '@/api/client'

type LoginFormValues = {
  username: string
  password: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const redirectTo =
    (location.state as { from?: string } | null)?.from &&
    !(location.state as { from?: string }).from?.startsWith('/login')
      ? ((location.state as { from: string }).from ?? '/users')
      : '/users'

  // 若 Cookie 会话已有效，直接跳过登录页进入后台
  const sessionQuery = useQuery({
    queryKey: adminAuthQueryKey,
    queryFn: ({ signal }) => fetchCurrentAdmin(signal),
    retry: false,
    staleTime: 30_000,
  })

  useEffect(() => {
    if (sessionQuery.isSuccess) {
      navigate(redirectTo, { replace: true })
    }
  }, [navigate, redirectTo, sessionQuery.isSuccess])

  const loginMutation = useMutation({
    mutationFn: loginAdmin,
    onSuccess: (admin) => {
      queryClient.setQueryData(adminAuthQueryKey, admin)
      message.success(`欢迎回来，${admin.displayName || admin.username}`)
      navigate(redirectTo, { replace: true })
    },
  })

  const handleFinish = (values: LoginFormValues) => {
    loginMutation.mutate({
      username: values.username.trim(),
      password: values.password,
    })
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background:
          'radial-gradient(circle at 20% 20%, rgba(47, 111, 78, 0.08), transparent 45%), var(--bita-bg)',
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 12px 36px rgba(28, 36, 31, 0.06)',
          border: '1px solid var(--bita-border)',
        }}
        styles={{ body: { padding: '36px 32px 32px' } }}
      >
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <img
            src="/favicon.svg"
            alt="食不食"
            style={{ width: 48, height: 48, marginBottom: 12 }}
          />
          <Typography.Title level={3} style={{ margin: '0 0 6px', fontWeight: 600 }}>
            食不食运营后台
          </Typography.Title>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Bita 摆盘素材与用户运营管理
          </Typography.Text>
        </div>

        {loginMutation.isError && (
          <Alert
            type="error"
            showIcon
            message={extractErrorMessage(loginMutation.error, '账号或密码错误')}
            style={{ marginBottom: 20 }}
          />
        )}

        <Form<LoginFormValues>
          layout="vertical"
          size="large"
          onFinish={handleFinish}
          requiredMark={false}
          autoComplete="on"
        >
          <Form.Item
            label="管理员账号"
            name="username"
            rules={[{ required: true, message: '请输入管理员账号' }]}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#8c9991' }} />}
              placeholder="请输入用户名"
              autoComplete="username"
              autoFocus
            />
          </Form.Item>

          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#8c9991' }} />}
              placeholder="请输入密码"
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loginMutation.isPending}
            >
              登录后台
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </main>
  )
}
