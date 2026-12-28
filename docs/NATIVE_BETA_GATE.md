# Native beta preparation and real-world validation

VoiceFirst is a **prototype**. A passing TypeScript workflow is not an installable iOS/Android binary. Do not mark items verified without evidence from a real device.

## Config present in source
- Expo SDK 57, React Native and `expo-speech-recognition` config plugin for microphone and speech recognition permissions. No background recording or playback entitlement enabled by default.
- Internal Android `android-apk` profile and `ios-simulator` profile in `mobile/eas.json`; they do **not** upload to an app store.
- Technical application identifier `com.oswhgo.voicefirst`. No App Store / Play Store registration or intellectual-property exclusivity is claimed.
- Voice recognition explicitly uses `requiresOnDeviceRecognition: true`. If the OS lacks a compatible installed model, voice input is unavailable with a manual text fallback. No automatic cloud ASR.
- One foreground mic owner across curated screens. On backgrounding, invalidating consent or changing activity, stop recording. Requests awaiting mic permission must not activate after the learner cancels.

## Commands for an authorized operator with Expo setup
From the repository root, install dependencies using the declared Node/Expo versions:
```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run check:mobile
cd mobile
npx expo config --type public
# After Expo account / native signing setup, only with explicit approval for service execution:
# eas build --platform android --profile android-apk
# eas build --platform ios --profile ios-simulator
```
For physical iPhones, internal ad hoc provisioning or TestFlight requires appropriate Apple Developer signing and device registration. The iOS simulator profile does **not** install on a physical iPhone. Do not trigger paid cloud builds automatically. Expo Go cannot run the custom ASR native module.

## Acceptance protocol: record device/OS/version and pass/fail
1. **Audio rights**: import a permitted and reviewed WAV pack; attempt invalid hash, wrong locale, duplicate and oversized file; ensure existing pack is never silently replaced. Verify audio plays locally in airplane mode.
2. **Offline-only recognition**: with airplane mode on and model installed, request microphone permission explicitly, read prompt aloud, capture on-device transcription. When unavailable, ensure the app never contacts a VoiceFirst ASR server.
3. **Age/privacy**: verify adult-only preview gate; no diagnostic prompts; no saved audio/transcripts; corrupt preferences/progress must not be overwritten.
4. **Hands-free foreground**: prompt playback → mic start on completion → learner responds → correct review/feedback → commit progress → resume after force close. Verify manual confirmation and lower-confidence paths.
5. **Interruptions**: tap pause, deny permission, lock screen, call interruption, background transition, switch between course and dialogue, change lesson during prompt; late ASR events must not award progress.
6. **Audio routes**: built-in phone mic, wired earbuds, AirPods, generic Bluetooth HFP headset, and Ray-Ban glasses only as generic Bluetooth device when recognized; compare requested vs actual route (native route bridge still pending).
7. **Accessibility**: test one-step vs full-context, subtitles and hidden transcript, low-stimulation, speech rate, longer breaks, correction on request, adult language, VoiceOver / TalkBack.
8. **Reliability**: native launch, crash logs, battery/CPU, local storage migration, latency from prompt end to mic readiness, locale-specific quality, and any device-dependent limitations.
9. **Locked screen / screen off**:
   - **Android:** experimental opt-in since 2026-12-28 («Clase con pantalla apagada», off by default, requested by the owner on the V3 review branch).
     - A guided class can keep running with the screen off through the local module `mobile/modules/voicefirst-screen-off`: a private foreground service of type `microphone`, a persistent notification with «Detener», a wake lock limited to 2 h, and a headless JS task so React Native timers keep running.
     - The service records nothing. The on-device recognizer remains the only microphone user, and only during the learner's turns.
     - **Unverified on real devices.** To check: Android 13/14/15, lock and unlock, notification «Detener», calls, Bluetooth/headsets, battery, and whether the on-device recognizer accepts audio with the screen off.
   - **iOS:** experimental opt-in since 2026-12-28. The owner confirmed that hands-free use with the screen off is the main goal on both platforms.
     - `UIBackgroundModes` is limited to `["audio"]`; the privacy guard, the iOS introspection check and the simulator Info.plist check reject every other mode.
     - The Swift side of `voicefirst-screen-off` plays digital silence through an output-only `AVAudioEngine`, so the session stays alive between turns. It never touches the input node and records nothing.
     - The lock-screen and headset pause/stop/play-pause commands stop the class. An incoming call (audio interruption) ends it.
     - **Unverified on real devices.** In particular, expo-speech-recognition stops recognition when an audio route change happens while the app is not active. Check on an iPhone whether recognition starts and survives with the screen locked, with and without AirPods.


## Bloque 18: APK offline CI generado, aceptación física pendiente (2026-10-17)

**Evidencia de compilación:** GitHub Actions `Android offline internal candidate`, ejecución
https://github.com/Os-WHGo/VoiceFirst/actions/runs/39057479132, concluyó SUCCESS
en el commit `8a99325e33c2220d8da42d6e2e86cfd580f35ca4`.
El artefacto interno se conserva solo 3 días. Incluye JS/assets empaquetados y
firma de prueba temporal, no firma de producción. La compilación no demuestra
que TTS, ASR, importación de WAV ni clases funcionen en modo avión.

