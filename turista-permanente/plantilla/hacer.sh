#!/bin/bash
# Produce un video de Turista Permanente a partir de guion.json (+ fotos.json con las fotos de Commons).
# uso: hacer.sh <carpeta-del-proyecto> [ambiente: viento|pueblo|noche]
# Pasos: guion → script.json/photos.json → fotos (Commons, licencia comprobada) → voz A → tiempos → audio → 2 cortes (SÍGUENOS / SUSCRÍBETE) → subtítulos → entrega/
set -e
P=$(cd "$1" && pwd); K=${2:-viento}
PL=$HOME/claude-video/plantilla; T=$HOME/claude-video/tools; V01=$HOME/claude-video/v01-nombre
S=${CF_SCRIPTS:-/root/.claude/plugins/cache/cinematic-skill/cinematic-skill/1.0.1/skills/cinematic-film/scripts}
cd "$P"; ID=$(python3 -c "import json;print(json.load(open('guion.json'))['id'])")
export TP_FECHA=$(python3 -c "import json;print(json.load(open('guion.json')).get('fecha') or '')")
cp $PL/scene.py scene.py
mkdir -p fonts assets/prep/brand out entrega; cp -n $V01/fonts/* fonts/; cp -n $V01/assets/prep/brand/* assets/prep/brand/
mkdir -p assets/prep/iconos; cp -n $PL/iconos/*.png assets/prep/iconos/
python3 - <<'PY'
import json
g = json.load(open('guion.json'))
ls = g['lineas']; takes = []
for k in range(0, len(ls), 4):
    takes.append({'take': f'T{k // 4 + 1:02d}', 'lines': [{'id': l['id'], 'text': l['text'], 'spoken': l.get('spoken', l['text']), 'gap_after': l.get('pausa', 0.35)} for l in ls[k:k + 4]]})
json.dump({'title': g['titulo'], 'takes': takes}, open('script.json', 'w'), ensure_ascii=False, indent=1)
f = json.load(open('fotos.json'))
json.dump({'grade': f.get('grade', 'natural'), 'photos': f['photos']}, open('photos.json', 'w'), ensure_ascii=False, indent=1) if f is not None else None
PY
python3 $T/fetch_commons.py get --project . | tail -2
python3 $T/fetch_commons.py credits --project . | tail -1
python3 $S/prep_assets.py --project . | tail -1
if [ ! -f audio/narration.m4a ] || [ guion.json -nt audio/narration.m4a ]; then
  python3 $S/tts_say.py --project . --pause 750 --cmd "/root/tts/.venv/bin/python -I /root/tts/edge_es.py {txt} {out} es-MX-JorgeNeural +25% +4Hz 750" | tail -1
  python3 $S/split_takes.py --project . | tail -1
  python3 $S/build_narration.py --project . | tail -1
fi
$T/finish_audio.sh . $K | tail -2
[ -n "$SOLO_AUDIO" ] && { echo "audio listo; revisa fotogramas con render.py --probe"; exit 0; }
for C in seguir suscribir; do
  TP_VERTICAL=1 TP_CTA=$C python3 $S/render.py --project . --size 1080x1920 --out out/${ID}_${C}_limpio.mp4 --audio audio/mix.m4a 2>&1 | grep -v Fontconfig | tail -1
  PYTHONPATH=$S python3 $T/vcap/burn_captions.py --project . --video out/${ID}_${C}_limpio.mp4 --audio audio/mix.m4a --style redbar --out out/${ID}_${C}_subtitulado.mp4 2>&1 | grep -v Fontconfig | tail -1
done
ffmpeg -v error -y -i out/${ID}_seguir_subtitulado.mp4 -c:v libx264 -crf 21 -preset medium -c:a copy -movflags +faststart entrega/${ID}-tiktok-instagram-1080x1920.mp4
ffmpeg -v error -y -i out/${ID}_suscribir_subtitulado.mp4 -c:v libx264 -crf 21 -preset medium -c:a copy -movflags +faststart entrega/${ID}-youtube-shorts-1080x1920.mp4
ffmpeg -v error -y -i out/${ID}_seguir_subtitulado.mp4 -vf scale=540:960 -c:v libx264 -crf 28 -preset fast -c:a aac -b:a 96k entrega/${ID}-vista-previa.mp4
echo "listo: $P/entrega"
