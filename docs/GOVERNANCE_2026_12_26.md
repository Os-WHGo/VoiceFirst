# VoiceFirst | Cambio de responsabilidades | 26-12-2026

Decisión del propietario (26-12-2026): ChatGPT deja el proyecto. **Claude Code continúa como único desarrollador**, incluido lo que el Prompt Maestro V3 (23-10-2026) reservaba a ChatGPT:

- currículo A0–C2: malla, objetivos, contenido, criterios de dominio y evaluación;
- autorización expresa del propietario para **modificar cualquier trabajo previo de ChatGPT** con el fin de terminar la aplicación, e investigar e incorporar repositorios, modelos y herramientas de voz (TTS/ASR) e IA, con auditoría de licencias;
- `mobile/App.tsx`, adaptadores nativos de micrófono/ASR/TTS, configuración nativa, flujos Android y scripts de emulador.

Se mantienen sin cambios:
- `AGENTS.md` completo (seis idiomas, 30 pares, privacidad, sin anuncios ni venta de datos, sin reclamar certificación MCER, licencias auditadas).
- Nada se fusiona en `main` sin revisión del propietario; sin force-push, sin servicios facturables ni secretos.
- La revisión humana del contenido, las grabaciones originales con derechos y las pruebas en teléfonos físicos siguen siendo necesarias y no las sustituye ningún agente.

`packages/core/src/pedagogy-policy.ts` conserva los valores provisionales. Sus estados todavía nombran a ChatGPT (`provisional-pending-chatgpt-approval`); a partir de esta fecha la aprobación corresponde al propietario. Se renombrarán en un cambio de código aparte, con migración de pruebas.

Las PR de ChatGPT (#1, #3–#26) quedan como historia: no se reescriben. El trabajo nuevo se apila sobre la PR #26 (`3362e09`) en ramas `claude/*`.

## Decisión del propietario (27-12-2026): uso no comercial y recursos NC

VoiceFirst **nunca será comercial ni recibirá donaciones**. Es gratuita, sin anuncios, sin suscripciones y sin venta de datos.

Por eso los recursos con licencia no comercial (NC) **se incorporan desde ahora, todos los que sea posible**. Lo único que se deja para cuando la app esté terminada es la **carta de solicitud de permiso al Consejo de Europa** para usar el texto oficial de los descriptores del MCER; hasta entonces solo se usan identificadores y nombres de escalas.

Incorporado el 27-12-2026:
- listas de vocabulario por nivel EFLLex y Kelly (inglés), FLELex (francés) y Kelly (italiano), con formas flexionadas de lemmatization-lists (ODbL), en `data/lexicon/`, y una prueba que revisa el nivel del vocabulario de cada lección;
- ELELex (español) y DAFlex (alemán) quedan pendientes porque sus servidores no responden desde el entorno de desarrollo; el portugués de Brasil no tiene lista graduada pública.

Condiciones que se mantienen:
- atribución y licencia de cada recurso junto a sus datos, con fuente y checksum;
- las obligaciones de «compartir igual» (SA) se aplican a lo que derive de esos datos, y fuentes con licencias distintas no se mezclan en un mismo archivo;
- los recursos con todos los derechos reservados (PCIC, listas Goethe, Oxford 3000, English Vocabulary Profile, Referencial Camões) siguen siendo solo de consulta, y los marcados «evitar» no se usan.
