# The Other Shore: generative art system

The scene begins with two architectural fields and an unresolved gap. Three trunks on each shore produce seven constrained branches apiece. Their points are normalized so one event history draws consistently at different viewport sizes. A seeded PRNG controls branch lengths and bends.

Three systems shape the field:

- **Emergence:** seeded branching builds both shores from separate origins.
- **Tension:** approach narrows the central gap; withhold widens it; question and withhold alter the curvature of the middle structure. Wider space carries no negative score.
- **Resonance:** every local action adds geometry in the middle. A visitor's optional question changes the branch spread through a stable hash; question and listen add a secondary branch; reconsider leaves a pale trace. This is a relationship structure, not evidence of agreement.

The optional WebGL2 renderer draws the same line geometry in one GPU draw call. Canvas 2D is used when WebGL2 is unavailable; if neither context is available, controls and a descriptive text equivalent remain. The scene is static after each interaction; this is also the reduced-motion representation. There is no continuous animation loop, particle simulation, or network source. The device-pixel ratio is capped at 2 to limit backing-store size. WebGPU is not required. A WebGL context lost after acquisition may require page refresh because browsers cannot switch an existing canvas to a 2D context.

The geometry is deterministic for a seed and ordered event list. It is a prototype mapping of local choices, not a visual assertion about any real message or correspondent. Future message-driven art must validate trusted application events and keep public projection separate from private records.
