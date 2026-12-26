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
