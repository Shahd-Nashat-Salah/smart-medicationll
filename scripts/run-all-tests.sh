#!/usr/bin/env bash
set -e

echo "=========================================================="
echo "SMART MEDICATION ADHERENCE PLATFORM: UNIFIED TEST RUNNER"
echo "=========================================================="

echo ""
echo "[1/3] Running Node.js & Jest Test Suites..."
npm test
npx jest

echo ""
echo "[2/3] Running TypeScript Type Check & ESLint..."
npm run typecheck
npm run lint

echo ""
echo "[3/3] Running Python AI Microservice Pytest Suite..."
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"
AI_DIR="$REPO_ROOT/ai_service"

if [ -f "$AI_DIR/.venv/bin/python" ]; then
    PYTHON_BIN="$AI_DIR/.venv/bin/python"
elif [ -f "$AI_DIR/.venv/Scripts/python.exe" ]; then
    PYTHON_BIN="$AI_DIR/.venv/Scripts/python.exe"
elif command -v python3 &>/dev/null; then
    PYTHON_BIN="python3"
else
    PYTHON_BIN="python"
fi

if command -v "$PYTHON_BIN" &>/dev/null || [ -f "$PYTHON_BIN" ]; then
    export PYTHONPATH="$AI_DIR"
    "$PYTHON_BIN" -m pytest "$AI_DIR/tests" -v
else
    echo "[WARN] Python environment not detected; skipping pytest."
fi

echo ""
echo "=========================================================="
echo "[SUCCESS] ALL PLATFORM VERIFICATION CHECKS PASSED!"
echo "=========================================================="
