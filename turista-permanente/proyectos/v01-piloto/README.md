# v01 piloto — estilos mezclados

Tramos (segundos del video):
| tramo | estilo | material |
|---|---|---|
| 0–4,6 | mapa 3D (map-explainer, Lemo-Opuscar) | relieve AWS Terrain Tiles z13, Sentinel-2 cloudless 2016 (EOX, CC BY 4.0) z14, OSM |
| 4,6–16,4 | noticiero de época | P02, intertítulo LONDON MOUNTAIN (1932), P07, P08 (dominio público) |
| 16,4–27,5 | doble exposición (marmota) | silueta PhyloPic CC0 rellena con P09 → P02; foto real P10 |
| 27,5–40,7 | noticiero | P04, cartel ilustrado LONDON → WHISTLER, periódico de recreación (27 ago 1965) |
| 40,7–42,3 | doble exposición | P01 |
| 42,3–54,4 | mapa 3D | 3.300 ha, nieve, Peak 2 Peak (trazado OSM), cabina ≈ 11 min |
| 54,4–60,6 | fotos reales | P06, P01, P05 |
| 60,6–67,2 | cierre | cola de v01-nombre (contador de días) |

Reconstruir:
1. `mapa3d/fetch.sh` y `python3 mapa3d/prep3.py` (descarga teselas y hornea texturas; no se suben al repo).
2. `cd $LIB && node core/render/video.mjs <ruta>/mapa3d --fps 30 --workers 3 --size 1080x1920 --out out/mapa3d.mp4`
3. Extraer fotogramas a `frames/m3d`, `frames/cola`, `frames/cola_s` (ver historial) y `./render.sh`.
4. `python3 mix.py` (−14 LUFS) y subtítulos redbar con `burn_captions.py` desde la carpeta de v01-nombre.

Datos verificados: BC Geographical Names — London Mountain adoptado el 4 oct 1932, cambiado a Whistler Mountain el 27 ago 1965.
Fuentes tipográficas: Playfair Display, Cormorant Garamond, Barlow Condensed (SIL OFL).
