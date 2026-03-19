# Aperiodic Monotile Renderer

This repo contains a zero-dependency browser app that animates a deterministic,
nonrepeating patch of hat monotiles. The renderer adds a delay between tile
placements so the generation sequence is easy to follow.

## Run

```bash
cd /Users/sai/code/personal/aperiodic-monotile-renderer
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Notes

- The visual uses a Fibonacci-inflation placement sequence to avoid repetition.
- Rendering latency is adjustable from the UI.
- No build step or package install is required.
