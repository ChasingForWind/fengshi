#!/usr/bin/env bash
# 缝时后端一键部署（在服务器上 git pull 后执行）
#
# 用法：
#   cd /path/to/fengshi
#   chmod +x server/deploy.sh
#   cp server/.env.example server/.env   # 填入 DeepSeek Key
#   ./server/deploy.sh
#
# 可选环境变量：
#   FENGSHI_DEEPSEEK_API_KEY  DeepSeek 密钥（也可用 server/.env）
#   SERVER_PORT               默认 8080
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

APP_NAME="fengshi-plan"
PID_FILE="target/${APP_NAME}.pid"
LOG_FILE="target/${APP_NAME}.log"
PORT="${SERVER_PORT:-8080}"

log() { echo "[deploy] $*"; }

if [[ -f .env ]]; then
  log "loading .env"
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

if [[ -z "${FENGSHI_DEEPSEEK_API_KEY:-}" ]]; then
  log "WARN: FENGSHI_DEEPSEEK_API_KEY 未设置，将走规则兜底"
else
  log "DeepSeek API Key 已配置"
fi

command -v java >/dev/null || { log "ERROR: 未找到 java，请安装 JDK 17+"; exit 1; }
command -v mvn >/dev/null || { log "ERROR: 未找到 mvn，请安装 Maven 3.8+"; exit 1; }

log "java: $(java -version 2>&1 | head -n1)"
log "building (skip tests)..."
mvn -q -DskipTests package

JAR="$(ls -1t target/${APP_NAME}-*.jar 2>/dev/null | grep -v '\.original$' | head -n1 || true)"
if [[ -z "$JAR" || ! -f "$JAR" ]]; then
  log "ERROR: 未找到可运行 jar（target/${APP_NAME}-*.jar）"
  exit 1
fi
log "jar: $JAR"

stop_old() {
  if [[ -f "$PID_FILE" ]]; then
    OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [[ -n "${OLD_PID}" ]] && kill -0 "$OLD_PID" 2>/dev/null; then
      log "stopping pid $OLD_PID"
      kill "$OLD_PID" 2>/dev/null || true
      for _ in $(seq 1 20); do
        kill -0 "$OLD_PID" 2>/dev/null || break
        sleep 0.5
      done
      if kill -0 "$OLD_PID" 2>/dev/null; then
        kill -9 "$OLD_PID" 2>/dev/null || true
      fi
    fi
    rm -f "$PID_FILE"
  fi

  if command -v lsof >/dev/null 2>&1; then
    PIDS="$(lsof -t -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
    if [[ -n "${PIDS}" ]]; then
      log "freeing port $PORT (pids: $PIDS)"
      # shellcheck disable=SC2086
      kill $PIDS 2>/dev/null || true
      sleep 1
    fi
  elif command -v fuser >/dev/null 2>&1; then
    fuser -k "${PORT}/tcp" 2>/dev/null || true
  fi
}

stop_old

mkdir -p target
log "starting on :$PORT ..."
nohup env \
  FENGSHI_DEEPSEEK_API_KEY="${FENGSHI_DEEPSEEK_API_KEY:-}" \
  java -jar "$JAR" \
  --server.port="$PORT" \
  >"$LOG_FILE" 2>&1 &

NEW_PID=$!
echo "$NEW_PID" >"$PID_FILE"
log "started pid=$NEW_PID  log=$LOG_FILE"

ok=0
for _ in $(seq 1 40); do
  if ! kill -0 "$NEW_PID" 2>/dev/null; then
    break
  fi
  if command -v curl >/dev/null 2>&1; then
    code="$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 1 \
      -X POST "http://127.0.0.1:${PORT}/api/v1/plan" \
      -H "Content-Type: application/json" \
      -d '{"tasks":[]}' || true)"
    if [[ "$code" == "400" || "$code" == "200" ]]; then
      ok=1
      break
    fi
  else
    # 无 curl 时进程存活即视为成功
    sleep 3
    if kill -0 "$NEW_PID" 2>/dev/null; then
      ok=1
      break
    fi
  fi
  sleep 1
done

if [[ "$ok" -ne 1 ]]; then
  log "ERROR: 启动失败，最近日志："
  tail -n 50 "$LOG_FILE" || true
  exit 1
fi

log "deploy OK"
log "API:  POST http://<服务器IP>:${PORT}/api/v1/plan"
log "stop: ./stop.sh   或  kill \$(cat $PID_FILE)"
