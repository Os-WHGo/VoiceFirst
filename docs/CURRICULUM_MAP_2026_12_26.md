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

## A2 jugable (rama `claude/voicefirst-curriculum-a2-20261226`)

- **40 lecciones A2 por idioma** (240 en total) en 8 unidades, una por cada familia A2 del plan (`a2BlueprintCoverage`). El curso jugable pasa a **98 lecciones por idioma**. A2 empieza justo después de la última lección A1 y la requiere.
- Unidades:

| Unidad | Lecciones (tema) |
|---|---|
| Experiencias pasadas | el fin de semana pasado, ayer, ¿has estado en…?, de niño, un viaje |
| Planes e invitaciones | ¿qué haces esta noche?, voy a…, proponer, cambiar el plan, confirmar |
| Vivienda y servicios | alquilar, algo roto, cuenta bancaria, correos, peluquería |
| Salud y bienestar | pedir cita, desde cuándo, cómo tomar un medicamento, ya estoy mejor, ejercicio |
| Trabajo y estudios | experiencia laboral, inscribirse en un curso, plazo, qué hago en el trabajo, día libre |
| Problemas de viaje | maleta perdida, perdí el tren, problema en la habitación, me perdí, reembolso |
| Opiniones y preferencias | prefiero, creo que, estoy de acuerdo, no estoy de acuerdo con cortesía, recomendar |
| Contar lo cotidiano | qué pasó, primero/después, reaccionar a una noticia, antes y ahora, describir a alguien |

- **Cómo se escribió:**
  - objetivos en seis idiomas y guía de autor por tema (`a2-topics.ts`);
  - frases de seis agentes de IA autores nativos, uno por idioma (`a2/<idioma>.ts`);
  - en total suman unas 1.240 variantes aceptadas y 151 patrones `{name}`.
- **Calidad:** las pruebas automáticas (`a2-course.test.mjs`) comprueban que:
  - no hay dígitos;
  - no hay respuestas duplicadas dentro de una lección, entre lecciones ni contra A1;
  - todas las respuestas son aceptadas por el evaluador real.
- **Voz:** unos 125 textos distintos por idioma, por debajo del límite de 200 clips.
- **Revisión pendiente:** los agentes marcaron frases dudosas para la revisión humana. Ejemplos:
  - términos de Quebec ("c’est correct", "Ça te tente");
  - registros coloquiales ("dopo mangiato", "Teve um acidente");
  - grafías del ASR alemán ("Dienstag Vormittag", "frei nehmen" añadidas como variantes).

## B1 jugable (rama `claude/voicefirst-curriculum-b1-20261226`)

- **40 lecciones B1 por idioma** (240 en total) en 8 unidades, una por cada familia B1 del plan (`b1BlueprintCoverage`). El curso jugable pasa a **138 lecciones por idioma**. B1 empieza justo después de la última lección A2 y la requiere.

| Unidad | Lecciones (tema) |
|---|---|
| Contar historias | empezar una anécdota, qué estabas haciendo, ya había pasado, cómo me sentí, terminar la historia |
| Explicar opiniones | por qué, ventajas y desventajas, depende, cambié de opinión, convencer |
| Trabajar en equipo | proponer una idea, repartir tareas, informar del avance, pedir opinión, resolver un desacuerdo |
| Medios y cultura | recomendar una película, de qué trata un libro, una noticia, gustos musicales, diferencia cultural |
| Cuando algo sale mal | queja, denunciar un robo, pedido equivocado, explicar un retraso, pedir otra opción |
| Metas y deseos | metas, progreso en un idioma, si pudiera…, me habría gustado…, dar un consejo |
| Comunidad y sociedad | voluntariado, problema del barrio, medio ambiente, evento local, servicio público |
| Conversaciones más largas | pregunta de seguimiento, interrumpir con cortesía, lo que quiero decir, de acuerdo en parte, despedirse |

- **Contenido:**
  - objetivos en seis idiomas (`b1-topics.ts`);
  - frases de seis agentes de IA autores nativos (`b1/<idioma>.ts`);
  - 1.213 variantes aceptadas y 114 patrones;
  - las mismas pruebas automáticas que A2 (`b1-course.test.mjs`).
- **Voz:** unos 165 textos distintos por idioma, por debajo del límite de 200 clips. Para B2 hará falta ampliar ese límite.
- **Revisión pendiente:**
  - modismos peninsulares aceptados como variantes ("¿te apuntas?", "no me va mucho");
  - formas de Quebec sin "ne" aceptadas como variantes;
  - "roubo" frente a "furto";
  - adaptaciones culturales: en Canadá y Quebec se cena antes; en Alemania se tramita el Personalausweis y no se renueva la tarjeta sanitaria.

