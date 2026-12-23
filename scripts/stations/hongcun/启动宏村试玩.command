#!/bin/zsh -f
# Run in this existing station tree even when launched from the Finder.
set -eu
cd -- "${0:A:h}/../../.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  print -u2 '未找到本项目依赖的 Node.js，请从项目终端运行预览脚本。'
  exit 1
fi
exec node scripts/stations/hongcun/preview.mjs --open
