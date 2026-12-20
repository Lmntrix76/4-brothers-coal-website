# =============================================================================
#  4 Brothers Coal - deploy to Cloudflare Pages
#  Windows PowerShell
#
#  How to run:
#    1. Right-click the website folder -> "Open in Terminal"
#    2. Type:   .\deploy.ps1            (updates the live site)
#       or:     .\deploy.ps1 preview    (preview URL only, live site untouched)
#
#  If Windows blocks the script, run this once first:
#    Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
# =============================================================================

param(
    [ValidateSet("production", "preview")]
    [string]$Mode = "production"
)

$ErrorActionPreference = "Stop"

$ProjectName      = "4-brothers-coal"
$ProductionBranch = "main"

function Say  ($m) { Write-Host $m -ForegroundColor White }
function Ok   ($m) { Write-Host "  [ok] $m"   -ForegroundColor Green }
function Warn ($m) { Write-Host "  [!]  $m"   -ForegroundColor Yellow }
function Die  ($m) { Write-Host "  [x]  $m"   -ForegroundColor Red; exit 1 }

Set-Location -Path $PSScriptRoot

Say ""
Say "4 BROTHERS COAL - Cloudflare Pages deploy"
Say "========================================="

# ---- 1. check node ----------------------------------------------------------
Say ""
Say "1. Checking requirements"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Die "Node.js is not installed. Download the LTS version from https://nodejs.org and restart your terminal."
}
if (-not (Get-Command npx -ErrorAction SilentlyContinue)) {
    Die "npx not found. Reinstall Node.js from https://nodejs.org."
}
Ok "Node.js $(node -v)"

# ---- 2. sanity-check the folder ---------------------------------------------
Say ""
Say "2. Checking the site folder"
if (-not (Test-Path "index.html")) {
    Die "index.html not found. Run this script from inside the website folder."
}
Ok "index.html found"

foreach ($f in @("assets\css\style.css", "assets\js\main.js")) {
    if (-not (Test-Path $f)) { Die "Missing $f - the folder looks incomplete." }
}
Ok "assets\css\style.css and assets\js\main.js found"

$imgCount = (Get-ChildItem "assets\images" -File -ErrorAction SilentlyContinue).Count
$vidCount = (Get-ChildItem "assets\video"  -File -ErrorAction SilentlyContinue).Count
Ok "$imgCount images, $vidCount videos"

$totalMb = [math]::Round(((Get-ChildItem . -Recurse -File | Measure-Object Length -Sum).Sum / 1MB), 1)
Ok "Total upload size: $totalMb MB"

# Cloudflare Pages rejects any single file over 25 MB
$tooBig = Get-ChildItem . -Recurse -File | Where-Object { $_.Length -gt 25MB }
if ($tooBig) {
    Warn "These files are over Cloudflare's 25 MB per-file limit and will fail:"
    $tooBig | ForEach-Object {
        Write-Host ("      " + $_.FullName + "  (" + [math]::Round($_.Length/1MB,1) + " MB)")
    }
    Die "Compress or remove them, then run this script again."
}
Ok "No file exceeds the 25 MB per-file limit"

# ---- 3. deploy ---------------------------------------------------------------
Say ""
if ($Mode -eq "preview") {
    Say "3. Deploying a PREVIEW (your live site will not change)"
    $branch = "preview-" + (Get-Date -Format "yyyyMMdd-HHmmss")
} else {
    Say "3. Deploying to PRODUCTION (this updates the live site)"
    $branch = $ProductionBranch
}

Say ""
Warn "A browser window may open asking you to log in to Cloudflare - that's normal."
Say ""

npx --yes wrangler@latest pages deploy . `
    --project-name="$ProjectName" `
    --branch="$branch" `
    --commit-dirty=true

if ($LASTEXITCODE -ne 0) { Die "Deploy failed. Scroll up for the error from Cloudflare." }

# ---- 4. done -----------------------------------------------------------------
Say ""
Say "========================================="
if ($Mode -eq "preview") {
    Ok "Preview deployed. Open the preview URL printed just above."
} else {
    Ok "Live at https://$ProjectName.pages.dev"
    Say ""
    Say "  If you don't see your changes straight away, hard-refresh:"
    Say "    Windows : Ctrl + Shift + R"
    Say "    Mac     : Cmd + Shift + R"
    Say "    Phone   : close the tab completely and reopen it"
}
Say ""
