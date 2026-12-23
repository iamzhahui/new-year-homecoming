#!/bin/zsh
set -e
cd "${0:A:h}/../../.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "请在能运行 Node.js 24 的终端执行 node scripts/stations/chaoyang/preview.mjs --open"
  exit 1
fi
exec node scripts/stations/chaoyang/preview.mjs --open
