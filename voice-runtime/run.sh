#!/bin/bash
# Starts the Vayu voice runtime (Pipecat) on the configured port.
set -a
[ -f "$(dirname "$0")/.env" ] && source "$(dirname "$0")/.env"
set +a
cd "$(dirname "$0")"
exec .venv/bin/uvicorn app.server:app --host "${HOST:-0.0.0.0}" --port "${PORT:-8765}"
