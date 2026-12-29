# Mumu Talk · Pulido V3 «Planeta MUMU» (10 pasos)

Rama de revisión: `claude/mumu-talk-v3-pulido`, creada a partir de `claude/mumu-talk-v3-planeta`. No se ha publicado ni fusionado nada: queda pendiente de la revisión de Oscar.

Punto de partida: la aplicación existente y la propuesta V3 aprobada (kit V3: componentes, fuentes Nunito Bold y DM Sans, iconos). No se ha rediseñado desde cero. El motor pedagógico, las funciones, las animaciones oficiales de MUMU y los sprites SkyViolet no cambian.

## Qué se hizo, paso a paso

| Paso | Cambio | Archivos principales |
|---|---|---|
| 1 · Jerarquía | **Hoy**: siguiente lección, avance real del nivel y acción principal, en ese orden. El avance es «Nivel A1 · 0 de 58 lecciones», calculado con el progreso guardado y sin métricas inventadas. Los totales del curso pasan a una línea secundaria. **Clase**: la frase es lo más grande. La instrucción queda secundaria y se quita el objetivo duplicado, que era idéntico al título de la cabecera. | `LearningSessionCourse.tsx` |
| 2 · Cuadrícula de 8 puntos | Márgenes de 24, separaciones de 8/16/24 y radios de 8/12/16. Alturas táctiles: botón principal 56, secundario y Detener 48, filas y pestañas 56. Ningún control mide menos de 44 px. | `mumu-talk-ui.tsx` y pantallas |
| 3 · Tipografía | Cuatro niveles: frase 40/48, título 28/34, cuerpo 16/24 y secundario 13/20 (Nunito Bold y DM Sans). El logotipo y la animación oficial de entrada conservan su tamaño aprobado. | `mumu-talk-ui.tsx` (`type`) |
| 4 · Escena protagonista | En bienvenida y Hoy, Planeta MUMU va de borde a borde, sin marco, y se funde con la página. MUMU queda dentro del paisaje, sin círculo ni tarjeta. La clase conserva el fondo limpio. | `PlanetScene` |
| 5 · Capas | Solo hay vidrio esmerilado en el panel de la lección, que sube sobre el pie del paisaje: 88 % blanco y desenfoque únicamente en web. Con baja estimulación, o con «reducir transparencia» del sistema, el panel es opaco con borde. Las notas laterales de la web dejan de ser tarjetas flotantes. | `GlassPanel`, `useGlass`, `App.tsx` |
| 6 · Luz ambiental | Paleta oscura «crepúsculo» con el mismo coral, celeste y violeta. El paisaje solo se oscurece con una capa encima y MUMU no se recolorea. Ajuste **Apariencia** (Como el sistema / Clara / Oscura) en los seis idiomas: se aplica al elegirlo o al abrir la app y nunca cambia solo a mitad de uso. No hay parpadeos ni degradados agresivos, y se respeta el movimiento reducido. | `mumu-talk-ui.tsx` (`applyScheme`, `themed`), `use-mumu-talk-prefs.ts`, `mumu-talk-ui-text.ts` |
| 7 · Color | El coral queda para las acciones. Los subrayados pasan a celeste y los avisos a ámbar. El estado de voz es una píldora con icono y texto. Correcta, corrección amable y pista llevan icono y etiqueta. | `VoiceStatus`, `messageCards` |
| 8 · Acciones | Una acción principal por estado: Reanudar, Escuchar la frase, Hablar, Comprobar o Continuar. «Continuar» pasa a secundario cuando la acción está en el cuerpo. «Más opciones» entra en la fila de controles. El comando de voz no aparece en web, donde no hay reconocimiento. «Detener voz y micrófono» sigue siempre visible. | `LearningSessionCourse.tsx` |
| 9 · Estados | Carga con indicador y texto. Respuesta dudosa con icono y borde celeste. Sin voz, corrección amable, pista, pausa y clase completada se distinguen por icono y texto. En la clase completada, «Sesión guardada» y «Volver a Hoy» quedan fijos abajo. | `LoadingLine`, `summaryScreen`, `App.tsx` |
| 10 · Revisión final | Capturas de todas las pantallas: antes y después, móvil y web, claro y oscuro, seis idiomas y movimiento reducido. Comprobación automática de controles táctiles y de errores de consola, tabla de contraste y `npm run check`. | — |

