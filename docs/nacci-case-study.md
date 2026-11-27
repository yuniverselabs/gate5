# The Span Between: Gate Five

## Why this project

Gate Five tests whether Nacci's proportional grammar can support a quiet, unconventional digital artwork without imposing the visual language of a conventional website. Version 0.1 includes the opening, five-gate experience, generative artwork, interpretation, Decision Brief, dedicated export composition, and kiosk hardening.

## Fibonacci relationships

The primary wide-screen relationship gives the Canvas eight of thirteen tracks and the interpretive interface five. Tablet layouts become full-width eight-track rows, while mobile uses Nacci's three-track system. Vertical rhythm uses the framework's 13, 21, 34, and 55 pixel spacing tokens. Motion uses slow multiples of the framework's restrained timing language rather than attention-seeking transitions.

## Most valuable primitives

- `Flow` and `Block` keep the artwork/interface proportion explicit in JSX.
- `Section` and `Container` maintain a coherent installation frame.
- `Stack` and `Cluster` handle content rhythm and wrapping controls.
- `Button` preserves minimum touch targets and focus behavior.
- `Card` supports the optional About explanation without becoming a dashboard surface.

## What worked in Phase 1

The 13/8/3 responsive tracks translate cleanly from a wide gallery composition to a vertical phone layout. CSS custom properties make project theming possible without altering Nacci defaults.

## Generative composition

Nacci continues to govern the relationship around the custom Canvas: five of eight content tracks sit beside three control tracks during the gate sequence, with both becoming full-width rows at tablet and mobile sizes. Inside the Canvas, the five conceptual spans use implemented weights of 5, 8, 8, 13, and 13. That sequence gives later, higher-consequence gates more distance without forcing each span into a separate visual box.

Strict ratios were relaxed for terminal gaps, support spacing, and mobile density. Those details are driven by response meaning and available pixels rather than by a universal proportion. At widths of 520 pixels or less, the normalized crossing stays intact while particle and support counts reduce, the deck moves slightly upward, and CSS provides a taller readable viewport.

The useful division is clear: Nacci handles page rhythm, content widths, control placement, and responsive collapse; the pure geometry generator handles the artwork's internal normalized coordinate system. Fibonacci relationships improved the large-scale rhythm, but they were least useful for small structural details where legibility mattered more.

For nontraditional digital art, the framework works best as a quiet spatial scaffold. It does not need to understand Canvas drawing semantics to provide consistent proportions around the artwork.

## Interpretation and reveal

The final reveal returns to the established 8:5 artwork-to-text relationship: the complete bridge occupies eight tracks while interpretation occupies five. The ratio keeps the generated object dominant without relegating the recommendation and conditions to an overlay. Tablet and mobile layouts collapse both regions to full width, producing an artwork → interpretation → principle → actions → optional brief sequence.

`Section`, `Flow`, `Block`, `Stack`, and `Cluster` carry the transition from installation art to long-form text without introducing a second layout vocabulary. The Decision Brief uses a narrow readable measure and the same Fibonacci spacing tokens, but remains custom semantic content rather than a generic card. Nacci preserves rhythm successfully across the short reveal and expanded record; custom CSS is still required for restrained reveal timing, visually hidden narrative text, Canvas framing, and print-oriented brief behavior.

Focus movement and disclosure state remain application responsibilities. The framework provides useful spatial primitives but no general expandable-content or focus-management abstraction, which is appropriate unless this pattern repeats across projects.

## Friction and possible upstream work

The downloadable vanilla starter is complete, but the audited npm package does not expose the in-repository React primitives. A documented React template or package export would remove the need to preserve those source files per project. Canvas measurement and full-viewport art shells remain appropriately project-specific for now.

## Project-specific components

`BridgeCanvas`, `OpeningScene`, and `AboutPanel` belong to Gate Five. They should not move into Nacci.

## Composition

`Section` and `Container` establish the installation frame; `Flow` and `Block` express artwork-to-interface ratios; `Stack` and `Cluster` control vertical rhythm and action wrapping; `Button` supplies the shared interaction baseline. Custom CSS handles only artwork framing, atmospheric layers, fixed kiosk utilities, and legal/record reading measures.

## Ratios

The opening uses an 8:5 split across Nacci’s thirteen-track desktop grid. Evidence gates use 5:3 within the occupied composition. The final reveal returns to 8:5. Tablet regions span eight tracks and mobile regions span three. Internal bridge zones use weights 5, 8, 8, 13, and 13. Spacing uses the implemented 5, 8, 13, 21, 34, 55, and 89 pixel tokens where they remain legible.

## Responsive behavior

Desktop and gallery layouts preserve an artwork-dominant horizontal relationship. Tablet layouts stack full-width regions while keeping the bridge above its controls or interpretation. Mobile uses a three-track single-column sequence, reduced Canvas detail, 16-pixel form text to avoid input zoom, wrapping actions, and fixed kiosk panels sized against the viewport. Large-display width remains bounded by the Nacci container so text does not become disproportionately small.

## Accessibility

The complete experience pairs Canvas with a dynamic structural description, exposes native radio inputs and labels, manages heading focus between gates and reveal, announces validation/copy/export/kiosk status, supports reduced motion, and preserves a complete textual Decision Brief. Nacci’s button sizing and focus baseline were useful; narrative equivalence and state announcements remained project work.

## Framework strengths

The same small primitive set supported a sparse opening, an interactive five-step sequence, a bridge-led reveal, a long textual artifact, and legal pages. Responsive ratios stay visible in JSX, and tokenized spacing prevents the installation from turning into unrelated screens.

## Framework friction

The package does not expose the audited React source as a supported entry point. It also lacks reusable readable-measure, visually-hidden, responsive-artwork, and form-group patterns. None blocked the project, but each required local conventions that could diverge across future sites.

## Potential improvements

The strongest justified improvements are stable React exports and a visually-hidden utility. Artwork containers and disclosure/form patterns should wait for evidence from additional projects before becoming framework APIs.

## What remained project-specific

Canvas rendering, deterministic geometry, interpretation policy, PNG composition, session privacy, kiosk timing, the Observatory, and gallery operations express this artwork’s meaning and should not become Nacci primitives.

## Conclusion

Gate Five demonstrates that Nacci’s proportional layout and spacing grammar can support an unconventional interactive artwork through completion without dictating its visual language. It also identifies practical gaps around distribution, accessibility utilities, and artwork framing. Those findings come from one finished project and should guide experiments rather than imply universal framework coverage.
# Phase 6A: second visual case study

The Other Shore uses the same Nacci proportion grammar as Gate Five while changing the visual subject from a bridge to two fields and a third relationship structure. Its 8:5 Flow holds artwork beside interpretation, and its controls use Nacci spacing and Button primitives. This is an artistic prototype with local simulated events only.

Phase 7A changed no Nacci components or layout rules. Security boundary checks and documentation do not alter either installation's composition.


## Next.js release candidate

The installations retain the Nacci grid, keyboard controls and browser-based renderers. The Vercel port moves private operations and Gallery publication into server routes. Local browser checks exercise the horizontal desktop composition and stacked tablet and phone layouts through all five gates.

The version 2 Other Shore field uses Nacci and Fibonacci ratios to set branch counts, fragment lengths, density ceilings, and negative-space zones. The Third Structure remains visually independent from both originating fields while the established layout and accessible controls remain intact.
