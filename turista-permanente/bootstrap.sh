#!/bin/bash
# Turista Permanente: deja listo un contenedor nuevo para producir videos.
# Instala el motor de render (cinematic-skill), la música (lemo-opuscar), la voz (edge-tts)
# y copia herramientas y proyectos a ~/claude-video. Se puede correr varias veces sin problema.
# uso: bash turista-permanente/bootstrap.sh
set -e
R=$(cd "$(dirname "$0")" && pwd)
CF_COMMIT=bf435561c6203f90f971300efe952b68b5ec3417
LEMO_COMMIT=439b98af08b04400f8fd8a8dd19cd773c0c96532
CF=/root/.claude/plugins/cache/cinematic-skill/cinematic-skill/1.0.1
if [ ! -f "$CF/skills/cinematic-film/scripts/render.py" ]; then
  mkdir -p /root/src "$(dirname "$CF")"
  [ -d /root/src/cinematic-skill ] || git clone -q https://github.com/Moh4696/cinematic-skill.git /root/src/cinematic-skill
  git -C /root/src/cinematic-skill checkout -q $CF_COMMIT
  ln -sfn /root/src/cinematic-skill "$CF"
fi
pip install -q -r "$CF/requirements.txt" 2>/dev/null || true
if [ ! -d /root/lemo-opuscar/core ]; then
  git clone -q https://github.com/lemomo-ai/lemo-opuscar.git /root/lemo-opuscar
  git -C /root/lemo-opuscar checkout -q $LEMO_COMMIT
fi
[ -x /root/lemo-opuscar/.venv/bin/python ] || { python3 -m venv /root/lemo-opuscar/.venv && /root/lemo-opuscar/.venv/bin/pip install -q numpy scipy numba pillow; }
mkdir -p /root/tts
cp "$R/tools/edge_es.py" /root/tts/
[ -x /root/tts/.venv/bin/python ] || { python3 -m venv /root/tts/.venv && /root/tts/.venv/bin/pip install -q edge-tts certifi; }
mkdir -p ~/claude-video/tools
cp -r "$R/tools/." ~/claude-video/tools/
chmod +x ~/claude-video/tools/*.sh
for p in "$R"/proyectos/*/; do n=$(basename "$p"); [ -d ~/claude-video/$n ] || cp -r "$p" ~/claude-video/$n; mkdir -p ~/claude-video/$n/out; done
echo "listo: herramientas en ~/claude-video/tools, proyectos en ~/claude-video/"
