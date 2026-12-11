# Voz final — Turista Permanente
- Motor: Microsoft neural TTS vía edge-tts (wrapper /root/tts/edge_es.py)
- Voz: es-MX-JorgeNeural · rate +25% · pitch +4Hz · pausa 750 ms entre líneas (voz A, elegida el 11 dic 2026; antes +15% +0Hz)
- Grabar: python3 $S/scripts/tts_say.py --project . --pause 750 --cmd "/root/tts/.venv/bin/python -I /root/tts/edge_es.py {txt} {out} es-MX-JorgeNeural +25% +4Hz 750"
- Luego: split_takes.py --project . && build_narration.py --project .
- Voz de prueba anterior (Kokoro em_alex) guardada en audio/_kokoro_scratch/
- Fondo: siempre música (score) + sonidos de ambiente (sfx) bajo la voz.
