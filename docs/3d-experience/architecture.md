# Storefront experience architecture

Parts 13–15 will add an optional cinematic experience under `apps/storefront/src/experience/`. Keep the route's headings, navigation and product information in accessible HTML. Lazy-load the experience after useful HTML is available. Ordinary shopping and checkout routes must render independently of the canvas. The campaign story and final identity remain design decisions.

| Planned directory | Responsibility                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| core/             | Persistent canvas across experience scenes, renderer lifecycle, WebGL context-loss handling and recovery |
| scenes/           | Compose React Three Fiber scenes with Three.js and load only the active sequence                         |
| models/           | Load optimized GLB garments, track ownership of cached geometry and textures                             |
| camera/           | Camera rigs, responsive framing and transitions                                                          |
| lighting/         | Coordinate light and environment transitions with scene progress                                         |
| materials/        | Shared PBR materials and compressed textures                                                             |
| shaders/          | Isolated GLSL effects when built-in materials cannot meet a requirement                                  |
| animation/        | GSAP master timeline, garment animation and ScrollTrigger synchronization                                |
| effects/          | Optional post-processing with a low-cost fallback                                                        |
| performance/      | Adaptive pixel ratio, quality tiers, mobile budgets and frame-time measurement                           |
| hooks/            | Reduced-motion preference, visibility, lifecycle and context recovery                                    |
| config/           | Scene manifests, quality thresholds and timeline settings                                                |

Start with a static image or equivalent HTML. Respect reduced motion before initializing scroll-driven movement. Fall back when WebGL is unavailable or when context restoration fails. On mobile, scale texture size, effects and render resolution to measured capacity. Pause rendering outside the active experience. On unmount, cancel frames and listeners, kill timelines and triggers, and dispose owned GPU resources. Restore recoverable resources from the manifest after context loss. Validate keyboard use, reduced motion, slow connections and low-memory devices before release.
