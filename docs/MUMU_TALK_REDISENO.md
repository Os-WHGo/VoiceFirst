# Mumu Talk, by Makers Unbound: rediseño y biblioteca SkyViolet (27-12-2026)

Rama: `claude/mumu-talk-skyviolet-redesign`, creada desde `claude/voicefirst-mumu-tutor-20261227` (`ae3c18b`). Es un prototipo para revisión: no está fusionado ni publicado.

## 1. Fuentes usadas y fuentes que faltaron

- **Usadas:** el repositorio, el informe UI/UX (sección 7, distribución de funciones), la carpeta SkyViolet de Drive (4 láminas) y el logo histórico de Makers Unbound que está en Drive.
- **No llegaron a la sesión:** `Mumu_Talk_Entrega_V1.zip`, `Mumu_Talk_Mockups_V1.pdf` y `Mumu_Talk_SkyViolet_Pipeline_Claude.zip`. No estaban en el disco ni en Drive. Por eso:
  - Las pantallas siguen la estructura del informe UI/UX y el encargo escrito, **no los 32 mockups**. Falta compararlas con el PDF.
  - **No se conoce la tipografía exacta.** Todo el texto usa la fuente del sistema mediante un único ajuste (`font.family` en `mobile/mumu-talk-ui.tsx`). Para cambiarla basta con el archivo de la fuente y una licencia que permita incluirla en la app. No se usan fuentes remotas.
  - El `skyviolet_prepare.py` del ZIP no estaba disponible. Se escribió `scripts/mumu/skyviolet_prepare.py`, con la misma línea de órdenes (`--src --out --anchors [--map]`).

## 2. Biblioteca facial SkyViolet (candidata)

- **Orden:**
  ```
  python3 scripts/mumu/skyviolet_prepare.py --src <láminas> --out build/mumu-skyviolet-candidate --anchors docs/mumu-skyviolet/anchors_skyviolet.json --map data/mumu/mumu-face-map.json
  ```
- **Resultado** (`docs/mumu-skyviolet/qa.json`, `pass: true`):
  - 82 PNG en total: las 40 caras de las láminas más la cara maestra, cada una en versión clara y oscura (la versión oscura lleva borde crema de 3 px).
  - 24 capas.
  - Todo es RGBA de 384×384.
  - El ancla de la nariz queda en (192,196) y se mide en cada recorte.
- **Recorte:** cada personaje tiene su propia caja calibrada. No se divide la lámina en una retícula uniforme, porque eso cortaba cuerpos que invaden la fila vecina.
- **Colores:** no se recolorea ni se rediseña a MUMU. Cobertura de la paleta en la cara maestra:
  - celeste 21,7 %
  - morado 17,0 %
  - crema 15,4 %
  - rubor 13,4 %
  - contorno 17,2 %
  - naranja residual 0 %
- **Correcciones a defectos del arte original:**
  - EYE01–04: el iris derecho (lado del gato) venía azul. Se devolvió al color ámbar de EYE00. Los brillos se conservan.
  - EYE03: además, la esclerótica amarilla se neutralizó a blanco.
  - EXP01–15: se aplicó un fundido inferior de 16 px.
- **Defectos que quedan en el arte original:**
  - EXP01–15 tienen el busto cortado en la lámina.
  - Todas las expresiones se ampliaron entre ×1,49 y ×1,65 y se ven algo blandas.
  - MOU07 (dientes sobre el labio, visema F/V) es pequeña, pero es coherente.
  - Mejoraría con láminas de mayor resolución.
- **En la app:** 70 imágenes en `mobile/assets/mumu-skyviolet/` (1,3 MB) y su índice `mobile/mumu-sources-skyviolet.ts`. MUMU usa esta biblioteca si su manifiesto es válido.
- **Biblioteca anterior:** se conserva intacta (`mobile/assets/mumu/`) y es la alternativa automática. Para volver a ella basta con cambiar una constante en `mobile/MumuTutor.tsx`.

## 3. Rediseño

### Qué se implementó

| Pantalla | Contenido | Funciones del motor que usa (ya existían) |
|---|---|---|
| Animación de inicio (≈2,6 s) | Logo original de Makers Unbound → MUMU SkyViolet → «Mumu Talk / by Makers Unbound». Se salta con un toque. Con «reducir movimiento» se muestra una portada fija. Se puede desactivar en Ajustes. | Solo `Animated` de React Native e imágenes locales. Sin vídeo ni servicios externos. |
| Bienvenida en 3 pasos | 1) MUMU saluda y hay un «Escuchar ejemplo». 2) Los tres idiomas separados. 3) Preferencias. Incluye «Ajustar después» y «Empiezas en A1». | `useLanguageProfile`, `LearningAdjustments`, `expo-speech`. |
| Hoy | MUMU, empezar o reanudar, guía de voz, progreso X/283, repasos pendientes, última sesión, comando de voz si hay una clase en pausa. | `useLearningSession`, `dueObjectiveReviews`, `summarizeSession`. |
| Curso | Acordeón nivel → unidad → lección, con lecciones completadas, disponibles y bloqueadas. | `courseUnits`, `courseLessonStatus`, `start-lesson`. |
| Clase a pantalla completa | Barra superior con ✕ (confirma: Terminar y guardar / Pausar y salir / Seguir), progreso y «n / total». Al centro, MUMU con todos sus estados, la instrucción y la frase u opciones. Abajo, fijos: micrófono grande, Repetir, Más lento, Continuar, Comando de voz, «Más opciones» y «Detener voz y micrófono». | Los mismos eventos de sesión, la confirmación de respuestas dudosas y la de opciones propuestas por voz. |
| Más opciones | Escuchar instrucciones, Pista, Saltar, Pedir correcciones, Pausar, Ayuda fonética, Guía de voz. | Ya existían. |
| Resumen | MUMU se despide, resumen, «Escuchar resumen», «Volver a Hoy». | `summarizeSession`. |
| Practicar | Situaciones por nivel, diálogo guiado y enfoque, «Entender lo que se quiere decir», variantes regionales, laboratorio A0, recursos gratuitos. | Las prácticas existentes, sin cambios. |
| Ajustes | Los tres idiomas, preferencias, voces y narraciones, modelos de voz locales, animación de inicio, volver a ver la bienvenida, acerca de y avisos legales. | Ya existían. |

