/**
 * [INPUT]: 依赖 antd Card/Row/Col/Statistic/Typography、@/lib/format 与 @/types/admin。
 * [OUTPUT]: 导出用户实时核心指标 4 卡组件 UserStatsCards。
 * [POS]: 用户管理页顶部 KPI 摘要区，展示累计注册、今日新增、今日老用户回访与昨日次日留存。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  FireOutlined,
  RiseOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons'
import { Card, Col, Row, Statistic, Typography } from 'antd'
import { formatPercent } from '@/lib/format'
import type { AdminUserStatsResponseDto } from '@/types/admin'

type UserStatsCardsProps = {
  summary: AdminUserStatsResponseDto['summary'] | undefined
  loading: boolean
}

export default function UserStatsCards({ summary, loading }: UserStatsCardsProps) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title="累计注册用户"
            value={summary?.totalUsers ?? 0}
            prefix={<TeamOutlined style={{ color: 'var(--bita-primary)' }} />}
            suffix="人"
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            当前筛选口径下全部注册账号
          </Typography.Text>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title="今日新增注册"
            value={summary?.todayNewUsers ?? 0}
            prefix={<UserAddOutlined style={{ color: '#2f6f4e' }} />}
            suffix="人"
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            今日活跃用户（DAU）：{summary?.todayDau ?? 0} 人
          </Typography.Text>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title="今日老用户登录"
            value={summary?.todayReturningUsers ?? 0}
            prefix={<FireOutlined style={{ color: '#d97706' }} />}
            suffix="人"
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            注册次日及以后今日回访人数
          </Typography.Text>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card
          loading={loading && !summary}
          style={{ borderColor: 'var(--bita-border)', height: '100%' }}
        >
          <Statistic
            title="昨日新用户次日留存"
            value={summary?.yesterdayD1RetainedUsers ?? 0}
            prefix={<RiseOutlined style={{ color: '#2563eb' }} />}
            suffix={
              <span style={{ fontSize: 15, color: 'var(--bita-primary)', marginLeft: 4 }}>
                人（{formatPercent(summary?.yesterdayD1RetentionRate ?? 0)}）
              </span>
            }
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            昨日新增基数：{summary?.yesterdayNewUsers ?? 0} 人
          </Typography.Text>
        </Card>
      </Col>
    </Row>
  )
}
