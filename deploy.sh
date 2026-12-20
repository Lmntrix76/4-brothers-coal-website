#!/usr/bin/env bash
# =============================================================================
#  4 Brothers Coal — deploy to Cloudflare Pages
#  macOS / Linux / WSL / Git Bash
#
#  First time only:
#     chmod +x deploy.sh
#
#  Then, every time you want to publish:
#     ./deploy.sh                 -> live site
#     ./deploy.sh preview         -> preview URL only, live site untouched
# =============================================================================

set -euo pipefail

PROJECT_NAME="4-brothers-coal"
PRODUCTION_BRANCH="main"

# ---- colours -----------------------------------------------------------------
B="\033[1m"; G="\033[0;32m"; Y="\033[0;33m"; R="\033[0;31m"; N="\033[0m"
say()  { printf "${B}%s${N}\n" "$1"; }
ok()   { printf "${G}  ✓ %s${N}\n" "$1"; }
warn() { printf "${Y}  ! %s${N}\n" "$1"; }
die()  { printf "${R}  ✗ %s${N}\n" "$1" >&2; exit 1; }

cd "$(dirname "$0")"

say ""
say "4 BROTHERS COAL — Cloudflare Pages deploy"
say "========================================="

# ---- 1. check node -----------------------------------------------------------
say ""
say "1. Checking requirements"
command -v node >/dev/null 2>&1 || die "Node.js is not installed. Get it from https://nodejs.org (LTS version)."
command -v npx  >/dev/null 2>&1 || die "npx not found. Reinstall Node.js from https://nodejs.org."
ok "Node.js $(node -v)"

# ---- 2. sanity-check the folder ----------------------------------------------
say ""
say "2. Checking the site folder"
[ -f "index.html" ] || die "index.html not found. Run this script from inside the website folder."
ok "index.html found"

for f in assets/css/style.css assets/js/main.js; do
  [ -f "$f" ] || die "Missing $f — the folder looks incomplete."
done
ok "assets/css/style.css and assets/js/main.js found"

IMG_COUNT=$(find assets/images -type f 2>/dev/null | wc -l | tr -d ' ')
VID_COUNT=$(find assets/video  -type f 2>/dev/null | wc -l | tr -d ' ')
ok "${IMG_COUNT} images, ${VID_COUNT} videos"

TOTAL_SIZE=$(du -sh . 2>/dev/null | cut -f1)
ok "Total upload size: ${TOTAL_SIZE}"

# Cloudflare Pages rejects any single file over 25 MB
if find . -type f -size +25M | grep -q .; then
  warn "These files are over Cloudflare's 25 MB per-file limit and will fail:"
  find . -type f -size +25M -exec ls -lh {} \; | awk '{print "      " $9 "  (" $5 ")"}'
  die "Compress or remove them, then run this script again."
fi
ok "No file exceeds the 25 MB per-file limit"

# ---- 3. deploy ---------------------------------------------------------------
MODE="${1:-production}"

say ""
if [ "$MODE" = "preview" ]; then
  say "3. Deploying a PREVIEW (your live site will not change)"
  BRANCH="preview-$(date +%Y%m%d-%H%M%S)"
else
  say "3. Deploying to PRODUCTION (this updates the live site)"
  BRANCH="$PRODUCTION_BRANCH"
fi

say ""
warn "A browser window may open asking you to log in to Cloudflare — that's normal."
say ""

npx --yes wrangler@latest pages deploy . \
  --project-name="$PROJECT_NAME" \
  --branch="$BRANCH" \
  --commit-dirty=true

# ---- 4. done -----------------------------------------------------------------
say ""
say "========================================="
if [ "$MODE" = "preview" ]; then
  ok "Preview deployed. Open the preview URL printed just above."
else
  ok "Live at https://${PROJECT_NAME}.pages.dev"
  say ""
  say "  If you don't see your changes straight away, hard-refresh:"
  say "    Windows/Linux : Ctrl + Shift + R"
  say "    Mac           : Cmd + Shift + R"
  say "    Phone         : close the tab completely and reopen it"
fi
say ""
