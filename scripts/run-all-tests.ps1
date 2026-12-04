# PowerShell script to execute both Node.js and Python test suites
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "SMART MEDICATION ADHERENCE PLATFORM: UNIFIED TEST RUNNER" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Next.js / TypeScript Verification
Write-Host ""
Write-Host "[1/3] Running Next.js / TypeScript Test Suites..." -ForegroundColor Yellow
npm test
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Node.js test suite failed!" -ForegroundColor Red
    exit 1
}
npx jest
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Jest unit test suite failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[2/3] Running TypeScript Type Check & ESLint..." -ForegroundColor Yellow
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] TypeScript type checking failed!" -ForegroundColor Red
    exit 1
}
npm run lint
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] ESLint failed!" -ForegroundColor Red
    exit 1
}

# 3. Python AI Microservice Pytest Suite
Write-Host ""
Write-Host "[3/3] Running Python AI Microservice Pytest Suite..." -ForegroundColor Yellow
$repoRoot = Split-Path -Parent $PSScriptRoot
$aiServiceDir = Join-Path $repoRoot "ai_service"
$aiVenvPython = Join-Path $aiServiceDir ".venv\Scripts\python.exe"
if (Test-Path $aiVenvPython) {
    $env:PYTHONPATH = $aiServiceDir
    & $aiVenvPython -m pytest (Join-Path $aiServiceDir "tests") -v
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] Python pytest suite failed!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[WARN] Python venv not found at $aiVenvPython; skipping Python pytest suite." -ForegroundColor DarkYellow
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "[SUCCESS] ALL PLATFORM VERIFICATION CHECKS PASSED!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
