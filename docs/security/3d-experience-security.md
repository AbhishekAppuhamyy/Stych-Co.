# 3d experience security

Planned controls. Verify at the first part that introduces the affected data or operation.

The immersive stych&co landing page introduces additional performance and asset-related security requirements.

Audit:

- Three.js.
- React Three Fiber.
- Drei.
- GSAP.
- ScrollTrigger.
- Lenis if used.
- Model loaders.
- Texture loaders.
- Custom shaders.
- External asset URLs.
- WebGL lifecycle management.
- Browser resource usage.

Requirements:

- Use trusted and reviewed GLB/glTF assets.
- Do not load arbitrary customer-provided 3D models into production scenes.
- Validate model file formats and sizes.
- Restrict external asset references.
- Allow only approved asset origins.
- Limit texture dimensions.
- Limit geometry complexity.
- Limit animation and memory budgets.
- Avoid unsafe dynamic shader generation.
- Dispose GPU resources correctly.
- Dispose animation timelines.
- Remove event listeners when no longer required.
- Handle WebGL context loss.
- Handle asset-loading failures.
- Provide reduced-motion support.
- Provide static fallbacks.
- Prevent excessive CPU and GPU resource consumption.
- Pause unnecessary rendering when content is not visible.
- Do not reveal sensitive device fingerprinting information unnecessarily.

Keep all essential shopping functionality outside the 3D canvas.

The failure of WebGL must not prevent access to the storefront, products, cart or checkout.

Review browser security policies for required model, image, video and shader resources.

Do not weaken the entire site's CSP to accommodate an unnecessary 3D feature.
