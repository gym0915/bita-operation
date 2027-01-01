module: src/
level: L2
parent: ../AGENTS.md
members:
  main.tsx: 应用挂载入口，注入 Ant Design React 19 补丁、中文主题 Token 与 QueryClientProvider
  App.tsx: 客户端路由总表，组织公开登录页与受保护业务页嵌套结构
  vite-env.d.ts: Vite 客户端模块（CSS/静态资源）TypeScript 环境声明
  api/AGENTS.md: HTTP 请求边界与后台各业务域接口封装索引
  components/AGENTS.md: 全局认证守卫与后台导航外壳组件索引
  lib/AGENTS.md: 全局常量、格式化工具与浏览器端图片预处理与下载索引
  pages/AGENTS.md: 登录页、用户管理页、数据统计页、摆盘管理页与营销管理页索引
  styles/AGENTS.md: 全局 CSS Token 与棋盘格透明底工具类索引
  types/AGENTS.md: 与后端严格对齐的 TypeScript DTO 契约索引
[PROTOCOL]: Update this header on change, then check AGENTS.md
