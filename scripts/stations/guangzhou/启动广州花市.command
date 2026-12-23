#!/bin/zsh
set -eu
cd "${0:A:h}/../../.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.npm-global/bin:$PATH"
exec node scripts/stations/guangzhou/preview.mjs --open
