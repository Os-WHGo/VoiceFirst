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

Por eso, los recursos con licencia no comercial (NC) se pueden usar. **Se incorporarán todos cuando la app esté lista, no antes**:
- listas de vocabulario por nivel: FLELex (fr), ELELex (es), EFLLex (en), DAFlex (de) y Kelly (en, it), para revisar automáticamente que cada frase se ajuste a su nivel;
- descriptores oficiales del Volumen Complementario del MCER: el propietario pedirá por escrito el permiso de uso no comercial al Consejo de Europa, y Claude redactará la solicitud;
- cualquier otro recurso NC de `docs/CEFR_OPEN_RESOURCES_2026_12_26.md` que mejore la malla.

Condiciones que se mantienen:
- atribución y licencia de cada recurso en su propia carpeta, con fuente y checksum;
- las obligaciones de «compartir igual» (SA) se aplican a lo que derive de esos datos;
- los recursos con todos los derechos reservados (PCIC, listas Goethe, Oxford 3000, English Vocabulary Profile, Referencial Camões) siguen siendo solo de consulta, y los marcados «evitar» no se usan.
