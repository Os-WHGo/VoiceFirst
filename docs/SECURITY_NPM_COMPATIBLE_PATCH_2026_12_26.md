# VoiceFirst B0 | Parche npm compatible dentro de Expo SDK 57 | 26-12-2026

Autor: Claude Code. Base: PR #26, `3362e09c6cea5d51808009c18ac72694fc0b8079`.
Rama: `claude/voicefirst-b0-continuation-20261226`. Sin merge a `main`, sin overrides,
sin `npm audit fix --force`, sin cambios de manifiestos (`package.json`, `mobile/package.json`,
`packages/core/package.json` idénticos).

## Por qué
El lockfile de `3362e09` no cambió desde el 14-11, pero la base de avisos de npm sí.
Con el mismo lockfile, `npm audit` (26-12-2026) da **8 hallazgos: 1 crítico, 2 altos,
4 moderados, 1 bajo**, frente a los 3 moderados registrados en el checkpoint del 14-11:

| Paquete | Severidad | Instalado | Origen |
|---|---|---|---|
| cross-spawn | crítica (inyección en Windows) | 7.0.6 | tooling Expo CLI |
| minimatch (anidado en glob 14) | alta | 11.0.4 | tooling Expo CLI/config |
| ws | alta (DoS por pong) | 7.5.13 / 8.22.1 | servidor de desarrollo RN/Metro |
| terser | moderada | 5.51.2 | minificador Metro |
| glob | moderada | 14.0.3 | tooling Expo |
| minimatch / @expo/fingerprint / expo | moderada | 10.2.6 / 0.20.15 | cadena ya conocida |
| node-forge | baja | 1.4.3 | tooling Expo CLI |

## Qué se hizo
Exactamente el procedimiento de `docs/SECURITY_SDK57_FINGERPRINT_REASSESSMENT_2026_11_13.md`:

```sh
npm update --workspace mobile --package-lock-only --ignore-scripts
```

Solo actualizaciones dentro de los rangos ya declarados (`expo ~57.0.0`, `react-native 0.86.3`).
Cambios principales: expo 57.0.32→57.0.34, @expo/cli 57.0.33→57.0.35,
@expo/fingerprint 0.20.15→0.20.17 (línea `sdk-57`), glob 14.0.3→14.0.9,
minimatch anidado 11.0.4→11.0.27, cross-spawn 7.0.6→7.1.2, ws 8.22.1→8.23.4 y 7.5.13→7.5.16,
terser 5.51.2→5.51.4, node-forge 1.4.3→1.4.5. React Native se mantiene en 0.86.3.
126 entradas del lockfile cambian; dos saltos mayores **transitivos** decididos por sus padres
oficiales (`xml2js`→`sax` 2.0.0, `regexpu-core`→`regjsparser` 1.0.2).

## Resultado
`scripts/expo57-security-trial.mjs before/after` (con `RUNNER_TEMP` local):
`delta {critical:-1, high:-2, moderate:-1, low:-1, total:-5}`, `regression:false`,
`clean:false`.

Quedan **3 moderados, 0 altos, 0 críticos**, todos de una sola raíz:
`@expo/fingerprint@0.20.17` exige `minimatch ^10.2.6`; la corrección requiere minimatch ≥ 11.0.8
(GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). Solo se elimina con un override (prohibido por la
política) o con un Expo posterior que lo arregle en origen. `npm audit` propone «expo 52.0.49»
como salto mayor hacia atrás: descartado.

Por tanto `npm-security-hard-gate` sigue `readyForMerge:false` y el inventario sigue en FAIL.
Este parche **no** concede ninguna excepción: reduce el riesgo real y deja el bloqueo honesto.

`check-security-audit-regression.mjs` falla **igual en el lockfile original** (identificadores
nuevos frente a la línea base histórica); este parche no lo empeora ni modifica la línea base.

## Procedencia y licencias
- `npm audit signatures`: 481/481 paquetes con firma de registro verificada; 143 con attestation.
- Todos los `resolved` apuntan a `registry.npmjs.org`. Ningún paquete nuevo con `hasInstallScript`.
- Paquete nuevo: `2g@1.0.1` (MIT), dependencia de `@expo/ws-tunnel` 2.0.1→2.1.2 (túnel de
  `expo start --tunnel`, solo desarrollo). Mantenedor `philpl`, que también figura entre los
  mantenedores de `@expo/ws-tunnel`; publicado con provenance SLSA v1. Requiere revisión humana
  normal, sin indicio de compromiso.
- Licencias: `graceful-fs` pasa de ISC a BlueOak-1.0.0 (permisiva, ya presente en 9 paquetes);
  salen 4 paquetes anidados duplicados. Sin licencias copyleft nuevas.

## Comprobaciones locales (Node 22.24.0, Linux)
- `npm ci --ignore-scripts` + `npm ls --all`: OK.
- `npm run check`: **882/882**.
- `npm run check:mobile`: 0 errores TypeScript.
- `npm run check:expo-config`: OK.
- `npm run check:mobile-bundle`: Metro Android e iOS exportados; ningún paquete con aviso
  aparece en los source maps del bundle JS.
- SHA-256 del lockfile candidato: `e70ad3ddcd65a970af4c487dbcca2fa72405a590a340f87e8d174fed582445eb`.

## No comprobado aquí
Compilación Kotlin Android y Swift iOS + arranque en Simulator: la ejecuta la CI nativa al
cambiar `package-lock.json` (gate `native-ci-change-gate.mjs`). No hay pruebas en teléfonos
físicos. No es un APK/IPA ni una publicación.

## Decisión pendiente (propietario / ChatGPT)
Revisar y, si procede, promover este lockfile en la cadena. El bloqueo restante de minimatch 10
se vuelve a evaluar cuando Expo publique una `@expo/fingerprint` de la línea `sdk-57` con
minimatch ≥ 11.0.8.
