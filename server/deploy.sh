#!/usr/bin/env bash
# 缝时后端 Docker 一键部署（git pull 后执行）
#
# 用法：
#   cd /path/to/fengshi
#   chmod +x server/deploy.sh server/stop.sh
#   cp server/.env.example server/.env   # 填入 DeepSeek Key
#   ./server/deploy.sh
#
# 依赖：Docker + Docker Compose 插件（docker compose）
# 可选：SERVER_PORT（默认 8080，映射到宿主机）
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

PORT="${SERVER_PORT:-8080}"
COMPOSE=(docker compose)

log() { echo "[deploy] $*"; }

if [[ -f .env ]]; then
  log "loading .env"
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi
# .env 里的 SERVER_PORT 优先生效
PORT="${SERVER_PORT:-8080}"
export SERVER_PORT="$PORT"
export FENGSHI_DEEPSEEK_API_KEY="${FENGSHI_DEEPSEEK_API_KEY:-}"

if [[ -z "${FENGSHI_DEEPSEEK_API_KEY}" ]]; then
  log "WARN: FENGSHI_DEEPSEEK_API_KEY 未设置，将走规则兜底"
else
  log "DeepSeek API Key 已配置"
fi

if ! command -v docker >/dev/null; then
  log "ERROR: 未找到 docker，请先安装 Docker"
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  if command -v docker-compose >/dev/null 2>&1; then
    COMPOSE=(docker-compose)
    log "使用 docker-compose"
  else
    log "ERROR: 未找到 docker compose / docker-compose"
    exit 1
  fi
fi

# 确保有 .env，避免 compose 因缺失 env_file 失败
if [[ ! -f .env ]]; then
  log "creating empty .env from example"
  if [[ -f .env.example ]]; then
    cp .env.example .env
  else
    touch .env
  fi
fi

log "building image & starting container (port $PORT)..."
"${COMPOSE[@]}" down --remove-orphans >/dev/null 2>&1 || true
"${COMPOSE[@]}" up -d --build

log "waiting for health..."
ok=0
for _ in $(seq 1 60); do
  code="$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 1 \
    -X POST "http://127.0.0.1:${PORT}/api/v1/plan" \
    -H "Content-Type: application/json" \
    -d '{"tasks":[]}' 2>/dev/null || true)"
  if [[ "$code" == "400" || "$code" == "200" ]]; then
    ok=1
    break
  fi
  sleep 2
done

if [[ "$ok" -ne 1 ]]; then
  log "ERROR: 容器未就绪，最近日志："
  "${COMPOSE[@]}" logs --tail=80 || true
  exit 1
fi

log "deploy OK (Docker)"
log "API:   POST http://<服务器IP>:${PORT}/api/v1/plan"
log "logs:  cd server && ${COMPOSE[*]} logs -f"
log "stop:  ./stop.sh"
