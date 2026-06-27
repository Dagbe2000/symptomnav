#!/usr/bin/env bash
set -e

VENV_DIR="$(dirname "$0")/.venv"

if [ ! -d "$VENV_DIR" ]; then
  echo "Creating virtual environment…"
  python3 -m venv "$VENV_DIR"
fi

source "$VENV_DIR/bin/activate"
pip install -q -r "$(dirname "$0")/requirements.txt"

echo ""
echo "  SymptomNav API starting on http://localhost:8080"
echo "  Health check: http://localhost:8080/api/health"
echo ""

cd "$(dirname "$0")"
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
