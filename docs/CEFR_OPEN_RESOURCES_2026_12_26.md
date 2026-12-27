# VoiceFirst: recursos abiertos para alinear la malla con el MCER/CEFR

Fecha de verificación: 26-12-2026. Cada licencia se leyó en la página primaria enlazada.

Este informe es solo investigación: no se modificó ningún repositorio. VoiceFirst sigue siendo un curso **basado en** el MCER, **no certificado**.

## Leyenda de uso

- **Ingerir**: la licencia permite copiar los datos al repositorio o a la CI con atribución.
  - Las licencias *SA* (ShareAlike) obligan a mantener esos datos en una carpeta aparte con su propia licencia.
- **Solo referencia**: se puede consultar y citar, pero no se debe copiar al repositorio.
  - Aplica a licencias NC o ND, a "todos los derechos reservados" y a textos sin licencia.
- **Evitar**: los derechos no están claros o la fuente es una copia no autorizada.

> **Actualización 27-12-2026:** el propietario decidió que VoiceFirst nunca será comercial ni recibirá donaciones. Los recursos NC se pueden ingerir, cada uno con su licencia y sin mezclarse con otros de licencia distinta. Incorporados: EFLLex, FLELex y Kelly (en, it) en `data/lexicon/`. Pendientes por acceso: ELELex y DAFlex. Los descriptores del CoE siguen esperando la carta de permiso. Las clasificaciones "Solo referencia" de abajo se escribieron antes de esa decisión.

## 1. Descriptores del Consejo de Europa (CoE)

| Recurso | URL | Licencia verificada | Idiomas | Qué aporta | Uso |
|---|---|---|---|---|---|
| CEFR Companion Volume 2020 (PDF) | https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4 | "All rights reserved. No part of this publication may be translated, reproduced or transmitted… without prior permission in writing from the Directorate of Communication" (pág. 2 del PDF) | en (y traducciones oficiales) | Todas las escalas: mediación, interacción en línea, control fonológico (general, articulación de sonidos, rasgos prosódicos), plurilingüe/pluricultural, Pre-A1 a C2 | Solo referencia; ver condiciones abajo |
| "CEFR Descriptors (Searchable)" y capítulos 3 a 6 en PDF | https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors | Igual (© CoE) | en | Versión buscable, separada por capítulos | Solo referencia |
| Condiciones de reproducción del CoE | https://www.coe.int/en/web/portal/copyright-licensing-permissions | Ver citas abajo | — | Reglas de uso | — |
| Aviso legal del portal CoE | https://www.coe.int/en/web/portal/disclaimer | Ver citas abajo | — | Reglas para material web | — |
| Bank of supplementary descriptors (descriptores para jóvenes de 7-10 y 11-15 años, ELP) | https://www.coe.int/en/web/common-european-framework-reference-languages/bank-of-supplementary-descriptors | © CoE | en | Modelos de "can-do" para autoevaluación | Solo referencia |
| cefr.app "6,531 descriptors" | https://www.cefr.app/research-resources/descriptors | Sitio comercial; no indica licencia; republica texto del CoE | en | Tabla filtrable | **Evitar** como fuente |
| HF `ntnu-smil/cefr-descriptors` | https://huggingface.co/datasets/ntnu-smil/cefr-descriptors | Sin licencia en la tarjeta; textos parafraseados de origen desconocido | en | 563 frases por aspecto y nivel | **Evitar** |

**¿Existe una versión legible por máquina?** No hay un JSON o CSV oficial del CoE: la fuente oficial son los PDF. Las versiones de terceros que se encontraron no tienen derechos claros.

