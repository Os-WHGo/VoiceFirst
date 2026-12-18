---
name: mu3d-finger-botas
description: Seguir corrigiendo, revisar o preparar para imprimir las botas MU 3D LAB Finger Ski (MB40) y Snowboard (SB70) en TPU 95A + PETG. Úsala para colores TPU/PETG, presillas, logo en relieve, camas de ensayo A/B/C o entregas a Drive.
---

# MU 3D LAB · Botas Finger Ski & Snowboard

## Reglas fijas (Oscar)
- **No rediseñar.** Cualquier cambio estético se enseña primero en un render CAD y se espera su aprobación. Las reparaciones localizadas que pidió sí están autorizadas.
- **Materiales:** carcasas en TPU 95A; suelas y accesorios en PETG.
- **Colores de imagen:** rojo = TPU, negro = PETG. Son solo para las imágenes.
- **Piezas que no se tocan:**
  - Esquí MB40: suela, talón y caña agrandada (Oscar probó la suela en la fijación MB42).
  - Fijaciones MB42/SB71/SB70 y tablas MB42/SB78.
- **Snowboard:**
  - La lengüeta va impresa con la bota y unida solo abajo.
  - Las placas de ganchos mantienen el largo y la posición; solo se corrigen los bordes.
  - Presillas según el dibujo IMG_5552: cola plana, ojito redondo rígido con hoyito, patita inferior. Van alineadas; las 2 del medio son más cortas.
- **Logo:** solo el símbolo oficial (sin texto), en relieve TPU de 0,7 mm en la espalda. No debe tocar hebillas, correa, suela PETG ni placas.
- **Impresora:** Creality SPARKX i7, ELEGOO PETG HF y ELEGOO Rapid TPU 95A desde bobina externa.
  - No dar por hecho el cambio automático CFS↔bobina externa.
  - La boquilla de 0,4 mm está sin verificar.
- **Prohibido sin permiso:** G-code, imprimir, comprar o gastar créditos de Tripo.
- **Lenguaje:** nunca decir "terminado", "compatible" ni "listo para producción" sin prueba física.

## Herramientas (`mu3d_finger/herramientas`, Python con `python3 -I`)
- `ski_parts.py`: carga el MB40 (candidato Codex + desplazamiento I + ajuste ±0,4 mm en Y de hebillas y correa).
- `ski_frontier_fix.py D|I 1.6 1.4 10 16 cand`: frontera de color TPU/PETG siguiendo la línea.
- `ski_buckle_fill.py`: relleno TPU bajo las hebillas sin pasarse de sus bordes.
- `logo_vector.py`, `logo_relief.py`, `ski_logo.py`, `sb_logo.py`: el símbolo y su relieve.
- `build_ojo.py D|I`: presillas SB70 con ojo rígido.
- `finalize_parts.py`: pasa a TPU las islas PETG sueltas del esquí y quita de la carcasa SB70 el solape con la suela.
- `make_beds.py`, `reimport_check.py`, `export_glb.py`: camas A/B/C y finales, verificación de reimportación y GLB de ensamble.
- `render.py` + `render.js`: renders con three.js en Playwright. Comprueba siempre las imágenes tú mismo antes de enseñarlas.

## Lecciones
- La unión de manifold3d entre sólidos que solo se tocan da componentes separados. Clasifica los trozos sueltos por posición, no por si están aislados.
- `trimesh.signed_distance` sobre mallas grandes agota la memoria. Usa cKDTree.
- El conector de Drive solo sube archivos de hasta 7 MB. Usa referencias `sha256:<hex>:<ruta>`, 3MF con coordenadas de 4 decimales y ZIP dividido (`zip -s 6m`), comprobado al reunirlo.
- El checkpoint original está lleno. Escribe en "00_CHECKPOINT_CONTINUIDAD_PARTE_2" (Drive, carpeta REV_2026-12-18_CLAUDE).
