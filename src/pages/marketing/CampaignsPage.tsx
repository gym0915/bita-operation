/**
 * [INPUT]: 依赖 react-router-dom Navigate/useSearchParams 与 ./CampaignsTab。
 * [OUTPUT]: 导出「活动运营」页面组件 CampaignsPage。
 * [POS]: 左侧「营销管理 → 活动运营」（/marketing/campaigns）路由入口，专注营销活动券运营，并将旧链接 ?tab=monthly-rules 重定向至 /marketing/entitlements。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Navigate, useSearchParams } from 'react-router-dom'
import CampaignsTab from '@/pages/marketing/CampaignsTab'

export default function CampaignsPage() {
  const [searchParams] = useSearchParams()

  if (searchParams.get('tab') === 'monthly-rules') {
    return <Navigate to="/marketing/entitlements" replace />
  }

  return <CampaignsTab />
}
