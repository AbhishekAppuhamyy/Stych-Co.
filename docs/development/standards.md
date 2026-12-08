# Development standards

Use UTF-8, LF, two-space indentation and the root Prettier settings. Keep framework-specific compiler settings local. Inspect peer requirements and regenerate the root lockfile with pnpm whenever dependencies change. Use a frozen installation for validation.

Use loopback binding for local development. Keep real environment files private and examples safe to publish. Keep the API response envelope consistent and test malformed, oversized and unknown requests. Update the phase report with observed responses and build results.

Preserve editable creative sources in restricted, backed-up object storage. Record source, owner, license, revision and export settings. Review optimized exports before placing small assets in storefront public directories; deliver large models, textures and video using versioned CDN URLs. Raw asset directories ignore binaries by default. Use Git LFS only after agreeing on hosting and retention.

Review changes manually. The clean script accepts known workspace locations and fixed generated paths. Stop active servers before cleaning.
