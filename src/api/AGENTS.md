module: src/api/
level: L2
parent: ../AGENTS.md
members:
  client.ts: 全站统一 HTTP 封装（Cookie 会话、ApiError、401 订阅通知与无 Cookie 对象存储直传）
  auth.ts: 管理员登录、退出登录与 /auth/me 会话查询接口
  analytics.ts: 模型调用实时统计查询接口（range/status/jobTypes）及 TanStack Query Keys
  marketing.ts: 对象核对、手动发券、营销活动 CRUD、活动持券明细查询与月度重置规则/排期接口及 TanStack Query Keys
  plating.ts: 素盘 CRUD（/plain-plates）、器物列表与创建更新（/plating-assets）、槽位预签名申请与对象存储直传接口
  users.ts: 用户实时统计与分页列表查询接口及 TanStack Query Keys
[PROTOCOL]: Update this header on change, then check AGENTS.md
