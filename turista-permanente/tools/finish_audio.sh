#!/bin/bash
# usage: finish_audio.sh <project> [ambience kind]
# timing -> film length, padded voice, sfx cues, music+ambience bed, final mix (audio/mix.m4a)
set -e; cd "$1"; K=${2:-viento}
S=${CF_SCRIPTS:-/root/.claude/plugins/cache/cinematic-skill/cinematic-skill/1.0.1/skills/cinematic-film/scripts}
D=$(PYTHONPATH=$S:. TP_VERTICAL=1 python3 -c "
from engine import Doc; import scene; print(round(scene.build_film(Doc('.')).duration,3))" 2>/dev/null)
echo "film $D"
python3 - "$D" <<'PY'
import json,sys
p='audio/timing.json'; d=json.load(open(p)); d.setdefault('narration_total', d['total_duration']); d['total_duration']=float(sys.argv[1])
json.dump(d,open(p,'w'),indent=1,ensure_ascii=False); print('narration', d['narration_total'], 'film', d['total_duration'])
PY
ffmpeg -v error -y -i audio/narration.m4a -af "apad=whole_dur=$D" -ar 48000 audio/narration_pad.wav
TP_VERTICAL=1 python3 $S/render.py --project . --cues 2>&1 | grep -v Fontconfig | tail -1
python3 $S/build_sfx.py --project . 2>&1 | tail -1
~/claude-video/tools/bed.sh . $K -14
python3 $S/mix_soundtrack.py --project . --voice audio/narration_pad.wav --music audio/bed.wav --music-db -8 --music-level 0.1 --music-eq-dip 3 --sfx-db -9 --lufs -14 2>&1 | tail -1
ffprobe -v error -show_entries format=duration -of csv=p=0 audio/mix.m4a
