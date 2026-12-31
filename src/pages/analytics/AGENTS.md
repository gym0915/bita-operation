module: src/pages/analytics/
level: L2
parent: ../AGENTS.md
members:
  ModelAnalyticsPage.tsx: 调用次数与 Token 消耗切换页，组织日期范围/状态/模型类型筛选、实时刷新与三段统计视图
  ModelStatsCards.tsx: 4 张实时概览卡，展示调用或 Token 总量、最繁忙时段、调用最多类型与整体成功率
  ModelHourlyChart.tsx: Recharts 24 小时堆叠柱状图，按 6 类模型堆叠并在 Tooltip 展示总数、分类型调用数或 Token 消耗与成功率
  ModelBreakdownTable.tsx: 时段明细表，支持按饮食时段（6 档）与按小时（24 行）切换查看占比、各类型调用数或 Token 消耗与成功率
protocol: Update this header on change, then check AGENTS.md
