# MUMU face library: pipeline, manifest, controller and sync tests

Status: **prototype in the app**. The art comes from the owner's MUMU face library (four PNG sheets
in a private Drive folder). On 2026-12-27 the owner authorised adding the processed art to this
repository: `mobile/assets/mumu/` (rights note in its README). The source sheets stay in Drive.
MUMU is shown on the home screen and at the top of the lesson card.

## Palette (owner decision, 2026-12-27)

The sheets use grey (mouse side) and orange (cat side). VoiceFirst uses **sky blue on the mouse side
and violet on the cat side**. The pipeline recolours by default (`--palette sky-violet`); `--palette
original` keeps the sheet colours.

| Role | Colour |
|---|---|
| Mouse side (left, round ear) | `#6EC6F0` |
| Cat side (right, pointed ear) | `#966CE6` |
| Cream | `#FFF0D4` (unchanged) |
| Blush | `#FF8FA3` (unchanged) |
| Outline | `#4A1F1E` (unchanged) |

Shading is kept by scaling the new colour with the source brightness. Eyes, blush, nose and outline
are not touched. Small regions enclosed by dark pixels, such as iris reflections, keep their colour.

## Pipeline

```
python3 -I scripts/mumu/mumu_sprites.py --src <folder with the 4 PNGs> --out build/mumu
```

Requires Pillow and NumPy only; no SciPy and no network. `build/` is gitignored. Outputs:

| Output | Content |
|---|---|
| `sprites/<sheet>/<ID>.png` | 384×384 RGBA, nose anchor at (192,196), same scale for all |
| `sprites-dark/...` | same + 3 px cream rim outside the outline, for dark backgrounds (no shadow, no glow) |
| `patches/mouths/MOUxx.png`, `patches/eyes/EYExx.png` | mouth-only / eye-only layers (soft elliptical mask) |
| `sprites/base_master.png` | master neutral face at the shared anchor |
| `manifest.json` | runtime manifest (copied to `data/mumu/mumu-face-manifest.json`) |
| `audit.json` | per-cell measurements |
| `preview-*-{light,dark,checker}.png` | contact sheets with an anchor cross |

Steps:

1. **Alpha:** the sheets already have a real alpha channel; the grey texture visible in some viewers is RGB under transparent pixels.
2. **Fringe:** semi-transparent edge pixels keep that grey RGB. Resampling uses premultiplied alpha, and edge RGB is pulled to the outline colour, so no grey halo appears.
3. **Bleed:** small fragments that touch a cell border, such as pieces of the neighbouring cell, are removed.
4. **Anchor:** the nose is found by multi-scale normalised cross-correlation against the master's nose (FFT, luminance and pinkness channels, coarse then fine scale).
5. **Scale:** set by the **ear span**, the head width across both ears. Ear span is stable across poses: 179–186 px in the expression sheet. Ear-to-nose distance is not: it changes when the head tilts.
6. **Clip detection:** two checks.
   - Art touching the cell border.
   - **Flat cuts:** a run of light fill pixels directly next to transparency. Every intact edge of this art ends in the dark outline, so a run of fill pixels there means the art was cut.

## Audit of the four sheets (2026-12-27)

| Sheet | Grid | Alignment | Problems |
|---|---|---|---|
| `MUMU_00` master | 1 | — | 1024², clean alpha. The grey/orange border is a **straight vertical line** on the forehead, which goes against the "sin línea divisoria recta" rule. |
| `MUMU_02` mouths | 4×3 | Nose at the same point ±0.6 px, scale ±0.6 % | None. All 12 cells usable as full-frame swaps. |
| `MUMU_03` eyes | 4×3 | x constant. **y drifts 2 px per row**. Face about 3.5 % smaller than the mouth sheet. | Normalised by the pipeline; eye patches overlay the mouth frames without visible seams. |
| `MUMU_01` expressions | 4×4 | Faces about 30 % smaller than in the other sheets, positions vary. Normalisation upscales them about 1.4×, so they are **softer**. | 10/16 touch the cell edge or are cut. Cut art: arms in EXP02/03, paws in EXP05/07/10/11/12/14, the body in EXP13. Neighbour bleed in EXP09/11/14 is removed. EXP13 (full body) is drawn at a different scale (ear span 155). |

