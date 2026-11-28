#!/usr/bin/env bash
# 停止缝时后端
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

PID_FILE="target/fengshi-plan.pid"
PORT="${SERVER_PORT:-8080}"

if [[ -f "$PID_FILE" ]]; then
  PID="$(cat "$PID_FILE")"
  if kill -0 "$PID" 2>/dev/null; then
    echo "[stop] killing $PID"
    kill "$PID" || true
    sleep 1
  fi
  rm -f "$PID_FILE"
fi

if command -v lsof >/dev/null 2>&1; then
  PIDS="$(lsof -t -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
  if [[ -n "${PIDS}" ]]; then
    echo "[stop] freeing port $PORT ($PIDS)"
    # shellcheck disable=SC2086
    kill $PIDS 2>/dev/null || true
  fi
fi

echo "[stop] done"
