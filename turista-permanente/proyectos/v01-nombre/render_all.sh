#!/bin/bash
S=${CF_SCRIPTS:-/root/.claude/plugins/cache/cinematic-skill/cinematic-skill/1.0.1/skills/cinematic-film/scripts}
V=${VCAP:-$HOME/claude-video/tools/vcap}
cd ~/claude-video/v01-nombre
for C in seguir suscribir; do
  date +%T; TP_VERTICAL=1 TP_CTA=$C python3 $S/render.py --project . --size 1080x1920 --out out/v01_${C}_limpio.mp4 --audio audio/mix.m4a 2>&1 | grep -v Fontconfig | tail -1
  PYTHONPATH=$S python3 $V/burn_captions.py --project . --video out/v01_${C}_limpio.mp4 --audio audio/mix.m4a --style redbar --out out/v01_${C}_subtitulado.mp4 2>&1 | grep -v Fontconfig | tail -1
done; date +%T; echo DONE