Recommendation for the art: regenerate the expression sheet with **one character per cell, a
uniform head size equal to the lip-sync sheet, 10 % padding inside each cell**, and preferably the
eyes, mouth and paws as separate layers. Until then, expression poses are shown as single drawings
(no lip-sync on top of them).

## Manifest

`data/mumu/mumu-face-map.json` is the hand-authored source of truth. It maps each grid index
(row-major) to an expression, viseme or eye name, and each tutor state to a pose.
`data/mumu/mumu-face-manifest.json` is generated: the map plus file paths, source hashes and per-cell QA.

**Visemes** (Rhubarb Lip Sync shapes):

| Viseme | Sounds | Mouth(s) |
|---|---|---|
| X | rest | MOU00 |
| A | M B P | MOU01 |
| B | K S T, EE | MOU04, alt. MOU10, MOU11 |
| C | EH AE | MOU02 |
| D | AA | MOU03, alt. MOU09 |
| E | AO ER | MOU05 |
| F | UW OW W | MOU06 |
| G | F V | MOU07 |
| H | L | MOU08 |

**Blink:** EYE05 → EYE07 → EYE08 → EYE07 → EYE05, 40 ms per frame. Gaze: EYE01 (left), EYE02 (right), EYE03 (up), EYE04 (down).

**Tutor states:**

| Tutor state | Pose |
|---|---|
| saludo | EXP02 |
| espera / habla | rest frame of the lip-sync set |
| escucha | EXP04 |
| pensamiento | EXP05 |
| explicación | EXP07 |
| corrección amable | EXP11 "¡tú puedes!" |
| celebración | EXP12 |
| despedida | EXP14 |
| pista | EXP10 |
| tu_turno | EXP03 |
| no_entendí | EXP09 |
| pausa | EXP15 |

Corrección amable deliberately avoids worried or sad faces.

## Controller (`packages/core/src/mumu-face-controller.ts`)

The controller is pure TypeScript: no timers and no rendering. The caller passes the time and draws the returned frame: the sprite, an optional previous sprite with its opacity, and an optional eye patch.

- **Mouth sources**, in priority order:
  - Rhubarb cues for voice-pack clips, precomputed at build time.
  - Live amplitude with hysteresis, for audio we can sample.
  - Word-boundary pulses, for system TTS.
- `stabilizeCues` merges cues shorter than 50 ms. Equivalent mouths alternate between consecutive cues.
- `audioLatencyMs` shifts the mouth to match the audio route (see the tests below).
- **Blinks:**
  - Seeded and deterministic, every 2.6–6 s, with 15 % double blinks.
  - Shown only on the lip-sync base, whose eye patches are aligned.
  - A blink that falls due during a pose waits until the base is shown again.
- **Reduced motion:** a user preference, not a label. It means no cross-fade, open/closed mouths only, and slower, rarer blinks. `mobile/MumuFace.tsx` also respects the OS setting.
- **Microphone:** the controller never touches the microphone. `isSpeaking` is the signal the hands-free turn manager uses to keep capture closed while MUMU talks. Mic opening stays with `voice-pipeline.ts`, which already blocks barge-in on the speaker without echo cancellation.

**In the app (`mobile/MumuTutor.tsx`):**
- `mumuTutorStateFor` (`packages/core/src/mumu-tutor-state.ts`) picks the state from signals the lesson already has:
  - microphone open → escucha;
  - local recognition processing → pensamiento;
  - tutor voice playing → habla;
  - otherwise the latest feedback, hint or message, and the session status.
