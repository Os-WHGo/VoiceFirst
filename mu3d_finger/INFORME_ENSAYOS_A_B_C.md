# MU 3D LAB · Finger Ski & Snowboard — ensayos A/B/C y camas finales

Fecha: 2026-12-18. Estado: **PREPARADO DIGITALMENTE, SIN IMPRIMIR**. No hay G-code. Nada de esto se ha probado en la impresora.

## Impresora y materiales (datos del usuario; lo que falta, por confirmar)
- Creality SPARKX i7 · ELEGOO PETG HF (CFS o extrusor) · ELEGOO Rapid TPU 95A desde **bobina externa**.
- No se da por hecho que el TPU pueda ir por el CFS, ni que la impresora alterne sola entre CFS (PETG) y bobina externa (TPU). **Es lo primero que hay que comprobar en Creality Print.**
- La boquilla de 0,4 mm es solo una referencia: confirmar el perfil y la boquilla reales.
- Tamaño de cama: no está verificado. Todas las camas ocupan menos de 145 × 100 mm.
- Temperaturas, velocidades y purgas: usar los perfiles oficiales ELEGOO / Creality que el usuario tenga instalados. Aquí no se inventan valores.

## Convención
- Cada 3MF lleva un objeto por pieza. Un objeto con dos materiales tiene dos partes, cada una con su material asignado (PETG / TPU 95A).
- Hay además un STL por pieza y material: `OBJETO__PARTE__PETG.stl` / `__TPU95A.stl`.
- En las imágenes, rojo = TPU y negro = PETG (son solo colores de imagen).

## A · Probeta plana (`CAMA_A_PLANO`)
| Objeto | Medidas | Unión | Capas de 0,2 mm con los dos materiales |
|---|---|---|---|
| A1_T13_PLANO_DIRECTO | 20×20×4 (2 PETG + 2 TPU) | directa, cara plana en z=2 | 0: un solo cambio de material en z=2 |
| A2_T14_PLANO_ENCAJE | 25×20×6 | dientes T14 (z 2–4) | 10 (z 2,1–3,9) |
| A3_T13_..._BEAM_INTERLOCKING | igual que A1 | en el laminador: Beam Interlocking, ancho 0,8 · 22,5° · beam_layer_count 2 · profundidad 2 · evitar borde 2 | depende del laminador |

- Orientación: plana, con el PETG abajo. Sin soportes.
- Tolerancias: ninguna. Ambas partes salen en la misma impresión, sin holgura.
- T13 y T14 se usan tal cual, desde FUENTES_INTACTAS.
- Beam Interlocking: no se ha verificado que exista en la versión de Creality Print del usuario. Si no existe, A3 = A1.

## B · Probeta curva (`CAMA_B_CURVO`)
- Pared en arco: R 15 mm (≈ curvatura de la espalda de las botas), 120°, pared de 2 mm, 16 mm de alto.
- PETG abajo; frontera ondulada entre 4,5 y 7,5 mm, como la línea suela/carcasa.
- Variantes:
  - B1: unión directa.
  - B2: dientes PETG de 2 × 1,5 mm cada 4 mm.
  - B3: geometría de B1 con el Beam Interlocking del laminador.
- Capas con los dos materiales: 7 en B1/B3 (z 6,1–7,3) y 15 en B2 (z 6,1–8,9).
- De pie, sin soportes. Interferencia entre materiales ≤ 0,003 mm³ (redondeo numérico).

## C · Bota real + accesorio (`CAMA_C_BOTA_REAL`)
- C1: bota de esquí MB40 D completa, suela PETG + carcasa TPU (con la frontera ya corregida, el relleno bajo las hebillas y el logo). Es la prueba de lo que pidió Oscar: imprimir la bota con la suela PETG en la misma impresión y ver si la impresora hace el cambio de material.
- C2: hebilla 1 en PETG, sola, en pose estable automática.
- Medidas de C1: 52,2 × 25 × 55,4 mm.
- Altura de impresión: 277 capas de 0,2 mm, repartidas así:
  - 44 capas solo PETG;
  - **48 capas mixtas (z 8,9–18,3 mm)**;
  - 185 capas solo TPU.
- Interferencia entre materiales: 0.