**La compilación debug del mismo commit falló** al resolver dependencias
Gradle/Kotlin/Java. El éxito release no invalida ese fallo. Antes de cambiar
dependencias, reproducir con logs completos y comprobar conectividad del runner.

### Procedimiento mínimo de aceptación de una lección (Android físico)

Registrar dispositivo, versión de Android, idioma de interfaz, idioma objetivo,
dialecto de reconocimiento, modelo ASR instalado y versión del APK. No guardar
grabaciones de menores ni datos personales en el informe.

1. Instalar el APK interno y abrirlo **sin Metro**. Registrar si inicia o se cierra.
2. Crear un perfil adulto de prueba, elegir par de idiomas y abrir una microlección.
3. Completar un ejercicio por texto y cerrar forzosamente la app. Reabrir y
   confirmar progreso, posición y preferencias conservadas.
4. Activar modo avión, reiniciar la aplicación y repetir el ejercicio. Registrar
   por separado: contenido local, persistencia, narración y reconocimiento.
5. Probar voz con un modelo ASR **ya instalado** para el dialecto exacto.
   Comprobar solicitud de permiso, resultado incierto, corrección manual y que
   ninguna transcripción de baja confianza puntúe automáticamente.
6. Repetir sin modelo local disponible o denegando el micrófono. La lección
   debe seguir siendo utilizable por texto, sin activar reconocimiento cloud.
7. Cambiar de actividad mientras escucha o responde; verificar que el micrófono
   se detiene y que un resultado tardío no modifica la puntuación.
8. Importar solo un WAV autorizado de prueba mediante el flujo existente.
   Comprobar hash, reproducción en modo avión y rechazo de archivo alterado.
9. Anotar resultados **PASS / FAIL / NO PROBADO**, pasos reproducibles y
   versión del artefacto. No declarar soporte offline completo por una sola
   prueba exitosa.

**Puerta de salida:** no denominar «beta offline validada» hasta completar
instalación real, persistencia, voz local, permisos, interrupciones y regresión
en al menos un Android físico. Para iOS hace falta una validación independiente.

## Known barriers
- Existe un APK Android interno compilado por GitHub Actions, pero no se ha instalado ni probado en un dispositivo físico; no existe IPA iOS verificado.
- No real curated recordings of the approximately 194 planned voice cues, no proven regional TTS voices, no high-accuracy accent assessment.
- No on-device audio input route bridge, user-facing model inventory, or Android foreground service verified.
- Full A1–C2 curriculum remains unfinished and children's launch requires legal/pedagogical/privacy review.

## Bloque 15: nuevas pruebas nativas obligatorias
- Importar en Android e iOS una carpeta real desde el sistema operativo; comprobar permisos temporales iOS y SAF en Android. Validar importador con WAV corruptos, duración cambiada sin alterar el hash autodeclarado, archivos ajenos y carpetas anidadas no permitidas. Un SHA-256 correcto pero controlado por un tercero **no autentica procedencia**.
- Verificar que `pack.json` no se sobrescribe, que staging residual no reemplaza material válido, que las narraciones funcionan desconectadas y que la pantalla de inventario inspecciona realmente los clips locales.
- En Android 13+ contrastar el resultado del listado `getSupportedLocales()` con descargas confirmadas para **cada dialecto**. En Android 12 y anteriores y en iOS no convertir información ausente en afirmación de soporte o instalación. `requiresOnDeviceRecognition:true` debe impedir la ruta cloud en cada caso.
- Comparar `expo config --type public` con `expo prebuild` o binario generado cuando sea autorizado. La verificación estática de CI actual **no** equivale a ejecutar plugins nativos, firmar o instalar APK/IPA.
- Confirmar audio del sistema tras interrumpir con llamadas, cambiar a segundo plano y apagar la pantalla. Ninguna reproducción/captura de fondo es característica habilitada en esta versión.

## Recovery assurance after CI lockfile milestone (2026-10-19)
- A failed pack restart must re-use precisely the journal's pack identifier, semantic version, SHA-256 and expected byte count. A replacement manifest must go through a separately designed, approved update path, not restart. Legacy journals with missing length stay readable for diagnosis but cannot be silently converted on retry.
- The recovery inspector has byte-backed deterministic tests using a real SHA-256 implementation, including same-length corruption, oversize, missing file, wrong journal, read failure, both staging and destination. No Android/iOS filesystem semantics are claimed from these simulations.
- GitHub CI `npm ci` is green on commit bc482e8 for core, Android Debug, Android Offline and lockfile validation. For a physical acceptance run, install the exact APK, interrupt copy/promotion/commit using developer-only injection, reboot/force close, and repeat integrity checks before reporting success. Existing installed material must never be overwritten automatically.

## 2026-10-19 · TOCTOU protection: physical validation required
- Promote and finalize only if the persisted journal still exactly matches the verified snapshot, including monotonic revision. Explicit recovery must reject a changed manifest after file inspection without deleting either destination or staging.
- Verify Android/iOS behavior when another runtime updates the journal while SHA-256 hashing runs, and when force-stopping between move and commit. These are still hardware acceptance tasks; CI mocks do not establish native atomicity.
