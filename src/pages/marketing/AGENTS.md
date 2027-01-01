module: src/pages/marketing/
level: L2
parent: ../AGENTS.md
members:
  CampaignsPage.tsx: 活动运营页入口（/marketing/campaigns），直接承载营销活动券运营并兼容重定向旧 ?tab=monthly-rules 链接
  EntitlementsPage.tsx: 权益管理页入口（/marketing/entitlements），独立承载基础权益总览与免费月度排期运营
  CampaignsTab.tsx: 营销活动券列表页，提供名称/编码搜索、状态筛选、手动发券、发布/暂停/恢复/结束流转及配置/明细抽屉编排
  CampaignFormDrawer.tsx: 新建与编辑营销活动抽屉，按状态机锁定已手动发券、发布/暂停活动的不可变规则字段并校验北京时间区间、发放身份、名单和预算参数
  CampaignUsageDrawer.tsx: 活动使用情况抽屉，展示 4 张实时概览卡（含注销匿名归档）及支持短 ID/昵称/状态筛选的分页持券明细表
  EntitlementUsageDrawer.tsx: 基础权益使用情况抽屉，复用活动明细交互展示免费月度额度/Pro 试用/Pro 订阅的 4 张概览卡与分页用户使用明细（免费月包支持按月切换）
  MonthlyRulesTab.tsx: 权益管理主视图，以 3 行主表展示基础权益列表（免费用户月度额度、Pro 试用权益、Pro 订阅权益），通过抽屉承接使用情况明细与免费月度额度变更记录
  ScheduleMonthlyRuleModal.tsx: 下月月度重置额度排期设置与修改弹窗，校验 0..100000 整数与 200 字备注并明示下月 1 日零点生效
[PROTOCOL]: Update this header on change, then check AGENTS.md
