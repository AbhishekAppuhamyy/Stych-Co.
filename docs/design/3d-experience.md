# Cinematic 3D Landing Page — Planned Architecture & Requirements

> **Implementation Status:** Planned for Parts 13–15. No Three.js, React Three Fiber, Drei, GSAP, or Blender assets are installed or implemented in Part 01.

## Approved 3D Stack

- **Rendering**: Three.js, React Three Fiber, React Three Drei
- **Animation**: GSAP, GSAP ScrollTrigger, Lenis (when justified), GLSL shaders (when required)
- **Asset Pipeline**: Blender source files (`assets/blender/`, never published) exported to compressed runtime GLB/glTF and optimized textures inside `apps/web/public/` or an approved CDN.

## Proposed Creative Direction (Not Finalized)

1. Cinematic brand introduction.
2. Animated fabric or textile details.
3. Garment formation or model reveal.
4. Camera rotation around clothing.
5. Fabric and stitching close-ups.
6. Lighting and material transitions.
7. Typography animation.
8. Collection reveal.
9. Seamless transition into standard product shopping.

Final creative direction and storyboard will be established during Parts 12–13.

## Mandatory Technical & Accessibility Requirements

- Persistent canvas where appropriate; avoid unnecessary simultaneous WebGL contexts.
- Client-only rendering boundaries (`"use client"`) with lazy loading of 3D dependencies.
- Scroll-driven GSAP master timeline.
- Compressed meshes (e.g., Draco/meshopt), optimized textures (e.g., KTX2/WebP), strict geometry and texture budgets.
- Adaptive device pixel ratio (DPR) and adaptive quality scaling for mobile devices.
- Explicit GPU resource disposal on unmount and WebGL context-loss handling.
- Static image fallback when WebGL is unavailable.
- Full `prefers-reduced-motion` support.
- Accessible semantic HTML, keyboard navigation, and SEO-indexable content.
- Shopping must remain immediately accessible without forcing users to complete the 3D animation.

## 3D Asset & CSP Security Requirements

- Keep `.blend` source files outside public directories (`assets/blender/`).
- Validate runtime GLB/glTF assets and load only from approved first-party or CDN origins.
- Do not globally weaken the storefront Content Security Policy (e.g., no blanket `unsafe-eval`) for 3D features; any required allowances (such as `worker-src` or `blob:` for Draco/KTX2 decoders) must be narrowly scoped and documented.