## B2 jugable (rama `claude/voicefirst-curriculum-b2-20261226`)

- **40 lecciones B2 por idioma** (240 en total) en 8 unidades, una por familia B2 del plan (`b2BlueprintCoverage`). El curso jugable pasa a **178 lecciones por idioma**, de A1 a B2, encadenadas.
- **Adaptación a una app de voz:** "lectura crítica" se practica como *hablar de lo que se ha leído* y "escritura extensa" como *mensajes formales largos hablados* (buzón de voz, llamada formal).

| Unidad | Lecciones |
|---|---|
| Argumentar con datos | respaldar una afirmación, ejemplo, anticipar objeción, conclusión, causa y efecto |
| Instrucciones complejas | proceso paso a paso, advertencia, problema técnico, comprobar que se entendió, condiciones |
| Comunicación profesional | petición formal, presentar resultados, objeción de un cliente, delegar, seguimiento |
| Temas abstractos | hipótesis sobre el pasado, suposiciones, valores, sopesar ideas, generalizar con cuidado |
| Negociar | oferta, contraoferta, término medio, aceptar con condición, cerrar el acuerdo |
| Hablar de lo que lees | resumir, citar la fuente, dudar de la fiabilidad, argumento principal, postura del autor |
| Mensajes formales largos | abrir, estructurar, cerrar, solicitar información, disculpa formal |
| Debatir | tomar la palabra, conceder, rebatir, pedir que aclaren, resumir el debate |

- **Contenido:** 1.188 variantes aceptadas y 35 patrones. En "abrir un mensaje formal" el nombre del alumno va en un patrón `{name}`, nunca en el modelo.
- **Voz:** unos 205 textos distintos por idioma. El límite de clips por paquete sube de 200 a 400; el tope de 128 MiB no cambia.
- **Rendimiento:** cada turno de voz recalculaba el SHA-256 de todo el catálogo, unos 130 ms en escritorio con 178 lecciones. Ahora el resultado se guarda por catálogo y cada turno tarda menos de 1 ms.
- **Revisión pendiente:**
  - registro formal o coloquial ("runtergehen", "haben wir einen Deal", "não para em pé", "affare fatto");
  - "le llamo" (es-ES);
  - "vous marquez un point" (fr-CA);
  - "The data clearly support/supports" (se aceptan las dos).

## C1 jugable (rama `claude/voicefirst-curriculum-c1-20261226`)

- **40 lecciones C1 por idioma** en 8 unidades, una por familia C1 del plan (`c1BlueprintCoverage`). El curso pasa a **218 lecciones por idioma**, de A1 a C1.

| Unidad | Lecciones |
|---|---|
| Matiz y registro | suavizar una crítica, subir el registro, afirmar con cautela, rechazar con tacto, eufemismo |
| Lo que no se dice | leer entre líneas, insinuar, ironía, desacuerdo indirecto, expectativa implícita |
| Argumentación académica | tesis, límites del argumento, matizar datos, perspectiva teórica, lo que aún no se sabe |
| Presentaciones profesionales | abrir, guiar al público, pregunta difícil, recalcar, cerrar |
| Analizar textos | tono, sesgo, comparar perspectivas, evaluar un argumento, subtexto |
| Comunicación intercultural | malentendido, adaptarse al público, reparar una ofensa, explicar una costumbre, puntos en común |
| Síntesis compleja | sintetizar opiniones, conciliar datos, resumir un tema complejo, sopesar, recomendar |
| Precisión y estilo | palabra exacta, reformular, aclarar ambigüedad, descripción viva, versión concisa |

- **Revisión pendiente:**
  - formas de "vosotros" en los modelos es-ES, con variantes en "ustedes";
  - "macht Sinn" (de), aceptado solo como variante;
  - concordancia en femenino de cortesía con Lei (it);
  - patrones de lugar "Au/En {name}" (fr) y "Em/No/Na {name}" (pt).

## C2 jugable (misma rama)

- **40 lecciones C2 por idioma** en 8 unidades, una por familia C2 del plan (`c2BlueprintCoverage`). **La malla A1–C2 está completa en los seis idiomas: 258 lecciones por idioma** (A0 de inicio, A1 57, A2 40, B1 40, B2 40, C1 40 y C2 40), encadenadas.

