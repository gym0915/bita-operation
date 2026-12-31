#!/usr/bin/env bash
# [INPUT]: 使用 pnpm、rsync、SSH 别名 bita 和 curl。
# [OUTPUT]: 同步预发后台静态文件并检查 HTTPS 首页。
# [POS]: 运营后台预发部署入口。
# [PROTOCOL]: Update this header on change, then check AGENTS.md
set -euo pipefail
cd "$(dirname "$0")/.."
pnpm typecheck
pnpm build
[[ -s dist/index.html ]] || { echo '缺少 dist/index.html，停止同步' >&2; exit 1; }
rsync -avz --delete dist/ bita:/opt/bita-staging/admin-dist/
status=$(curl -fsSI https://staging-admin.bita.net.cn --max-time 20 -o /dev/null -w '%{http_code}')
[[ "$status" == 200 ]] || { echo "后台首页返回 HTTP $status" >&2; exit 1; }
echo '预发后台首页返回 HTTP 200'
