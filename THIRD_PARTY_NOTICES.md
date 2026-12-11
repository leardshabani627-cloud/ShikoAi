# Third-party notices

Code, templates or assets copied or adapted from other projects are listed here, with the project name, source URL, license and what was used.

## three.js

- **Project:** three.js r170, https://github.com/mrdoob/three.js
- **License:** MIT. Copyright 2010-2024 Three.js Authors.
- **Where:** `packages/scenes/kit/assets/vendor/three.module.min.js` and `packages/scenes/kit/assets/vendor/three-addons/` (unmodified).
- **What and how:** the 3D engine the scene kit draws with, loaded in the render browser through an import map.

## GSAP

- **Project:** GSAP 3.15.1, https://gsap.com
- **License:** GreenSock standard license, https://gsap.com/standard-license (free, commercial use included).
- **Where:** `packages/scenes/kit/assets/vendor/gsap.min.js` (unmodified).
- **What and how:** the timeline for text, captions, counters and the end card; HyperFrames seeks it frame by frame.

## mf-three (motionforge)

- **Project:** motionforge `engines/hyperframes/three/mf-three.js`
- **License:** MIT. © 2026 motionforge contributors.
- **Where:** `packages/scenes/kit/assets/vendor/mf-three.js` (unmodified); the film grain `packages/scenes/kit/assets/grain.png` comes from the same engine.
- **What and how:** helpers that run a three.js layer inside a HyperFrames scene (renderer setup, seeking by time).

## Fonts

- **Fonts:** Cinzel (700, 900) and Inter (500, 800), latin and latin-ext, as the `@fontsource` woff2 builds.
- **License:** SIL Open Font License 1.1.
- **Where:** `packages/scenes/kit/assets/fonts/` (unmodified).
- **What and how:** Cinzel for titles and the hook, Inter for captions and labels.
