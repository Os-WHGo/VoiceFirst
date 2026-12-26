# Malla curricular VoiceFirst v1 · A1 completo (26-12-2026)

Responsable: Claude Code, único desarrollador e incluido el currículo desde el 26-12-2026 ([GOVERNANCE_2026_12_26.md](GOVERNANCE_2026_12_26.md)).
Rama: `claude/voicefirst-curriculum-a1-20261226`.

## Qué cambia

- **A1 jugable completo en los seis idiomas** (en-CA, fr-CA, es, pt-BR, de, it): pasa de 14 a **58 lecciones por idioma** (348 en total), en **11 unidades** comunicativas.
  - Son 44 lecciones nuevas por idioma más las 14 históricas (1 A0 + 13 A1).
  - Los identificadores y textos históricos no cambian.
- Cada lección mantiene los 4 pasos del motor actual (escuchar, repetir, recordar, comprobar) sobre una función comunicativa, con:
  - 2 frases modelo;
  - variantes aceptadas (género, registro tú/usted, regionalismos);
  - patrones con hueco `{name}` para datos personales (1–3 palabras, nunca se guardan).
- La app agrupa la biblioteca de lecciones por unidad y muestra el avance (`hechas/total`) de cada una.
- El orden de desbloqueo sigue la malla. Cada lección exige la anterior.

### El progreso guardado sigue siendo válido

El progreso guardado con el orden antiguo de 14 lecciones se sigue cargando: una lección completada es válida si cumple su prerrequisito actual **o** el histórico. Una lección completada siempre se puede repasar.

## Las 11 unidades A1 (código: `packages/core/src/curriculum-map.ts`)

| Unidad | Lecciones (tema) |
|---|---|
| Primer contacto | saludo, presentarse, encantado, ¿cómo estás?, ¿de dónde eres?, gracias, despedirse |
| Comunicarse | aclarar, más despacio, no entiendo, ¿cómo se dice?, ¿qué significa?, hablo un poco |
| Sobre mí | dónde vivo, dónde trabajo, familia, gustos |
| Tiempo y horarios | ¿qué hora es?, ¿qué día es?, horarios, quedar a una hora |
| Comida | agua, pedir café, menú, vegetariano, alergia, la cuenta |
| Compras | busco…, precio, talla, solo miro, pago, eso es todo |
| Moverse | direcciones, ¿está lejos?, baño, transporte, boleto, ¿dónde me bajo? |
| Vida diaria | rutina, clima, cansancio, fin de semana |
| Trabajo | pedir ayuda, trabajo, reunión, llegar tarde, terminé |
| Salud | me siento mal, dolor, farmacia, médico, emergencia |
| Vida social | invitar, aceptar, rechazar, disculparse, cumpleaños |

`a1BlueprintCoverage` relaciona las 8 familias A1 del plan editorial anterior (`learning-paths.ts`) con estas unidades.

## Revisión lingüística

- **Fuentes:** el texto es original de VoiceFirst. No se reutiliza contenido de competidores.
- **Revisores:**
  - se hizo una revisión por idioma con seis agentes de IA que actuaron como profesores nativos (en-CA, fr-CA de Quebec, es neutro con alternativas de España y Latinoamérica, pt-BR, de-DE, it-IT);
  - se reescribieron 28 frases modelo poco naturales y se ajustaron objetivos y títulos;
  - las 44 lecciones nuevas suman ahora 606 variantes aceptadas y 164 patrones en los seis idiomas (`a1-review-variants.ts`);
  - las frases modelo sustituidas siguen aceptadas.
- **Duplicados:** las variantes que se normalizan igual que un modelo se descartan automáticamente.

### Límites que se mantienen

- **No es una revisión humana nativa.** Antes de publicar debe revisarlo un profesor nativo por idioma.
- **Coincidencias aceptadas:** "Salut"/"Ciao" son a la vez saludo y despedida. Es intencional y correcto.
- **Respuestas que coinciden con comandos de voz:**
  - casos: "I do not understand", "Je ne comprends pas", "Mais devagar, por favor" y "Langsamer, bitte";
  - motor: compara primero con la respuesta esperada (`transcriptToSessionEvent`);
  - app: los comandos usan otro micrófono.
- **Hallazgos pendientes en el normalizador** (no se tocaron en esta rama):
  - "3 h" no se reconoce como "trois heures";
  - "gehts" y "wärs" sin apóstrofo: se añadieron como variantes explícitas.

## Voz

- Una grabación sirve para todas las pistas con el mismo texto (`recordingForCue`). Las 4 pistas de una lección comparten frase.
- El generador sintético crea un solo clip por texto distinto, unos 85 por idioma (58 lecciones + diálogos), por debajo del límite de 200 clips por paquete.
- La cobertura se cuenta por textos distintos (`voicePackTextCoverage`).

## A2–C2 (planificado, no jugable)

Sigue el plan de `curriculumUnitBlueprint` en `learning-paths.ts`:

| Niveles | Unidades por nivel |
|---|---|
| A2, B1, B2 | 8 unidades temáticas (vida diaria, trabajo, salud, viajes, servicios, relaciones, opinión, problemas) |
| C1–C2 | Matiz, registro, argumentación y mediación |

Los borradores editoriales existentes (en-CA/fr-CA/es) no se publican hasta que tengan revisión. El siguiente paso es aplicar el mismo formato a A2 en los seis idiomas.

## Lo que no se afirma

- No es un curso certificado MCER/CEFR. Los descriptores A1 son solo una referencia de diseño.
- No es una revisión de profesores nativos humanos.
- No hay pruebas en dispositivo físico de esta versión. Hay APK de prueba interna.
- Una transcripción no prueba un error de pronunciación.
