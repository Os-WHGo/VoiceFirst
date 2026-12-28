# Mumu Talk V3 «Planeta MUMU»: implementación y diferencias

Rama de revisión: `claude/mumu-talk-v3-planeta` (parte de `claude/mumu-talk-skyviolet-redesign`, commit `948d0d6`). **Prototipo pendiente de revisión de Oscar: no se ha publicado ni fusionado.**

## Fuentes de diseño
- Carpeta oficial de entrega V3 (Drive): Kit_Claude, Mockups_Movil (32 pantallas de 390×844 más variantes de scroll), Mockups_Web (1440×900) y Referencias_Recortes.
- Leídos antes de editar: `DIRECCION_V3_PLANETA_MUMU.md`, `HISTORIA_PLANETA_MUMU.md`, `screen_specs.json`, `Sistema.png`, `Storyboard.png` y las vistas de ejemplo.
- Los ZIP originales no se copian al repositorio. Solo se incorporan los recursos necesarios para la app, en `mobile/assets/v3/`:
  - **Fuentes:** Nunito Bold y Regular, DM Sans Regular y Bold, en TTF locales. Licencia SIL OFL 1.1, con sus textos de licencia junto a las fuentes.
  - **Iconos:** 23 iconos PNG en 1x, 2x y 3x.
  - **Ilustraciones:** el fondo Planeta MUMU, convertido a JPG de 1400×787 (36 KB), y el logo histórico de Makers Unbound.

## Qué cambia
- **Sistema visual** (`mobile/mumu-talk-ui.tsx`):
  - Colores del kit: fondo #FBFCFE, texto #182941, coral #C84436, celeste #6EC6F0 / #47AADA y tonos de estado.
  - Tipografía Nunito Bold y DM Sans, con tamaños mínimos de toque de 44, 46, 48 y 52 px.
  - Componentes reutilizables: botones, chips, filas de lista, avisos, barra «Detener voz y micrófono», escena del planeta, cabeceras y estado de voz.
  - Las fuentes se cargan localmente con `expo-font` (MIT, módulo oficial de Expo que ya estaba instalado como dependencia transitiva).
- **Inicio** (`MumuTalkIntro.tsx`): transición local de 2,4 s según el storyboard.
  - Logo MU sobre azul marino, después la banda del planeta con MUMU, después MUMU saludando con «Mumu Talk · by Makers Unbound», y finalmente la bienvenida.
  - No usa video. Se puede saltar tocando cualquier punto o con «Saltar».
  - Con movimiento reducido muestra un fotograma fijo durante 1,2 s.
  - Se superpone a la app ya montada, así que no retrasa la carga del motor.
  - Se puede desactivar en Ajustes.
- **Bienvenida** (3 pasos): MUMU en el planeta, los tres selectores de idioma independientes y las preferencias de ritmo y estímulos. El último paso incluye el acceso para instalar narraciones.
- **Hoy:** escena Planeta MUMU, siguiente lección real del curso, «Empezar sesión» o «Reanudar», lecciones y repasos, interruptor de guía de voz, «Escuchar ejemplo» y resumen.
- **Curso:** niveles A1–C2 plegables, unidades y lecciones con estado en texto e icono (completada, disponible o bloqueada) y «Ver las N lecciones».
- **Clase** (pantalla completa, sin planeta):
  - Cabecera con lección, paso y progreso; MUMU sin círculo; estado de voz con punto de color y texto.
  - Tarjeta de frase «Escucha en {idioma}», avisos de micrófono cerrado y de pronunciación no evaluada.
  - Barra fija con Repetir, Más lento, Pausar/Reanudar, Más opciones, Comando de voz, Continuar y Detener.
  - En pausa, el botón principal pasa a «Reanudar».
- **Paneles de la clase:**
  - Más opciones: acciones existentes más «Más rápido» y «Solo escuchar», que antes solo existían por voz y ahora tienen equivalente táctil.
  - Qué puedo decir: solo comandos que la clase acepta, en el idioma que el usuario habla. Cada frase se verifica con `parseVoiceCommand`.
  - Terminar y guardar.
- **Resumen:** MUMU de despedida, «Lo que practicaste», escuchar el resumen y aviso MCER/certificación.
- **Practicar:** lista con iconos y subpantallas para Diálogo guiado, Situaciones, Pragmática, Regiones, Laboratorio A0 y Recursos. Los componentes de práctica existentes pasan a la paleta clara y a las fuentes V3 sin cambiar su lógica.
- **Ajustes:** grupos Idiomas / Preferencias / Voces y modelos locales / Avisos y subpantallas de Idiomas, Preferencias (con animación de inicio y «Ver bienvenida otra vez»), Voces y narraciones, Modelos locales y Acerca de.
- **Web (≥ 840 px):**
  - Riel lateral de 234 px con navegación, curso actual y botón de detener.
  - Barra superior con BETA PRIVADA y columna lateral de avisos.
  - En la clase, columna de controles de 370 px.
- **Textos:** todos los nuevos están en los seis idiomas de interfaz, en `packages/core/src/mumu-talk-ui-text.ts`, y las pruebas comprueban que existen en todos.

## Lo que se conserva
- Motor pedagógico, datos, lecciones, progreso, repasos, preferencias, narraciones y modelos locales sin cambios de lógica.
- Los tres idiomas (hablado, de aprendizaje y de la app) siguen siendo campos independientes.
- Detener voz y micrófono está siempre visible: barra fija en el móvil, riel en la web y barra en clase.
- Avisos de voz sintética, pronunciación no evaluada y ausencia de certificación MCER.
- **Web sin reconocimiento:** `getRecognizer()` devuelve `null` en web, porque el reconocimiento del navegador puede enviar el audio a un servidor y no es local. La app lo dice y ofrece texto y botones. No se simula reconocimiento.

