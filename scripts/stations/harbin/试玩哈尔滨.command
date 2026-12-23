#!/bin/zsh
set -eu
cd -- "${0:A:h}/../../.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || [[ ! -f node_modules/esbuild/package.json ]]; then
  echo "请检查 Node.js 与本项目工程/main 中的共享依赖。"
  exit 1
fi
exec node scripts/stations/harbin/preview.mjs --open
