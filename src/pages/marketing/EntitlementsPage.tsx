/**
 * [INPUT]: 依赖 ./MonthlyRulesTab。
 * [OUTPUT]: 导出「权益管理」独立页面组件 EntitlementsPage。
 * [POS]: 左侧「营销管理 → 权益管理」（/marketing/entitlements）路由入口，承接基础权益总览（免费用户月度额度、Pro 试用权益、Pro 订阅权益）与免费月度排期运营。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import MonthlyRulesTab from '@/pages/marketing/MonthlyRulesTab'

export default function EntitlementsPage() {
  return <MonthlyRulesTab />
}
