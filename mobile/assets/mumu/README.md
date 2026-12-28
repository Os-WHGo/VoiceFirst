# MUMU art (app copy)

- **What:** 16 expression poses and 12 lip-sync mouths in two variants (`light/`, and `dark/` with a cream rim for dark backgrounds), plus 12 eye-only overlay patches (`eyes/`). 384×384 RGBA, all on the same nose anchor (192,196) and scale. Palette: sky blue on the mouse side, violet on the cat side (owner decision, 2026-12-27).
- **Source:** the owner's MUMU face library (four PNG sheets in a private Drive folder). Extracted, aligned and recoloured with `scripts/mumu/mumu_sprites.py`, then exported here as 256-colour PNGs with `scripts/mumu/export_app_assets.py`. `manifest.json` is a byte copy of `data/mumu/mumu-face-manifest.json` (a test enforces this).
- **Rights:** the MUMU character belongs to the VoiceFirst owner. These files were added to the repository with the owner's authorisation on 2026-12-27. They are not covered by any code licence in this repository and must not be reused outside VoiceFirst without the owner's permission.
- **Known art issues:** see `docs/MUMU_FACE_PIPELINE.md`. Several expression poses are cut at the cell edge in the source sheet, and the master face has a straight colour divider on the forehead.
