#!/bin/zsh
set -eu
cd "${0:A:h}/../../.."
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if [[ "$(git branch --show-current)" != station/hemu ]]; then
  print '请在工程/hemu 的 station/hemu 分支启动禾木。'
  exit 1
fi
if curl -fsS --max-time 2 http://127.0.0.1:5314/ 2>/dev/null | grep -q 'name="hemu-preview"'; then
  open http://127.0.0.1:5314/
  exit 0
fi
exec node scripts/stations/hemu/preview.mjs --open
