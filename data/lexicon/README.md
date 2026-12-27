# Listas de vocabulario por nivel MCER

Datos para comprobar que el vocabulario de cada lección corresponde a su nivel (`scripts/curriculum/vocabulary-levels.mjs`, prueba `packages/core/test/vocabulary-levels.test.mjs`). Se usan bajo la decisión del propietario del 27-12-2026: **VoiceFirst nunca será comercial ni recibirá donaciones** (`docs/GOVERNANCE_2026_12_26.md`).

Cada fuente tiene su propio archivo y su propia licencia; no se mezclan en un solo archivo distribuido. Los archivos derivados conservan la licencia de su fuente (obligación «compartir igual»).

| Archivo | Fuente | Licencia | Qué contiene |
|---|---|---|---|
| `en/efllex-levels.tsv` | EFLLex (CEFRLex, UCLouvain). Dürlich y François (2018), LREC. Original: `cental.uclouvain.be/cefrlex/static/resources/en/EFLLex.tsv`, obtenido de una copia idéntica (Git LFS, sha256 `d046ce40…9645`) | CC BY-NC-SA 4.0 | lema y nivel A1–C1 |
| `en/kelly-levels.tsv` | Kelly, lista inglesa. Kilgarriff et al. (2014), *Language Resources and Evaluation* 48. `ssharoff.github.io/kelly/en_m3.xls` | CC BY-NC-SA 2.0 | palabra y nivel A1–C2 |
| `fr/flelex-levels.tsv` | FLELex TreeTagger (CEFRLex). François, Gala, Watrin y Fairon (2014), LREC. Copia en `huggingface.co/datasets/FrancophonIA/FLELex` (sha256 `7854c4bb…56ab`) | CC BY-NC-SA 4.0 | lema y nivel A1–C2 |
| `it/kelly-levels.tsv` | Kelly, lista italiana. `ssharoff.github.io/kelly/it_m3.xls` | CC BY-NC-SA 2.0 | palabra y nivel A1–C2 |
| `en/forms.tsv`, `fr/forms.tsv`, `it/forms.tsv` | lemmatization-lists, Michal Měchura. `github.com/michmech/lemmatization-lists` (solo formas de lemas presentes en las listas graduadas) | ODbL 1.0 | forma flexionada y lema |

Cómo se asigna el nivel:
- CEFRLex: el primer nivel en cuyos manuales aparece el lema (frecuencia mayor que 0).
- Kelly: el nivel que da la lista.
- Si dos fuentes discrepan, vale el nivel más bajo.

Limitaciones:
- Una lista de frecuencias no es un juicio pedagógico. Las palabras marcadas son candidatas a revisión, no errores.
- Kelly italiana se gradúa con frecuencias de un corpus web para traductores: palabras cotidianas como «caffè» o «autobus» salen en B2 o C1. Por eso sus marcas se revisaron una por una (`reviewed-exceptions.json`).
- **Sin lista todavía:** español (ELELex) y alemán (DAFlex) no se pudieron descargar (el servidor de CEFRLex y web.archive.org cortan la conexión desde el entorno de desarrollo). Portugués de Brasil no tiene lista graduada pública.

Regenerar: descargar las fuentes y ejecutar `node scripts/curriculum/build-lexicon-data.mjs <carpeta>`.