### Estrategias de cambio de material, en orden
1. **Una sola impresión con dos filamentos** (PETG por CFS y TPU por bobina externa), si Creality Print y el SPARKX i7 lo permiten.
   - Hace falta torre de purga y purga PETG↔TPU con los valores del perfil.
   - Revisar en la vista previa capa a capa la zona z 8,9–18,3 (hay unas 2 alternancias por capa).
2. **Si la impresora NO alterna sola**, hacer los cambios a mano no es viable:
   - esquí: unos 96 cambios (48 capas mixtas);
   - snowboard: unos 46 cambios (23 capas mixtas, z 3,3–7,7 sobre la cama).
3. **PETG abajo y TPU arriba con una sola pausa.** Solo funciona si la frontera suela/carcasa es plana. Hoy no lo es: sigue la línea del diseño.
   - Hacerla plana es un cambio estético, así que **no está hecho**. Si se quiere, primero se enseña en CAD.
4. **Imprimir por separado y unir.**
   - La suela PETG sola apoya bien en la cama.
   - La carcasa TPU sola tiene la base no plana y necesita soportes desde la cama.
   - Hay que probar el adhesivo TPU↔PETG antes de decidir.

### Soportes (estimación geométrica, comprobar en el laminador)
- Voladizos de más de 45°:
  - carcasa TPU de esquí: ≈ 1050 mm²;
  - suela PETG de esquí: ≈ 370 mm²;
  - carcasa SB70: ≈ 650 mm²;
  - suela SB70: ≈ 630 mm².
- Usar soportes en árbol desde la cama. Evitar apoyarlos sobre el TPU visible y sobre el logo.
- Accesorios PETG (hebillas, correa, placas, presillas): son curvos y apenas tocan la cama, así que necesitan soportes o balsa. Revisar la orientación.

## Revisión de capas (para A, B y C)
- [ ] La vista previa muestra los dos materiales en las capas mixtas indicadas.
- [ ] La torre de purga está activa y el TPU sale sin restos de PETG.
- [ ] No hay huecos en la frontera (vista de sección).
- [ ] Primera capa de TPU sobre PETG: adherencia y aplastado.

## Lista de pruebas físicas (cuando la impresora quede libre)
- [ ] Flexión: doblar 90° la probeta 10 veces → ¿se despega la frontera?
- [ ] Tracción a mano: separar PETG y TPU → ¿por dónde rompe? (frontera o material)
- [ ] Ciclos: 50 flexiones de la bota C1 en el talón y bajo las hebillas.
- [ ] Encaje de la suela de esquí en la fijación MB42. Oscar ya lo probó con la suela original: no se ha cambiado la suela.
- [ ] Estética: línea de color limpia, sin manchas negras en el talón; logo legible.
- Anotar por ensayo: perfil, boquilla, temperaturas, purga, tiempo, gramos y fotos.

## Camas finales (usar solo cuando A/B/C den por buena la estrategia)
- FINAL_1: 2 botas MB40 (suela PETG + carcasa TPU), 112 × 25 × 55 mm.
- FINAL_2: 10 accesorios PETG de esquí (4 hebillas + correa velcro V2 por bota).
- FINAL_3: 2 botas SB70 (suela PETG + carcasa/lengüeta TPU con logo), 73 × 52 × 45 mm.
- FINAL_4: 22 accesorios PETG de snowboard (2 placas + 8 presillas + círculo 14 por bota). Las presillas llevan una patita de 0,6 mm que entra en un agujero de 0,7 mm de la carcasa.

## Verificación digital hecha
- Los 7 archivos 3MF se reimportaron y se compararon los volúmenes por parte: diferencia máxima 0,05 mm³ → OK (`VERIFICACION_REIMPORTACION_3MF.json`).
- Interferencia PETG×TPU dentro de cada bota: 0.
  - Esquí: 30 trocitos sueltos de PETG (13 mm³) en la frontera pasaron a TPU.
  - SB70: se quitaron de la carcasa TPU 20,9 mm³ que se solapaban con la suela PETG original. La suela no se tocó.
- Mallas de esquí:
  - Son válidas en manifold3d.
  - trimesh marca 3–11 aristas de contacto puntual: lo resuelve el reparador del laminador. Revisar el aviso.
