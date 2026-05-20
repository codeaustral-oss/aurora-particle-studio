# Contributing

Aurora Particle Studio is intentionally small and hackable. Good first contributions include new particle shapes, palette presets, export formats, and performance profiling on lower-end GPUs.

## Local setup

```bash
npm install
npm run dev
```

Before opening a pull request, run:

```bash
npm run lint
npm run build
```

## Design principles

- Keep the canvas responsive and nonblocking.
- Prefer deterministic presets that can be shared as JSON.
- Keep controls readable on small laptop screens.
- Avoid adding heavy runtime dependencies unless they unlock a clear visual capability.
