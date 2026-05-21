# Aurora Particle Studio

[![CI](https://github.com/codeaustral-oss/aurora-particle-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/codeaustral-oss/aurora-particle-studio/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-f6d365)](https://codeaustral-oss.github.io/aurora-particle-studio/)

A browser-based Three.js particle system editor for sketching luminous nebula presets, exporting JSON settings, and saving PNG stills.

Live demo: https://codeaustral-oss.github.io/aurora-particle-studio/

![Aurora Particle Studio interface](./public/preview.svg)

## Why it exists

Most particle demos are beautiful but hard to remix. Aurora Particle Studio is a small, readable starting point for designers and creative coders who want a real editor surface around a Three.js particle system.

## Features

- Three procedural particle shapes: nebula, vortex, and shell.
- Live sliders for density, radius, turbulence, spin, opacity, and point size.
- Curated color palettes with deterministic seeded generation.
- JSON preset import/export for sharing and versioning looks.
- PNG export for quick visual snapshots.
- Keyboard shortcuts: `1`/`2`/`3` switch shape, `R` rerolls the seed, `0` resets.
- GitHub Pages workflow included for instant hosted demos.

## Quick start

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` - start the local Vite server.
- `npm run lint` - run the TypeScript project check.
- `npm run build` - type-check and build the production bundle.
- `npm run preview` - preview the production build locally.

## Roadmap

- Import shared JSON presets.
- Add GPU shader-based particle modes for very large systems.
- Add timeline keyframes for short particle loops.
- Add WebM recording for motion exports.
