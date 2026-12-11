#!/bin/bash
# usage: bed.sh <project> [ambience kind] [ambience dB]  -> audio/bed.wav = score + ambience
set -e; cd "$1"; K=${2:-viento}; A=${3:--16}
T=$(python3 -c "import json;print(json.load(open('audio/timing.json'))['total_duration']+2)")
/root/lemo-opuscar/.venv/bin/python music/score.py audio/timing.json audio/score.wav
python3 ~/claude-video/tools/ambience.py $T audio/ambience.wav $K
ffmpeg -loglevel error -y -i audio/score.wav -i audio/ambience.wav -filter_complex "[1:a]volume=${A}dB[a];[0:a][a]amix=inputs=2:duration=longest:normalize=0[o]" -map "[o]" audio/bed.wav
echo "bed -> audio/bed.wav"
