# Aperiodic Monotile Renderer

This repo contains a zero-dependency browser app that animates a deterministic
aperiodic hat monotile patch built from the canonical H/T/P/F substitution
structure. The renderer adds a delay between tile placements so the generation
sequence is easy to follow.

## Run

```bash
cd /Users/sai/code/personal/aperiodic-monotile-renderer
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Notes

- The tile structure follows the reference hat substitution approach (`hatviz`):
  construct a patch from H/T/P/F metatiles, then inflate recursively.
- Rendered leaf tiles are true hat polygons from the Einstein monotile geometry.
- Tiles are generated from exact affine transforms and do not overlap.
- Rendering latency is adjustable from the UI.
- No build step or package install is required.