### Qué es nuevo y cómo se conecta con el motor

Solo hay propuestas de interfaz. No se inventó ninguna función de aprendizaje.

- **Navegación por pestañas:** se hace con estado de React. No se añadió ninguna librería de navegación, así que no hubo que auditar licencias.
- **Una sola sesión en toda la app:** el curso es una única instancia de `LearningSessionCourse` que sigue montada y dibuja Hoy, Curso, la clase y los modelos según la prop `screen`. Por eso hay una sola sesión, un solo narrador y un solo par de micrófonos.
- **Prácticas:** se ocultan, pero no se desmontan, para que no pierdan su estado.
- **Preferencias nuevas** (`mumutalk.ui-prefs.v1`, en el dispositivo): si la bienvenida ya se vio y si la animación de inicio está activada. No tocan el progreso, SQLite ni FSRS.
- **Textos nuevos en seis idiomas:** `packages/core/src/mumu-talk-ui-text.ts`, con su prueba. Son borradores originales que necesitan revisión nativa.
- **Botón «Detener voz y micrófono»:** está siempre visible en la cabecera, en la clase y en el resumen. Detiene la voz de la app y, mediante `stopSignal`, el narrador y los micrófonos del curso.

### Reglas de voz que se mantienen

- Durante la narración el micrófono no escucha: la guía habla primero y abre el micrófono después.
- Las respuestas dudosas por voz se confirman, ya sea con una orden explícita o en pantalla.
- Siguen existiendo el teclado, los botones equivalentes, la baja estimulación y el aviso de micrófono Bluetooth o de lentes sin verificar.
- Todos los botones miden 44 px o más. Una auditoría automática en la vista web no encontró ninguno más pequeño.

### Nombre

- En la app se ve «Mumu Talk» y «by Makers Unbound».
- `app.json` dice «Mumu Talk (prototipo)», y los textos de permisos usan «Mumu Talk».
- No cambian el slug, el esquema, el bundle ID ni el paquete (`com.oswhgo.voicefirst`), para no romper instalaciones ni CI.

## 4. Validaciones reales

- `npm run check` (pruebas del núcleo y de la app con adaptadores simulados), `check:mobile` (TypeScript) y `check:mobile-bundle`: ver el resultado en la descripción del commit.
- **Exportación web de Expo y Playwright** (390×844, solo para capturas):
  - recorrido de inicio → bienvenida 1, 2 y 3 → Hoy → Curso → Practicar → Ajustes → clase → Más opciones → actividad con respuesta → cerrar → resumen → Hoy;
  - la interfaz en los seis idiomas;
  - la animación con movimiento reducido.
  - Sin errores de página ni de consola.
- **Pruebas actualizadas:** las que leen el código fuente buscan ahora los selectores de idioma en `WelcomeFlow.tsx`. El arnés de la sesión conoce `ScrollView`, `Modal` y los ajustes de diseño. Las comprobaciones de comportamiento no cambiaron.

## 5. Sin probar o pendiente

- **No se probó en dispositivos reales:** Android físico, iPhone, auriculares con cable, Bluetooth ni manos libres. No se afirma compatibilidad con ninguno.
- **La vista web no es la app:** no usa SQLite, micrófono ni voces del sistema.
- **Falta comparar con los mockups:** los 32 mockups y la tipografía exacta (falta el PDF).
- **Falta revisión nativa** de los textos nuevos en los seis idiomas.
- **El logo completo es de baja resolución** (305×334 en Drive). Conviene un original vectorial o de mayor tamaño.
- **Falta una APK** de esta rama para probarla en el teléfono.

## 6. Archivos generados o modificados

- **Biblioteca:**
  - `scripts/mumu/mumu_sprites.py` (cajas calibradas y ancla de la nariz)
  - `scripts/mumu/skyviolet_prepare.py`
  - `scripts/mumu/export_app_assets.py`
  - `mobile/assets/mumu-skyviolet/`
  - `mobile/mumu-sources-skyviolet.ts`
  - `docs/mumu-skyviolet/` (control de calidad, anclas y vistas previas)
- **Marca:** `mobile/assets/brand/makers-unbound-logo-white.png` y `makers-unbound-mark-white.png`.
- **Interfaz:**
  - `mobile/App.tsx`
  - `mobile/LearningSessionCourse.tsx`
  - `mobile/MumuTutor.tsx`
  - `mobile/MumuTalkIntro.tsx`
  - `mobile/WelcomeFlow.tsx`
  - `mobile/mumu-talk-ui.tsx`
  - `mobile/use-mumu-talk-prefs.ts`
  - `mobile/app.json`
- **Núcleo:** `packages/core/src/mumu-talk-ui-text.ts` y su prueba `packages/core/test/mumu-talk-ui-text.test.mjs`.
