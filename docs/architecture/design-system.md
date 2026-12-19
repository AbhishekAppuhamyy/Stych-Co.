# Design System & Accessibility Foundations (Part 03)

## Design Tokens

CSS custom properties define replaceable, themeable tokens independently in each frontend:

- **Storefront (`apps/web/src/app/globals.css`)**: Restrained editorial fashion palette (`#faf9f7` warm off-white canvas, `#141413` ink foreground, `#8c6d4f` warm accent, semantic success/warning/error states, shadows, radius, motion timings, and z-index scale).
- **Admin (`apps/admin/src/index.css`)**: High-contrast, information-dense neutral palette (`#f8f9fa` canvas, `#111315` foreground, `#1d4ed8` focus/accent ring).

## Reusable UI Primitives (`src/components/ui/`)

- `Button` (variants, sizes, `loading` spinner + `aria-busy`), `Input`, `Textarea`, `Checkbox`, `Label`, `Badge`, `Separator`, `Skeleton`, `Spinner`, `Alert`, `Dialog` (focus management + `Escape` key), `FormField` (`htmlFor`, `aria-invalid`, `role="alert"`), `EmptyState`, `LoadingState`, `ErrorState`, and `Toaster` (`sonner`).

## WCAG 2.2 AA Accessibility Foundations

- Visible `focus-visible` rings, semantic landmarks (`<main>`, `<section>`, `<dialog>`), `role="alert"` / `role="status"` announcements, minimum 40–44px interactive target heights, and `@media (prefers-reduced-motion: reduce)` support.
- Automated component tests verify ARIA roles, keyboard `Escape` handling, and error announcements; full manual/browser accessibility and multi-viewport audits (320px–1920px) will continue as pages are built in Parts 09–23.