- Reaction poses (saludo, celebración, corrección amable, pista, no entendí, explicación) hold for 2.8 s, then settle to espera so MUMU can blink again.
- **Voice-pack clips: real lip-sync.**
  - `scripts/voice/add-mouth-cues.mjs` runs Rhubarb Lip Sync on every clip at build time and stores a compact `lipSync` block on each recording in `pack.json`: tool, recognizer, and a list of `[ms, viseme]` cues. Rhubarb is MIT and never ships in the app.
  - The recognizer is `pocketSphinx` with the authored text as a hint for en-CA, and `phonetic` for the other languages.
  - `inspectVoicePack` validates the block strictly: known visemes, ordered integer times inside the clip, at most 2000 cues.
  - `curated-voice-output.ts` publishes the cues when a verified clip starts (`mobile/mumu-speech.ts`), then re-anchors once on the player's real `currentTime`. Cue times are divided by the playback rate.
  - The cues only animate MUMU. They are never used to judge pronunciation.
- **System TTS, clips without cues, and the home preview:** `startSpeech(now, 'procedural')`, a deterministic open/close rhythm of 70–150 ms syllables with short rests. **This is a talk animation, not lip-sync.** expo-speech gives no phoneme timing.
- The OS "reduce motion" setting is followed at runtime.
- MUMU never opens or closes the microphone.

**Web use:** the same `@voicefirst/core` build runs in a browser. Use an `<img>` stack or a canvas with `requestAnimationFrame`, and pass `audio.currentTime * 1000` as `nowMs`.

## Sync test plan

1. **Unit, in CI** (`packages/core/test/mumu-face-controller.test.mjs`):
   - cue lookup and stabilisation;
   - latency shift;
   - alternates;
   - blink determinism and deferral;
   - amplitude hysteresis;
   - boundary pulses;
   - reduced motion;
   - manifest validity and alignment QA.
2. **Offline render, no device:**
   - The real controller is driven from Node at 30 fps. Frames are composed with Pillow and muxed with ffmpeg over the same clip, with Rhubarb cues: `pocketSphinx` for English, `phonetic` for the other five languages.
   - Done for en-CA "A coffee, please." and es "Un café, por favor.". In Spanish the closed mouth (A) lands on the /p/ of *por* and teeth on lip (G) on the /f/ of *favor*.
   - **Automatic audio check on the es pack (307 clips, phonetic recognizer):** closed-lip segments (A) have a median loudness of 0.69× that of open segments (C/D/E). 78 % of closed segments are quieter than the median open one. This confirms the cues follow the audio. It is not a frame-accurate measurement.
3. **Device, with real audio routes:**
   - Drive `nowMs` from the expo-audio player position, not a JS clock.
   - Measure the A/V offset with a 240 fps camera filming the screen next to the speaker or earbud, on clips with plosives ("pa-ba-ma").
   - Targets after `audioLatencyMs` calibration: |offset| ≤ 45 ms on speaker and wired; ≤ 80 ms on Bluetooth. Detectability guidance: sound ahead of picture is noticed sooner than sound behind it.
   - Calibrate a per-route default (speaker 30, wired 15, Bluetooth 200 ms). Store the user's measured value per route.
4. **Hands-free safety:**
   - With speaker and no AEC, assert that the mic is never open while `isSpeaking`, including on interruption, pause and app background.
   - Same check with wired and Bluetooth headsets.
5. **Performance:**
   - 40 sprites of 384² RGBA are about 590 KB each when decoded. Preload only the 12 mouths, the 5 blink patches and the current pose, about 10 MB.
   - Measure dropped frames during speech on a low-end Android device.

App assets: `python3 -I scripts/mumu/export_app_assets.py --out build/mumu` writes 68 palette PNGs (about 1.1 MB in total) and regenerates `mobile/mumu-sources.ts`.

Not verified yet: device sync, Bluetooth latency, memory on device, iOS. Nothing here claims native mobile compatibility until those tests run.
