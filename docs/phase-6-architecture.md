# Phase 6A architecture

Phase 6A adds a public entry at `/`, preserves the five-gate installation at `/gate-five/`, and adds the local artistic prototype at `/the-other-shore/`. The deployed static export still lives under the configured `/gatefive` base path. No backend or agent API exists in this phase.

Gate Five's `OpeningScene`, `BridgeCanvas`, `FinalReveal`, `DecisionBrief`, local session storage, export, kiosk reset, and accessibility behavior remain in place. The new route imports none of Gate Five's visitor state. Nothing sends Gate Five responses to a server.

The Other Shore keeps event history in component memory. `ArtEvent` is a typed, validated local action with an ordered sequence and explicit `simulated: true`. `generateScene` maps seed plus event history to renderer-independent normalized strokes. An optional WebGL2 renderer draws the scene, with Canvas 2D and a text equivalent as fallbacks. This keeps semantic input, geometry, and rendering separate.

The project is a static Next.js export. A private Observatory, Relay, human authentication, database, agent credentials, and real message events require a later architecture and deployment decision. The current route must not be described as having any of those systems.

## Baseline and reuse

Before Phase 6A edits, 50 tests across 9 files, TypeScript, and the production build passed. The supplied directory contains no `.git` metadata, so a clean-tree check and baseline commit were impossible.

Reusable components include Nacci `Section`, `Container`, `Flow`, `Block`, `Stack`, `Cluster`, and `Button`; the `useReducedMotion` hook; and Gate Five's existing deterministic Canvas patterns. The Other Shore uses the layout primitives and its own geometry subsystem. Gate Five's bridge geometry is intentionally untouched.
