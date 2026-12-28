# Paquetes de voz sintética offline · 26-12-2026

Complementa [VOICE_ENGINE_RESEARCH_2026_10_23.md](VOICE_ENGINE_RESEARCH_2026_10_23.md) y [OFFLINE_VOICE_PACKS_BLOCK11.md](OFFLINE_VOICE_PACKS_BLOCK11.md).

## Decisión

- El audio de las frases del curso se **pregenera en la máquina de compilación** y se instala en el teléfono como paquete WAV verificado (`pack.json` + `clips/`), con el importador existente.
- La app no incluye un motor TTS, un modelo ni espeak-ng. Cada clip lleva `production: "synthetic-tts"` y `synthesis` (motor, modelo con SHA-256, licencia, origen y acento). La app lo muestra como **voz sintética** y nunca como grabación humana.
- Las frases sin clip siguen usando la voz del sistema (`expo-speech`), igual que antes.

## Voces elegidas (licencias verificadas en las fichas de rhasspy/piper-voices, 26-12-2026)

| Idioma | Voz Piper | Acento | Dataset | Modelo base | Licencia aplicada |
|---|---|---|---|---|---|
| es | es_ES-davefx-medium | es-ES | CC0 | rdh (nl_BE, CC0) | CC0-1.0 |
| pt-BR | pt_BR-faber-medium | pt-BR | CC0 | hifi_tts_92 (Hi-Fi TTS, CC BY 4.0) | CC-BY-4.0 (atribución) |
| de | de_DE-thorsten-medium | de-DE | Thorsten-Voice CC0 | rdh (CC0) | CC0-1.0 |
| it | it_IT-paola-medium | it-IT | CC0 (HF `paolapersico1/Voice-Dataset-Italian`: cc0-1.0) | hifi_tts_92 (CC BY 4.0) | CC-BY-4.0 (atribución) |

La licencia aplicada es la más restrictiva entre el dataset y el modelo base. Cada paquete incluye `ATTRIBUTION.txt`.

**en-CA y fr-CA (decisión del propietario, 27-12-2026): voz de acento estándar, frases canadienses.** No existe una voz canadiense con licencia de redistribución clara. Lo canadiense del curso está en las frases y modismos (washroom, store, supper; «fin de semaine», «Vous êtes rendus où ?»), no en el acento de la voz. Por eso:
- en-CA usa **en_US-ljspeech** (LJ Speech, dominio público; entrenada desde cero, sin modelo base heredado).
- fr-CA usa **fr_FR-siwis** (SIWIS CC BY 4.0; modelo base Hi-Fi TTS lector 92, CC BY 4.0).
- El validador solo acepta ese acento como alternativa declarada (`syntheticAccentFallbacks`: en-CA → en-US, fr-CA → fr-FR). Cualquier otro acento distinto sigue rechazado.
- La app avisa: «La voz tiene acento estándar (en-US) porque no existe una voz canadiense con licencia libre; las frases y modismos del curso sí son canadienses».
- Se descartaron por licencia: lessac (Blizzard, no comercial), libritts_r (deriva de lessac), hfc_female/hfc_male y ryan (CC BY-NC-SA), alan (todos los derechos reservados), amy y jenny_dioco (licencia no clara), fr_FR-tom (AGPL).

**Descartadas:**

| Opción | Motivo |
|---|---|
| fr_FR-tom | AGPL-3.0 |
| XTTS-v2, Fish Speech | No comercial |
| Kitten TTS 2 | Licencia comunitaria con tope de ingresos |
| Kokoro-82M (Apache-2.0) | Sin alemán y sin acentos canadienses; queda como candidata para TTS en tiempo de ejecución |

## Motor

- `sherpa-onnx-node` **1.13.8** (Apache-2.0), instalado fuera del monorepo. No se toca `package.json` ni `package-lock.json`.
- La 2.x eliminó espeak-ng y no fonemiza estos idiomas sin un fonemizador externo (se comprobó: `phoneme_codepoints is empty`).
- espeak-ng-data (GPL-3.0) solo se usa en la compilación para fonemizar. El APK no lo distribuye.
- Los modelos se descargan de `https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models` (`vits-piper-*`).

## Control automático de inteligibilidad

`scripts/voice/check-synthetic-pack-asr.mjs` transcribe cada clip con dos motores offline independientes del TTS:

1. **Parakeet TDT 0.6B v3** (int8, multilingüe, CC BY 4.0, solo en la máquina de compilación).
2. **Whisper small**, forzado al idioma del paquete. Se usa cuando Parakeet confunde saludos de una palabra con inglés.

El script calcula la tasa de error de caracteres (CER) contra el texto autorado, sin acentos ni puntuación.

El generador sintetiza cada frase hasta **6 veces**. Piper es estocástico, así que cada intento puede sonar distinto. Se queda con el primer intento que dé CER ≤ 0,15, medido **sobre los bytes WAV que se distribuyen** (relleno de silencio y redondeo a 16 bits incluidos). Las frases que nunca pasan quedan fuera del paquete y usan la voz del sistema.

**Resultados del 26-12-2026** (verificación independiente posterior: 0 clips señalados):

| Paquete | Clips | Fuera | CER medio | Tamaño |
|---|---|---|---|---|
| voicefirst-es-v1 | 84/86 | 2 × «¿A qué hora abren?» | 0,65 % | ~5,6 MB |
| voicefirst-pt-BR-v1 | 86/87 | «Olá!» | 0,89 % | ~5,7 MB |
| voicefirst-de-v1 | 86/86 | — | 0,19 % | ~5,6 MB |
| voicefirst-it-v1 | 86/86 | — | 0,58 % | ~6,0 MB |

**Límites**, que no deben presentarse de otro modo:

- Un CER bajo indica que un reconocedor entendió el texto. **No** aprueba la pronunciación, la prosodia ni la naturalidad, y no sirve de modelo de evaluación del alumno.
- Falta que una persona escuche los clips. El campo `reviewer` lo declara: `unreviewed-synthetic; automatic ASR check …`.
- No se probó la reproducción en un dispositivo físico. Los paquetes pasan `preflightLocalWavPack`, `inspectPcmWav` y SHA-256 con el mismo código del importador.

## Reproducir

```sh
mkdir -p "$W" && cd "$W" && npm init -y && npm install sherpa-onnx-node@1.13.8
# Descargar y extraer en "$W/models": vits-piper-<voz>.tar.bz2 (tts-models),
#   sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8 y sherpa-onnx-whisper-small (asr-models).
npm run build:core
SHERPA_ONNX_NODE="$W/node_modules/sherpa-onnx-node" \
VOICEFIRST_ASR_PARAKEET="$W/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8" \
VOICEFIRST_ASR_WHISPER="$W/models/sherpa-onnx-whisper-small" \
node scripts/voice/generate-synthetic-voice-pack.mjs es "$W/models" "$W/packs/es"
```

Los paquetes no se guardan en git (binarios de unos 6 MB por idioma). Se entregan como zip para importarlos desde una carpeta.

## Siguiente (no hecho)

- Revisión humana por idioma; se puede priorizar con el informe ASR.
- en-CA y fr-CA: si aparece una voz canadiense con licencia clara o grabación humana autorizada, sustituir la de acento estándar.
- TTS/ASR en el dispositivo con `react-native-nitro-voice` (sherpa-onnx 2.0.4, MIT). Exige New Architecture y pruebas en dispositivo, y para voces no inglesas necesita un fonemizador sin GPL.
