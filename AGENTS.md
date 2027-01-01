project: bita-admin - 食不食（Bita）运营后台管理系统纯静态 SPA
stack: Vite 6 + React 19 + TypeScript 5 + Ant Design 5 + TanStack Query 5 + React Router 7 + Recharts 2 + pnpm
directory:
  scripts/: 预发静态站点部署与首页检查
  public/: 静态站点图标资源
  src/: 前端核心源码（6 个子目录：api/、components/、lib/、pages/、styles/、types/，含 pages/users/、pages/analytics/、pages/plating/ 与 pages/marketing/）
config:
  .github/workflows/ci.yml: PR 与主分支的类型检查和构建
  package.json: 依赖清单与 dev/build/typecheck/preview 脚本入口
  pnpm-workspace.yaml: pnpm 12 原生构建白名单（esbuild）
  tsconfig.json: TypeScript 严格模式与 @/* 路径别名配置
  vite.config.ts: Vite 构建分包与 /api -> http://127.0.0.1:8000 本地代理配置
  index.html: SPA 挂载入口与页面标题配置
