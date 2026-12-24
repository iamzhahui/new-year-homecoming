#!/bin/zsh
set -e
cd "${0:A:h}/../../.."
exec node scripts/stations/chengdu/preview.mjs --open
