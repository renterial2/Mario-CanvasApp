#!/usr/bin/env bash
# ============================================================
# build.sh – Build and package the Mario Power Platform solution
#
# Prerequisites (installed automatically if missing):
#   - Node.js 16+
#   - npm
#   - Power Apps CLI (pac)  →  npm install -g @microsoft/powerapps-cli
#   - .NET 6.0 SDK          →  for pac solution pack
#
# Usage:
#   chmod +x build.sh && ./build.sh
#
# Output:
#   out/MarioNESSolution.zip  ← import this into Power Platform
# ============================================================

set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
PCF_DIR="$ROOT/pcf/MarioGameControl"
SOL_DIR="$ROOT/solution"
OUT_DIR="$ROOT/out"
CONTROL_OUT="$OUT_DIR/control"
SOLUTION_ZIP="$OUT_DIR/MarioNESSolution.zip"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  Super Mario Bros – Power Platform Build Script  ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ── Check prerequisites ───────────────────────────────────────────────
check_cmd() {
  if ! command -v "$1" &>/dev/null; then
    echo "❌  '$1' not found. $2"
    exit 1
  fi
}

check_cmd node  "Install Node.js 16+ from https://nodejs.org"
check_cmd npm   "Install npm (comes with Node.js)"

# Install PAC CLI if missing
if ! command -v pac &>/dev/null; then
  echo "📦  Installing Power Apps CLI (pac)..."
  npm install -g @microsoft/powerapps-cli
fi

# ── Step 1: Install PCF dependencies ─────────────────────────────────
echo "📦  [1/4] Installing PCF npm dependencies..."
cd "$PCF_DIR"
npm install --silent

# ── Step 2: Build PCF component ──────────────────────────────────────
echo "🔨  [2/4] Compiling TypeScript PCF control..."
npm run build
# Output: pcf/MarioGameControl/out/controls/MarioGameControl/

BUNDLE_SRC="$PCF_DIR/out/controls/MarioGameControl"
if [ ! -d "$BUNDLE_SRC" ]; then
  echo "❌  PCF build output not found at: $BUNDLE_SRC"
  echo "    Try running: cd pcf/MarioGameControl && npm run build"
  exit 1
fi

# ── Step 3: Stage solution structure ─────────────────────────────────
echo "📁  [3/4] Staging solution files..."
mkdir -p "$CONTROL_OUT"
rm -rf "$OUT_DIR/solution_staging"
STAGING="$OUT_DIR/solution_staging"
mkdir -p "$STAGING"

# Copy base solution files
cp "$SOL_DIR/src/solution.xml"        "$STAGING/"
cp "$SOL_DIR/src/[Content_Types].xml" "$STAGING/"
cp "$SOL_DIR/src/customizations.xml"  "$STAGING/" 2>/dev/null || true

# Copy entity schemas
mkdir -p "$STAGING/Entities/mario_highscore"
mkdir -p "$STAGING/Entities/mario_savegame"
cp "$SOL_DIR/Entities/mario_highscore/Entity.xml" "$STAGING/Entities/mario_highscore/"
cp "$SOL_DIR/Entities/mario_savegame/Entity.xml"  "$STAGING/Entities/mario_savegame/"

# Copy compiled PCF control
mkdir -p "$STAGING/Controls/MarioNES_MarioGameControl"
cp -r "$BUNDLE_SRC/"* "$STAGING/Controls/MarioNES_MarioGameControl/"

echo ""
echo "💡  NOTE: Canvas App (.msapp) must be imported separately."
echo "    See README.md → 'Importing the Canvas App' section."
echo ""

# ── Step 4: Package into solution zip ────────────────────────────────
echo "📦  [4/4] Packaging solution.zip..."
mkdir -p "$OUT_DIR"
rm -f "$SOLUTION_ZIP"
cd "$STAGING"
zip -r "$SOLUTION_ZIP" . -x "*.DS_Store" -x "__MACOSX/*"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  ✅  Build complete!                             ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Solution:  out/MarioNESSolution.zip             ║"
echo "║                                                  ║"
echo "║  Next steps:                                     ║"
echo "║   1. Import solution zip into Power Platform     ║"
echo "║   2. Create Canvas App (see README)              ║"
echo "║   3. Add PCF control to the app                  ║"
echo "║   4. Publish and play!                           ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
