#!/usr/bin/env bash
# 停止缝时后端 Docker 容器
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

COMPOSE=(docker compose)
if ! docker compose version >/dev/null 2>&1; then
  if command -v docker-compose >/dev/null 2>&1; then
    COMPOSE=(docker-compose)
  else
    echo "[stop] ERROR: 未找到 docker compose"
    exit 1
  fi
fi

echo "[stop] docker compose down..."
"${COMPOSE[@]}" down
echo "[stop] done"