**Condiciones exactas del CoE** (citadas de https://www.coe.int/en/web/portal/copyright-licensing-permissions):

- *Permiso previo:* "Prior written permission is required to reproduce, republish, or translate material from a Council of Europe publication or document. As a general rule, these permissions are freely granted for non-commercial use, so long as this is done in a manner that is not misleading, or does not imply endorsement by, or affiliation with the Council of Europe."
- *Citar:* "No permission is necessary merely to cite (reference) a content or a publication…"
- *Extractos:* "No permission is required for the use of excerpts containing less than 500 words. Any use exceeding this requires prior written permission." Además se exige el crédito: "From [full title of the publication], by [author(s)/editor(s)/department name if relevant]. © Council of Europe [copyright year]".
- *Logotipo:* el uso del nombre o del logotipo del CoE requiere autorización previa.
- *Material web* (de https://www.coe.int/en/web/portal/disclaimer): reproducción "authorised for private use and for informational and educational uses relating to the Council of Europe's work… subject to the condition that the source be indicated and no charge made for reproduction."
- *Formulario de permiso:* https://www.coe.int/en/web/forms/shared/-/form/183010022

**Conclusión práctica:**

- Guardar en el repositorio solo **identificadores propios** de cada escala (nombre de la escala, nivel y página del CV 2020) y una **paráfrasis propia**.
- Las citas literales deben ser cortas y deben sumar menos de 500 palabras en total.
- Para mostrar el texto completo de los descriptores en la app, pedir permiso con el formulario.
- No usar el logotipo del CoE ni sugerir que el CoE respalda la app.

## 2. Listas graduadas de vocabulario y gramática

| Recurso | URL | Licencia verificada | Idiomas | Qué aporta | Uso |
|---|---|---|---|---|---|
| CEFR-J Wordlist 1.6 y Grammar Profile (TUFS) | https://www.cefr-j.org/download.html · espejo CSV: https://github.com/openlanguageprofiles/olp-en-cefrj | Licencia propia: "can be used for both research and commercial purposes with a proper acknowledgement of the source"; se permite crear listas derivadas citando la fuente. Para supervisión o consultoría comercial se pide contactar a los autores | en | ~7.800 entradas con nivel A1-B2 y categoría gramatical, más una lista de gramática por nivel | **Ingerir** con atribución. No es CC; conviene guardar el texto de los términos junto a los datos |
| Octanove Vocabulary Profile C1/C2 | https://github.com/openlanguageprofiles/olp-en-cefrj | CC BY-SA 4.0 | en | Completa los niveles C1-C2 | **Ingerir** en una carpeta SA aparte |
| cefrpy (biblioteca Python) | https://github.com/Maximax67/cefrpy | MIT; datos derivados de CEFR-J y Google Ngrams | en | Nivel de una palabra según su categoría gramatical; se integra con spaCy | **Ingerir** como herramienta de CI |
| FLELex (CEFRLex) | https://cental.uclouvain.be/cefrlex/flelex/download/ | CC BY-NC-SA 4.0 | fr | Frecuencia por nivel A1-C2 y una versión "Beacco" con nivel asignado; incluye expresiones de varias palabras | Solo referencia; uso local opcional, sin subirlo al repositorio |
| ELELex (CEFRLex) | https://cental.uclouvain.be/cefrlex/elelex/download/ | CC BY-NC-SA 4.0 | es | 14.290 entradas, niveles A1-C1 | Solo referencia |
| EFLLex (CEFRLex) | https://cental.uclouvain.be/cefrlex/efllex/download/ | CC BY-NC-SA 4.0 | en | 15.280 lemas, niveles A1-C1 | Solo referencia |
| DAFlex (CEFRLex) | https://cental.uclouvain.be/cefrlex/daflex/ | CC BY-NC-SA 4.0 (según la página de descarga) | de | Frecuencia por nivel A1-C2 y un analizador en línea | Solo referencia |
| Kelly, listas de inglés e italiano | https://ssharoff.github.io/kelly/ | "available under the CC BY-NC-SA 2.0 license" | en, it | Unas 7.000 palabras con nivel A1-C2 | Solo referencia |
| Kelly, lista sueca | https://sprakbanken.se/en/resources/kelly | CC BY 4.0 | sv | No es un idioma de VoiceFirst | No aplica |
| GerVLPro (LREC 2026) | https://github.com/noahmanu/gervlpro | Solo investigación académica no comercial; redistribuir requiere permiso escrito | de | 4.015 pares lema + categoría gramatical, graduados con corpus de aprendientes | Solo referencia; mejor evitarlo en la CI |
| MERLIN (textos de aprendientes) | https://www.merlin-platform.eu/C_data.php | CC BY-SA 4.0 | de, it, cs | Textos escritos por aprendientes con nivel asignado por evaluadores | **Ingerir** solo para calibrar la CI, nunca como contenido de lecciones |
| Lexique 4.15 | https://www.lexique.org/ | CC BY-SA 4.0 | fr (corpus de Francia) | Frecuencias de subtítulos, **transcripción fonológica**, lemas | **Ingerir** |
| wordfreq | https://github.com/rspeer/wordfreq | Código Apache-2.0; datos CC BY-SA 4.0. Proyecto congelado desde 2024 | Los 6 idiomas (pt combina BR y PT) | Frecuencia en escala Zipf; sirve como aproximación al nivel | **Ingerir** |
| FrequencyWords (OpenSubtitles 2018) | https://github.com/hermitdave/FrequencyWords | Código MIT; contenido CC BY-SA 4.0 | Los 6 idiomas; incluye **pt_br** por separado | Frecuencia del habla en subtítulos | **Ingerir**, citando también a OpenSubtitles |
| UniversalCEFR, conjuntos de datos | https://huggingface.co/UniversalCEFR | Varía por conjunto (ver nota 1) | 13 idiomas | Textos con nivel asignado, en un JSON común | merlin_*: **ingerir**; el resto: solo referencia |
| CEFR-SP | https://github.com/yukiar/CEFR-SP | Parte Wiki-Auto: CC BY-SA 3.0. Parte SCoRE: CC BY-NC-SA 4.0. Newsela: restringida | en | 17.000 **oraciones** con nivel asignado por profesionales | Parte Wiki-Auto: **ingerir** para calibrar; el resto: solo referencia |
| Plan Curricular del Instituto Cervantes (PCIC) | https://cervantes.org/es/aviso-legal (aviso legal del Instituto Cervantes) | El aviso prohíbe "alterarlos, modificarlos, explotarlos, reproducirlos, distribuirlos…" | es | Inventarios A1-C2 de funciones, gramática y nociones | Solo referencia (consultar el orden, no copiar) |
| Goethe-Zertifikat Wortlisten | goethe.de | "© Goethe-Institut" en los PDF. Solo se vio en copias de terceros; la página oficial no se revisó | de | Vocabulario A1-B1 de los exámenes | Solo referencia; **evitar** las copias de Scribd o Studocu |
| Oxford 3000/5000 | https://www.oxfordlearnersdictionaries.com/about/wordlists/oxford3000-5000 | © OUP; la página no da ninguna licencia de reutilización | en | Niveles A1-C1 | Solo referencia; no ingerir |
| English Vocabulary Profile y English Grammar Profile | https://englishprofile.org | Remite a los términos de Cambridge (https://www.cambridge.org/legal/website-terms-of-use); no hay licencia abierta | en | Niveles por acepción | Solo referencia |
| Profile Deutsch y Profilo della lingua italiana | — | Libros de editoriales comerciales; **no verificado en esta sesión** | de, it | Inventarios por nivel | Solo referencia |
| Referencial Camões PLE (2017) | https://www.instituto-camoes.pt/images/REFERENCIAL_ebook.pdf | "©Todos os direitos reservados", aunque se distribuye gratis | pt (**norma europea**) | Inventarios A1-C2 alineados con el QECR | Solo referencia; atención a las diferencias con pt-BR |
| COPLE2 y PEAPL2 (en UniversalCEFR) | https://huggingface.co/datasets/UniversalCEFR/cople2_pt | CC BY-NC-SA 4.0 | pt | Textos de aprendientes de portugués | Solo referencia |
| iRead4Skills Dataset 1 | https://zenodo.org/records/13768477 | CC BY-NC-ND 4.0, acceso restringido | fr, pt, es | Textos graduados por complejidad | **Evitar** |
| Tatoeba | https://tatoeba.org/en/downloads | Oraciones CC BY 2.0 FR (una parte CC0); el audio tiene la licencia que elige cada contribuidor | Los 6 idiomas | Corpus de prueba para el normalizador y el ASR; no tiene niveles | **Ingerir** solo como datos de prueba, nunca como frases de lección |

**Nota 1 (licencias de UniversalCEFR, leídas con la API de Hugging Face):**

- merlin_de, merlin_it y merlin_cs: CC BY-SA 4.0.
- elle_et: CC BY 4.0.
- cefr_sp_en, cople2_pt, peapl2_pt, readme_*, cambridge_exams_en y cefr_asag_en: CC BY-NC-SA 4.0.
- elg_cefr_*, hablacultura_es, kwiqiz_es/fr, caes_es e icle500_en: CC BY-NC 4.0.

**Huecos por idioma:**

- **Inglés:** bien cubierto con CEFR-J y Octanove.
- **Francés y español:** solo existen listas graduadas NC (FLELex, ELELex). Como alternativa abierta hay frecuencias (Lexique, wordfreq).
- **Alemán:** las listas graduadas son NC o restringidas. Lo abierto son MERLIN-de y las frecuencias.
- **Italiano:** Kelly es NC. Lo abierto son MERLIN-it y las frecuencias.
- **pt-BR:** **no se encontró ninguna lista graduada por nivel con licencia abierta.** Solo quedan frecuencias (FrequencyWords pt_br).
- **Variantes canadienses:** ninguna lista cubre bien el francés de Quebec (p. ej., *dépanneur*, *magasiner*, *char*) ni la ortografía de Canadá (*colour*, *centre*). Hará falta una lista propia de regionalismos permitidos.

## 3. Estimadores y clasificadores de nivel que pueden correr sin conexión

| Recurso | URL | Licencia verificada | Idiomas | Qué aporta | Uso |
|---|---|---|---|---|---|
| UniversalCEFR/xlm-roberta-base-cefr-all-classifier | https://huggingface.co/UniversalCEFR/xlm-roberta-base-cefr-all-classifier | MIT (tarjeta del modelo) | Multilingüe (incluye los 6 idiomas) | Clasificador de texto A1-C2, ~0,3B parámetros | **Ingerir solo como aviso no bloqueante** (ver advertencia) |
| UniversalCEFR/ModernBERT-base-cefr-all-classifier | https://huggingface.co/UniversalCEFR/ModernBERT-base-cefr-all-classifier | Apache-2.0 | Base ModernBERT (centrada en inglés) | ~0,1B parámetros | Igual que el anterior |
| universalcefr-experiments (código) | https://github.com/UniversalCEFR/universalcefr-experiments | MIT | — | Scripts para entrenar y evaluar | **Ingerir** |
| cefrpy | (ver tabla 2) | MIT | en | Nivel léxico por palabra | **Ingerir** (CI) |
| simplemma | https://github.com/adbar/simplemma | Código MIT; datos mixtos (ODbL, CC BY, CC BY-SA, FreeLing…); el latín y el griego antiguo son NC y deben borrarse | Los 6 idiomas | Lematizador ligero en Python | **Ingerir** como dependencia solo de CI |
| Modelos de spaCy | https://spacy.io/models | en MIT · de MIT · pt CC BY-SA 4.0 · fr LGPL-LR · es GPL-3.0 (según Hugging Face) · **it CC BY-NC-SA 3.0** (confirmado en spacy.io) | Los 6 idiomas | Lematización y categoría gramatical | Solo CI; **no** usar el modelo italiano, ni empaquetar los de es o fr en la app |
| textstat | PyPI | MIT | Varios | Legibilidad clásica; no mide nivel MCER | Opcional |

**Advertencia sobre los clasificadores de UniversalCEFR:**

- Las tarjetas de ambos modelos dicen "fine-tuned … on an unknown dataset" y no explican su uso ni sus límites.
- El F1 publicado (0,95) se midió con datos de la misma distribución que el entrenamiento, no con frases habladas cortas.
- El corpus de entrenamiento incluye conjuntos NC. La licencia MIT o Apache declarada para los pesos no resuelve del todo esa procedencia.
- Usarlos solo como **señal orientativa** en una tarea nocturna, nunca como criterio para aprobar una lección ni como afirmación pública de nivel.

## 4. Currículos y escalas abiertos como referencia de diseño (no para copiar)

| Recurso | URL | Licencia verificada | Idiomas | Qué aporta | Uso |
|---|---|---|---|---|---|
| CEFR-J Can-Do list y CEFR-J CAN-DO テスト (muestras) | https://www.cefr-j.org/download.html | Muestras gratuitas para educación e investigación; se permite modificarlas; cita obligatoria "教育・研究・商用を問わず" (sea educativo, de investigación o comercial) | en (descriptores en japonés) | Subniveles A1.1-B2.2 y tareas orales de ejemplo | Referencia; se podría adaptar citando la fuente |
| ELP Can-Do Descriptor Database (TUFS, 2013) | https://www.cefr-j.org/download.html | "研究教育商用に自由に利用できます" (uso libre en investigación, educación y comercio) citando la fuente. **Pero** agrega descriptores ELP con derechos de terceros | en, ja | ~650 "can-do" resumidos | Solo referencia |
| COERLL: Français interactif, Deutsch im Blick | https://coerll.utexas.edu/coerll/materials/language/french/ · https://coerll.utexas.edu/coerll/oer/deutsch-im-blick/ | CC BY (según COERLL) | fr, de | Currículos abiertos de primer año con fonética y audio. No están alineados con el MCER | Referencia (se puede reutilizar, pero la política es usar frases originales) |
| Canadian Language Benchmarks 2012 (y NCLC) | https://www.canada.ca/content/dam/ircc/migration/ircc/english/pdf/pub/language-benchmarks.pdf | "© Her Majesty the Queen in Right of Canada… 2012" | en-CA (NCLC: fr-CA) | Tareas y contextos canadienses (servicios, trabajo, teléfono) | Solo referencia |
| Échelle québécoise des niveaux de compétence en français des personnes immigrantes adultes (2011) | https://cdn-contenu.quebec.ca/cdn-contenu/francisation/MIFI/referentiel/echelle_niveaux_2011.pdf | "© Gouvernement du Québec – 2011 · Tous droits réservés pour tous pays" | fr-CA | Escala de 12 niveles con indicadores de francés de Quebec | Solo referencia (muy pertinente para fr-CA) |
| Referencial Camões PLE | (ver tabla 2) | Todos los derechos reservados | pt-PT | Inventarios pragmático, nocional y lingüístico | Solo referencia |

## 5. Mejoras priorizadas para la malla (con recursos usables)

1. **Referencias a descriptores del CV 2020 en cada lección (`cefrRefs`).**
   - *Qué:* añadir a cada lección de `packages/core/src/curriculum-map.ts`:
     - al menos un ID de **actividad** (p. ej., `cv2020.interaction.oral.obtaining-goods-services.A1`);
     - al menos un ID de **competencia** (p. ej., `cv2020.competence.phonological.sound-articulation.A2`);
     - opcionalmente, IDs de mediación o plurilingüismo (p. ej., `cv2020.mediation.relaying-specific-information-speech.B1`, `cv2020.plurilingual.building-on-repertoire.A2`).
   - *Formato:* solo el ID, el nivel, la página del PDF y una paráfrasis propia del "puedo…". No se copia texto del CoE, así que no hace falta permiso.
   - *Control en CI:* cada lección tiene al menos una actividad y una competencia, y el nivel del descriptor coincide con el de la lección (con un margen de un subnivel "+").
   - *Si se quiere mostrar el texto oficial:* pedir permiso con el formulario del CoE.
2. **Matriz de cobertura generada por la CI** (lecciones × escalas × nivel), publicada como informe en `docs/`. Para una app de voz, los huecos probables son:
   - control fonológico: *Sound articulation* y *Prosodic features*;
   - *Understanding announcements and instructions*;
   - *Using telecommunications* y *Online conversation and discussion*;
   - mediación: *Relaying specific information*, *Processing text in speech* y *Facilitating pluricultural space*;
   - *Building on plurilingual repertoire*, que es clave para el aprendizaje mutuo entre los 30 pares de idiomas.

   La matriz hace visibles las escalas que no tienen ninguna lección.
3. **Linter léxico por idioma (aviso, no bloqueo).**
   - *Proceso:* lematizar con simplemma y asignar un nivel o banda a cada palabra:
     - **en:** CEFR-J + Octanove (o cefrpy);
     - **fr:** bandas de frecuencia de Lexique 4;
     - **es, de, it, pt-BR:** bandas Zipf de wordfreq o FrequencyWords (`pt_br`).
   - *Excepciones:* una lista blanca por lección (vocabulario objetivo, nombres propios, regionalismos de en-CA y fr-CA).
   - *Regla de partida:* avisar si una frase A1 contiene una palabra estimada por encima de A2. Fijar también un tope de palabras nuevas por lección.
   - *Fuentes NC (FLELex, ELELex, DAFlex):* solo como comprobación **local opcional** con datos descargados por cada desarrollador; nunca se suben al repositorio.
4. **Inventario gramatical abierto y propio por idioma.**
   - *Qué:* etiquetar cada frase con estructuras (p. ej., `es.subjuntivo-presente`, `fr.passe-compose`, `de.konjunktiv-ii`, `en.present-perfect`).
   - *Cómo ordenarlo:* consultar el PCIC, Profile Deutsch, el Referencial Camões y el CEFR-J Grammar Profile **solo como referencia de orden**. El texto se redacta desde cero, con licencia CC BY-SA.
   - *Control en CI:* avisar si una lección usa una estructura asignada a un nivel superior.
5. **Conjunto de calibración con licencia limpia.**
   - *Datos:* MERLIN-de y MERLIN-it (CC BY-SA 4.0) y la parte Wiki-Auto de CEFR-SP (CC BY-SA 3.0, inglés).
   - *Uso:* ajustar los umbrales de los puntos 3 y 6 y documentar el grado de acuerdo.
   - *Límite:* no presentar este acuerdo como prueba de nivel ni como certificación.
6. **Clasificador orientativo nocturno.**
   - *Qué:* ejecutar sin conexión `UniversalCEFR/xlm-roberta-base-cefr-all-classifier` (MIT) sobre las frases modelo en una tarea que no bloquee la CI.
   - *Qué registra:* las discrepancias mayores de dos niveles con el nivel de la lección, para revisión humana.
   - *Advertencia:* anotar en `docs/` la procedencia incierta de sus datos de entrenamiento y su bajo rendimiento esperado con frases cortas.
7. **Capa canadiense.**
   - *Qué:* una tabla en `docs/` que relacione las funciones de las lecciones en-CA y fr-CA con contextos de los CLB, NCLC y la Échelle québécoise (servicios públicos, teléfono, trabajo, salud).
   - *Límites:* solo como referencia, sin copiar indicadores.
   - *Complemento:* una lista blanca de regionalismos y ortografía canadiense para el linter del punto 3.
8. **Higiene de licencias de datos.**
   - *Estructura:* una carpeta `data/third_party/<recurso>/` con `LICENSE`, `SOURCE.md` (URL, fecha, cita) y un checksum para cada recurso.
   - *Control en CI:* rechazar cualquier dato sin manifiesto de licencia y cualquier recurso marcado como NC o ND.
   - *Licencias SA:* mantener los datos CC BY-SA separados del código, lo que es compatible con cualquier licencia que se elija después para el código.

## Lo que no se pudo verificar

- **Profile Deutsch y Profilo della lingua italiana:** no se revisaron sus páginas de editorial.
- **Goethe-Institut:** la página oficial de términos no se abrió; solo se vio "© Goethe-Institut" en copias de terceros.
- **Archivo de DAFlex:** la página de descarga muestra CC BY-NC-SA 4.0, pero no se confirmó que el archivo esté disponible.
- **spaCy es y fr:** la licencia sale de Hugging Face y no se cotejó con spacy.io.
- **Modelos de UniversalCEFR:** no se probaron con frases reales de VoiceFirst.