### Corrección funcional encontrada durante el pulido
En una actividad de elección sin voz disponible, la pantalla decía «Puedes continuar por texto», pero las opciones seguían bloqueadas porque esperaban haber oído la frase. Ahora, si la reproducción falla, se muestra la frase escrita y se desbloquean las opciones. El motor pedagógico no cambia: es solo la condición de la interfaz que decide cuándo se puede elegir.

## Comprobaciones

- **Controles táctiles**: 0 controles por debajo de 44 px en las 61 capturas móviles y las 61 web, en claro y en oscuro.
- **Errores de consola**: 0 en todos los recorridos.
- **Contraste (WCAG 2.x, texto normal ≥ 4,5:1)**: todas las parejas de tokens cumplen en los dos temas. El mínimo es el blanco sobre el coral de los botones, con 4,84:1. Tabla completa:

| Pareja | Claro | Oscuro |
|---|---|---|
| texto / fondo | 14,28 | 15,66 |
| texto secundario / fondo | 5,83 | 8,81 |
| blanco / coral del botón | 4,84 | 4,84 |
| coral de texto / superficie | 4,84 | 7,73 |
| Detener / superficie | 6,41 | 7,73 |
| correcto / fondo de correcto | 5,49 | 7,48 |
| aviso / fondo de aviso | 7,48 | 9,85 |
| celeste de texto / fondo celeste | 5,91 | 8,00 |
| texto desactivado / desactivado | 5,28 | 5,42 |

- **Seis idiomas de interfaz**: Hoy se capturó en español, inglés, francés, portugués, alemán e italiano. Los tres idiomas (hablado, meta e interfaz) siguen siendo independientes.
- **Prueba de los tres segundos**: es una revisión heurística propia, no un estudio con usuarios. En Hoy, lo primero que se ve es la lección y su botón; en clase, la frase y la única acción coral.
- `npm run check`: **978/978 pruebas superadas**, código de salida 0. El primer intento dio 23 fallos, todos del arnés de pruebas: dos simuladores no conocían la importación de tema que ahora usan `A0TextOrientation` y `VoicePractice`, y una prueba buscaba el orden literal de las preferencias por defecto. Se completaron los simuladores y se reordenó la línea de preferencias, sin tocar ninguna aserción.

## Límites honestos

- Las capturas «móvil» son la versión web a 390×844 en Chromium, no un teléfono real. No se ha probado en Android ni en iPhone físicos, ni con auriculares con cable o Bluetooth.
- La web no simula reconocimiento de voz. Los estados «MUMU habla», «Escuchando» y «Procesando» (mockups 06–08) están diseñados con su icono y su texto, pero solo pueden verse con voz y micrófono nativos. En web aparece el estado «Voz no disponible».
- El modo manos libres y la clase con pantalla apagada no han cambiado de lógica en este pulido. Siguen siendo experimentales y pendientes de prueba en dispositivo.
- El desenfoque del vidrio solo existe en web. En Android e iPhone el panel es translúcido sin desenfoque, para no añadir dependencias.
- No se añaden rachas, puntos, recompensas ni métricas nuevas.

## Capturas

Están en la carpeta de Drive del proyecto «Mumu_Talk_V3_Planeta_MUMU», subcarpeta `Pulido_V3_10_pasos`: una hoja por paso con antes y después, y las hojas finales de móvil (2), web (2), seis idiomas y tema oscuro (móvil y web).