| Unidad | Lecciones |
|---|---|
| Lenguaje idiomático | modismo en contexto, juego de palabras, refrán con giro, soltura coloquial, frase hecha |
| Implicaciones sutiles | doble sentido, advertencia velada, elogio que es crítica, vaguedad estratégica, pregunta tendenciosa |
| Discurso especializado | lo técnico en palabras sencillas, definir un término, precisión jurídica, explicación médica, lenguaje de políticas |
| Muchas fuentes, una visión | contrastar fuentes, mapa de un debate, resolver una contradicción, en qué coinciden, atribuir con precisión |
| Dominio retórico | pregunta retórica, clímax, contraste, retomar una idea, cierre persuasivo |
| Interpretación literaria | metáfora, narrador poco fiable, tema, estilo, final abierto |
| Comunicación delicada | dar malas noticias, calmar una situación tensa, declaración de crisis, desbloquear una negociación, pésame |
| Flexibilidad al hablar | cambiar de registro, parafrasear sobre la marcha, corregirse, humor a tiempo, improvisar |

- **Modismos y refranes propios de cada idioma**, no traducidos del inglés. Algunos ejemplos:
  - es: "al que madruga Dios le ayuda";
  - it: "non dire gatto se non ce l’hai nel sacco";
  - de: "der frühe Vogel…";
  - fr-CA: "c’était pas si pire".
- **Temas médicos y jurídicos:** frases genéricas, sin consejos y sin instituciones ni personas reales.
- **Revisión pendiente:**
  - juegos de palabras que dependen de la entonación de la voz sintética: "umfahren" (de) y "super/katastrophal";
  - formas muy coloquiales de Quebec: "patente", "au feeling";
  - "chisme" (es-ES), que significa "aparato" solo en España;
  - vocabulario jurídico italiano muy técnico.
- **Voz:** unos 285 textos distintos por idioma, dentro del límite de 400 clips.
- **C2 no es certificación.** La app no afirma que el alumno alcance un nivel "casi nativo": los nombres de unidad describen la función que se practica.

## Alineación con el Volumen Complementario del MCER (2020)

`packages/core/src/cefr-alignment.ts` relaciona cada una de las 51 unidades jugables con las escalas ilustrativas del
Volumen Complementario. Solo guarda identificadores y nombres cortos de escala (© Consejo de Europa, 2020); no copia el
texto de los descriptores. Es criterio editorial propio, no una certificación. `cefrCoverage()` da la matriz escala ×
unidades × niveles, y `cefr-alignment.test.mjs` exige que toda unidad tenga escalas válidas y que ninguna escala listada
quede sin unidad.

Toda lección practica comprensión oral, control fonológico (practicado, nunca evaluado a partir de la transcripción) y
repertorio léxico.

Huecos que mostró la matriz y cómo se cerraron (mapa v1.1, 27-12-2026): se añadieron cinco **unidades puente**
(`bridge-topics.ts`, `bridge/<idioma>.ts`, `bridge-course.ts`), 25 lecciones por idioma, al final de su nivel en la
cadena de prerrequisitos:

| Nivel | Unidad | Hueco que cierra | Temas |
|---|---|---|---|
| A2 | `a2-mediation` Ayudar a alguien a entender | Mediación (antes solo desde B1) | pasar un mensaje, explicar un cartel, contar lo que dijo alguien, ayudar a un visitante, decirlo más simple |
| A2 | `a2-bridges` Aprovechar los idiomas que sabes | Plurilingüe (antes solo C1–C2) | palabras parecidas, adivinar por similitud, falsos amigos, idiomas que hablo, cómo me ayuda otro idioma |
| B1 | `b1-clarifying` Comprobar que entendiste | Pedir aclaraciones (antes solo A1) | confirmar lo entendido, ¿quieres decir…?, pedir otra formulación, resumir lo entendido, pedir un ejemplo |
| B1 | `b1-phone-media` Llamadas y grabaciones | Telecomunicaciones y medios grabados | buzón de voz, mala línea, devolver la llamada, lo que oí en un pódcast, cambio en un anuncio |
| B2 | `b2-group-talk` Seguir una conversación de grupo | Conversación entre otras personas | unirse, qué me perdí, resumir para quien llega, invitar a opinar, volver al tema |

La mediación ocurre dentro del idioma meta: el alumno transmite o simplifica para una tercera persona, así las
lecciones siguen siendo monolingües y de voz. Los temas plurilingües dicen «mi idioma» o aceptan cualquier nombre de
idioma con un patrón `{name}`.

Totales por idioma: A1 57 (+ A0 1), A2 50, B1 50, B2 45, C1 40, C2 40 = **283 lecciones**.

Recursos abiertos revisados (licencias verificadas en sus páginas primarias): `docs/CEFR_OPEN_RESOURCES_2026_12_26.md`.
No se ha ingerido ningún dato de terceros.

## Lo que no se afirma

- No es un curso certificado MCER/CEFR. Los descriptores A1 son solo una referencia de diseño.
- No es una revisión de profesores nativos humanos.
- No hay pruebas en dispositivo físico de esta versión. Hay APK de prueba interna.
- Una transcripción no prueba un error de pronunciación.
