# MU 3D LAB · Finger Ski & Snowboard — revisión del 2026-12-18 (Claude)

**Estado: CANDIDATOS. No están impresos ni validados físicamente.**
- Nada de esto es "terminado", "compatible" ni "listo para producción".
- No hay G-code.
- No se usó Tripo: no hay herramienta ni conector de Tripo en esta sesión. Tampoco se gastaron créditos.

## Carpetas
- `FUENTES_INTACTAS/`: no se vuelve a subir. Las fuentes siguen intactas en el paquete original de Drive (01_FUENTES_CANONICAS…). Ver `FUENTES_INTACTAS/LEEME.txt`.
- `CANDIDATOS/`: un STL por pieza y material, un 3MF de ensamble por bota y un GLB de ensamble.
  - MB40 D/I (esquí):
    - carcasa TPU continua, con la frontera de color corregida (sin picos negros en el talón);
    - relleno TPU bajo las hebillas, sin tocar sus bordes;
    - símbolo oficial en relieve (0,7 mm) en la espalda;
    - 30 trocitos sueltos de PETG pasados a TPU;
    - suela PETG con la geometría del candidato Codex (talón y suela sin cambios);
    - 4 hebillas y correa velcro V2, en PETG.
  - SB70 D/I (snowboard):
    - carcasa y lengüeta TPU (lengüeta unida solo abajo) con el símbolo oficial en relieve en la espalda;
    - se quitaron de la carcasa TPU 20,9 mm³ que se solapaban con la suela PETG original (la suela no se tocó);
    - placas PETG con los bordes corregidos (mismo largo y posición);
    - 8 presillas con ojito redondo rígido, hoyito de Ø1,8 mm y patita inferior de 0,6 mm (agujero de 0,7 mm en la carcasa);
    - suela PETG y círculo 14 originales, sin cambios.
- `PRUEBAS/`: camas A (plana), B (curva) y C (bota real MB40 D + hebilla), con su informe `INFORME_ENSAYOS_A_B_C.md`.
- `CAMAS_FINALES/`: botas de esquí, accesorios de esquí, botas de snowboard y accesorios de snowboard.
- `DESCARTADOS/`:
  - placas "COSTURAS" (Oscar las rechazó: había que mantener el largo);
  - eliminación de "aletas" en el esquí (dejaba muescas rojas);
  - presillas con el ojo deformado (versión no rígida);
  - mallas intermedias.
- `RENDERS/`: imágenes de revisión (rojo = TPU, negro = PETG, solo en las imágenes).
- `QA/`: informes JSON de cada paso.
- `HERRAMIENTAS/`: los scripts Python/three.js que se usaron, para poder repetir todo.

## Aprobado por Oscar (2026-12-18, «Perfecto»)
1. Logo, solo el símbolo, de 11 × 13,5 mm:
   - esquí: uno centrado en la espalda de cada bota;
   - snowboard: uno centrado en la espalda, 13,8 mm por encima de la suela.
2. Ojito redondo rígido de las presillas.

## Ensamblado digital completo (bota + fijación + esquí / tabla)
Scripts en `herramientas/`, se ejecutan desde la carpeta de trabajo (`python3 -I herramientas/<script>.py`):
- `sb_bind_asm.py`: arma la fijación SB71/SB70 (base, footbed, correas en sus postes) registrando por geometría.
- `sb_fit_tests.py`: holguras y solapes bota SB70 ↔ fijación → `fit_tests.json`.
- `full_asm.py`: coloca la bota y la fijación sobre la tabla SB78 (por los agujeros) y sobre los esquís MB42 (tetones en los agujeros ciegos, talonera a θ35).
- `full_tests.py`: pruebas del ensamblado completo → `full_tests.json`.
- `render_full.py`: imágenes del ensamblado y vistas explosionadas.
- `make_pdf.py`: genera el PDF «MU3DLAB_Finger_Instrucciones_Ensamblado» (12 páginas).

Resultado digital: los tetones y los agujeros coinciden en esquí y tabla, no hay choques bota ↔ base y las correas entran en sus postes. A comprobar en físico:
- talonera a θ35: 46 mm³, igual que la bota roja original ya probada;
- almohadilla de tobillo con los ojitos nuevos: unos 0,4 mm;
- posición de la hebilla sobre la correa: no verificada, porque el GLB del montaje pesa más que el límite de descarga.

## Pendiente técnico
- Confirmar en Creality Print / SPARKX i7 que se puede alternar entre el CFS (PETG) y la bobina externa (TPU) en la misma impresión.
- Confirmar el perfil real y la boquilla (0,4 mm es solo una referencia).
- Imprimir A → B → C y anotar los resultados con la lista del informe.
