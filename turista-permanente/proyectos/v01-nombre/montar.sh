#!/bin/bash
# v01 mezclado: [clip real 0–3 s, opcional] + collage + inserto 3D (42,3–51,0 s) + collage con el cierre/logo; luego subtítulos.
# uso: montar.sh <seguir|suscribir> [clip.mov]
set -e; cd "$(dirname "$0")"
C=$1; CLIP=$2
S=${CF_SCRIPTS:-/root/.claude/plugins/cache/cinematic-skill/cinematic-skill/1.0.1/skills/cinematic-film/scripts}
V=${VCAP:-$HOME/claude-video/tools/vcap}
BASE=out/v01_${C}_limpio.mp4; INS=inserto-3d/out/inserto.mp4; A=42.3; B=51.0; HC=3.0
END=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $BASE)
# cola re-renderizada con la fecha de publicación (contador de días): empieza en B
COLA=out/v01_${C}_cola.mp4
F="fps=30,scale=1080:1920,setsar=1,format=yuv420p"
if [ -n "$CLIP" ]; then
  IN=(-i "$CLIP" -i $BASE -i $INS -i audio/mix.m4a -i $COLA)
  FC="[0:v]trim=0:$HC,setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,$F[c];
      [1:v]trim=$HC:$A,setpts=PTS-STARTPTS,$F[a];[2:v]trim=0:$(echo "$B-$A"|bc),setpts=PTS-STARTPTS,$F[i];[4:v]setpts=PTS-STARTPTS,$F[b];
      [c][a][i][b]concat=n=4:v=1:a=0[v];
      [0:a]atrim=0:$HC,afade=t=out:st=$(echo "$HC-.4"|bc):d=.4,volume=0.25,apad[ca];[3:a][ca]amix=inputs=2:duration=first:normalize=0[au]"
else
  IN=(-i $BASE -i $INS -i audio/mix.m4a -i $COLA)
  FC="[0:v]trim=0:$A,setpts=PTS-STARTPTS,$F[a];[1:v]trim=0:$(echo "$B-$A"|bc),setpts=PTS-STARTPTS,$F[i];[3:v]setpts=PTS-STARTPTS,$F[b];
      [a][i][b]concat=n=3:v=1:a=0[v];[2:a]anull[au]"
fi
ffmpeg -v error -y "${IN[@]}" -filter_complex "$FC" -map "[v]" -map "[au]" -c:v libx264 -crf 18 -preset medium -c:a aac -b:a 192k -movflags +faststart out/v01b_${C}_limpio.mp4
ffmpeg -v error -y -i out/v01b_${C}_limpio.mp4 -map 0:a -c copy out/v01b_audio.m4a
PYTHONPATH=$S python3 $V/burn_captions.py --project . --video out/v01b_${C}_limpio.mp4 --audio out/v01b_audio.m4a --style redbar --out out/v01b_${C}_subtitulado.mp4 2>&1 | grep -v Fontconfig | tail -1
echo "listo: out/v01b_${C}_subtitulado.mp4"
