#!/bin/zsh
cd -q -- "${0:A:h}/../../.." || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || [[ ! -d node_modules/vite ]]; then
  print -u2 '北京站需要项目已有的 Node.js 和共享依赖，请检查 工程/main/node_modules。'
  exit 1
fi
print '北京 · 什刹海    http://127.0.0.1:5313/'
print '关闭这个终端窗口即可结束本站试玩。'
exec node scripts/stations/beijing/preview.mjs --open