## Decisiones
- **MUMU:** los sprites del kit son idénticos byte a byte a la biblioteca clásica (`mobile/assets/mumu/light`), así que V3 usa esa biblioteca. SkyViolet queda como candidata desactivada (`USE_SKYVIOLET_CANDIDATE = false` en `MumuTutor.tsx`).
- **Planeta MUMU** solo aparece en bienvenida, Hoy e inicio, nunca en clase.

## Diferencias conocidas con los mockups
Corregido el 28-12-2026:
- Los pasos 2 y 3 de la bienvenida usan la cabecera del mockup: «Volver», título centrado y BETA.
- «Qué puedo decir» muestra las frases con mayúscula inicial. El analizador sigue aceptando mayúsculas y minúsculas.
- Diálogo guiado: la pregunta va en grande y los botones son blancos, a todo el ancho y en negrita. El tema y el nivel van en la línea superior, como en el mockup.
- Laboratorio A0: casillas 1–6 en una fila, contexto y consigna en grande, y opciones como botones blancos centrados. La orientación A0 pasa debajo.
- Pragmática y Regiones usan el botón coral principal.
- La guía de voz en Hoy muestra un subtítulo corto («Solo con la app abierta» o «También con la pantalla apagada») y el aviso completo detrás de «Más información».

Siguen distintos, a propósito:
- Los títulos de lección aparecen en el idioma que el usuario habla, como el resto de explicaciones, y no siempre en español como en el mockup.
- No se añadió la nota del mockup de Practicar («Algunas prácticas están disponibles solo en español actualmente») porque ya no describe el estado real.
- El aviso de baja estimulación y los avisos de privacidad del Diálogo y del Laboratorio A0 se conservan, aunque el mockup no los muestra.
- En la web, el texto grande no se pudo emular. Los textos usan tamaños escalables y deben verificarse en un teléfono con texto grande.

## Verificación realizada
- `npm run check`: 964/964 pruebas, comprobación de tipos móvil y paquetes Android/iOS de Metro exportados. No es un instalable nativo.
- Capturas web con Playwright a 390×844 y 1440×900 recorriendo:
  - intro, intro con movimiento reducido y bienvenida en sus 3 pasos;
  - Hoy, Curso, Practicar y sus 6 subpantallas, Ajustes y sus 5 subpantallas;
  - clase, Más opciones, Qué puedo decir, pausa, terminar y resumen;
  - Hoy en los seis idiomas de interfaz.
- Sin errores de consola y ningún control táctil por debajo de 44 px.
- **No verificado:** dispositivos Android/iOS reales, Bluetooth, auriculares, manos libres, lector de pantalla real y texto grande del sistema. No se afirma compatibilidad sin esas pruebas.

## Clase manos libres con pantalla apagada (Android y iPhone, experimental, 28-12-2026)
**Por qué antes no funcionaba.** No era un fallo: estaba bloqueado a propósito por privacidad.
- Al apagarse la pantalla, la app pasa a segundo plano y el código detenía la voz y el micrófono y pausaba la clase.
- Además, Android pausa los temporizadores de React Native en segundo plano.
- La configuración no declaraba ningún servicio en primer plano.

**Qué se añade.**
- Opción en **Ajustes → Cómo prefieres aprender → Clase con pantalla apagada**, desactivada por defecto, con la explicación de consentimiento al lado.
- Solo funciona si la activas **y** hay una clase activa con la guía de voz encendida, iniciada con la app visible.
- **Módulo nativo `mobile/modules/voicefirst-screen-off`** (solo Android):
  - servicio privado en primer plano de tipo micrófono;
  - notificación fija con «Detener»;
  - bloqueo de suspensión limitado a 2 horas;
  - tarea headless para que sigan funcionando los temporizadores de la guía.
- **Privacidad:** el servicio no graba ni guarda audio. El micrófono solo lo usa el reconocimiento local en tus turnos.
- **Cuándo se detiene:** con «Detener» (notificación o app), al terminar o pausar la clase, al desactivar la guía o al cerrar la app.
- Pruebas: `packages/core/test/screen-off-class.test.mjs`.

**iPhone (añadido a petición de Oscar: el uso principal es manos libres con la pantalla apagada).**
- **Modo de fondo:** la app declara solo el modo de fondo `audio` de iOS; cualquier otro modo lo rechazan las comprobaciones.
- **Cómo sigue viva:** mientras la clase está activa, el módulo Swift reproduce silencio digital, sin usar el micrófono, para que iOS no suspenda la app entre una frase de MUMU y tu turno.
- **Cómo se detiene:** con el control de reproducción de la pantalla bloqueada o con la pausa de los audífonos. Una llamada termina la clase.

**Pendiente.**
- **Android:** prueba en un teléfono real. No está verificado que el reconocimiento local del sistema acepte audio con la pantalla apagada en todas las versiones.
- **iPhone:** prueba en un dispositivo real, que requiere una cuenta de desarrollador de Apple o TestFlight. La librería de reconocimiento corta la escucha si cambia la ruta de audio con la app en segundo plano (por ejemplo, al conectar o desconectar audífonos); hay que comprobar si también ocurre al empezar a escuchar con la pantalla bloqueada.
