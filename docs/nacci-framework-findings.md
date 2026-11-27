# Nacci Framework Findings

## Successful patterns

- The 13/8/3 responsive grid expresses the 8:5 artwork/interface relationship directly.
- Fibonacci spacing tokens create coherent rhythm across copy and controls.
- Scoped CSS custom-property overrides keep the Gate Five palette separate from framework defaults.
- Existing buttons meet the 44-pixel minimum touch target and provide visible focus.
- The current Nacci `Flow`, `Block`, `Stack`, `Cluster`, and `Section` primitives are sufficient for the Phase 2 evidence-gate composition and the opening scene.
- The 5:3 gate composition keeps the generative artwork primary while reserving a stable control region, then collapses without coupling Nacci to Canvas internals.
- A normalized Canvas scene can borrow Fibonacci span rhythm while remaining independently responsive.

## Missing capabilities

- The published `nacci-site@0.1.0` exports CSS, JavaScript, and SCSS, but not the React primitives present in the source repository.
- There is still no reusable Nacci form field primitive or single-choice group abstraction for radio-style evidence controls. Gate Five implements the accessible pattern directly in the project.
- There is no canvas-specific responsive primitive. Phase 2 uses a small project pattern with `ResizeObserver` and a dedicated bridge-description hook; this remains project-specific rather than framework-level.
- There is no ratio-aware artwork viewport or full-bleed proportional region. Gate Five still owns aspect behavior, DPR capping, and normalized artwork coordinates.

## Accessibility findings

- Core button focus styling and touch sizing are useful defaults.
- Nacci does not provide a visually-hidden utility in the audited React styles, so Gate Five adds a scoped `.sr-only` helper for the Canvas description.
- Radio-group semantics and `aria-live` messaging are handled in the project because the layout primitives do not provide a ready-made accessible survey-control wrapper.
- Focus management is still a project concern for gate transitions and modal-like panels, which should remain outside Nacci core.
- The final reveal confirmed that semantic disclosure controls compose cleanly with Nacci, but expanded-content focus and clipboard status announcements remain application concerns.

## Responsive findings

- `Block` safely coerces non-Fibonacci spans, which protects the layout grammar.
- The 8:5 wide composition collapses cleanly to full-width eight-track tablet rows and three-track mobile rows.
- The gate content remains legible at narrow viewport widths when the evidence description and control panel stack vertically.
- The final 8:5 artwork/interpretation composition becomes a clear single-column reading sequence on mobile without changing the interpretation hierarchy.

## Long-form and reveal findings

- Fibonacci spacing remains coherent when moving from sparse artwork framing to the much longer Decision Brief.
- A narrow readable measure is not currently a first-class primitive; Gate Five applies it as project CSS.
- Nacci handles artwork/text balance and responsive collapse, while reveal choreography and Canvas clarity remain deliberately project-specific.

## Documentation gaps

- The repository README describes vanilla and npm CSS/JS installation, but does not document a downloadable React template or supported React package import.
- There is no baseline test command in the Nacci package scripts.
- Nacci correctly declares Node 20.19 or newer. Building its documentation app on the local Node 20.16 runtime still succeeds, but Node emits an experimental JSON-module warning; acceptance validation should use the declared supported runtime.

## Potential reusable additions

- Publish and document a React entry point for `Section`, `Container`, `Flow`, `Block`, `Stack`, `Cluster`, `Card`, and `Button`.
- Consider a general visually-hidden utility.
- Consider a reusable radio-card or single-choice field pattern for evidence-forwarding interfaces.
- Evaluate a reusable responsive canvas wrapper only after multiple projects establish the API.
- Consider an artwork-container primitive or responsive aspect utility if another project repeats the same measurement, accessible-description, and full-bleed framing needs.
- Consider a small disclosure composition pattern only if multiple projects repeat the same expandable long-form hierarchy; browser-native semantics should remain the foundation.

## Project-specific solutions that should not enter Nacci

- Shore and incomplete-span drawing logic
- Atmospheric particles and gallery presentation
- Gate Five's scoped colors and typography
- Opening-scene and later evidence-gate state
- Session persistence and response model logic
- Temporary completion view and gate-description narration

## Version 0.1 framework recommendations

### High priority

- Publish and document stable React entry points for the existing layout and control primitives. Preserving framework source inside the project was the largest repeated integration cost.
- Add a documented visually-hidden utility. Canvas descriptions, status announcements, kiosk countdown announcements, and final narratives all need the same well-understood pattern.

### Useful future additions

- Evaluate a responsive artwork container with explicit aspect behavior, ResizeObserver guidance, and an accessible-description slot after a second project establishes the same need.
- Consider a narrow readable-measure utility for legal pages, interpretive records, and other long-form content.
- Consider reference patterns—not mandatory abstractions—for disclosures, status regions, and single-choice card groups.

### Keep project-specific

- Seeded bridge geometry, response semantics, shores, particles, lighting, export composition, and interpretation rules
- Kiosk privacy deadlines and Gate Five session schema
- Local Observatory diagnostics and gallery operator workflow
- Project palette, reveal choreography, and condition-light language
# Phase 6A finding

The Other Shore reuses `Section`, `Container`, `Flow`, `Block`, `Stack`, `Cluster`, and `Button` for an 8:5 artwork and interpretation composition. The existing 13-track Flow and mobile 3-track collapse handled this second installation without a framework change. Generative geometry remains outside Nacci.

Phase 7A found no framework change needed for the static security audit. Future private controls and Gallery layouts must be assessed when those systems exist.


## Vercel release integration

The server-rendered Gallery and the private platform share the Next.js runtime. The framework layout and generative engine remain usable when private services are unavailable. Layout checks cover desktop, tablet and phone widths. Physical-device, assistive-technology and sustained rendering checks remain part of hosted review.

The generative-art upgrade remains a local renderer layer inside the existing installation. Quality selection changes geometry density and DPR without changing interaction meaning. Reduced motion, Canvas fallback, and the text representation remain separate framework responsibilities.
