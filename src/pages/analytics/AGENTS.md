module: src/pages/analytics/
level: L2
parent: ../AGENTS.md
members:
  ModelAnalyticsPage.tsx: 统一日期、状态和模型类型筛选，刷新并合并调用与 Token 时段数据
  ModelStatsCards.tsx: 四卡展示区间调用与成功率、Token 明细、缓存命中率、峰值时段与热门类型
  ModelHourlyChart.tsx: 24 小时堆叠柱状图，切换调用、Token 与缓存分布，悬浮显示各项指标
  ModelBreakdownTable.tsx: 按饮食时段或小时展示调用、Token 和缓存概览，按模型类型拆解调用数与 Token
[PROTOCOL]: Update this header on change, then check AGENTS.md
