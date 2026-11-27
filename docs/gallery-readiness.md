# Gate Five Gallery Readiness

## Recommended hardware

- A current laptop or small desktop with dedicated power
- A 1080p or higher 16:9 display or projector
- Touchscreen optional; keyboard access should remain available
- A current Chromium, Safari, or Firefox browser

No specialized or expensive hardware is required. Test the actual display and input device before opening.

## Launch procedure

1. Run `npm run validate` and deploy the contents of `out/` using the procedure in [`HOSTGATOR_DEPLOYMENT.md`](../HOSTGATOR_DEPLOYMENT.md), or serve the same contents at a local `/gatefive/` mount.
2. Open `/gatefive/?kiosk=true`.
3. Enter browser fullscreen manually or launch the browser in its supported kiosk mode.
4. Disable operating-system sleep and display timeout; keep the host connected to power.
5. Confirm sound is off—the work has no audio requirement.
6. Complete one mixed-response test session and save an artwork.
7. Select Restart and verify the opening scene contains no previous responses or words.
8. Leave a test session idle and confirm the warning at 2:40 and reset at 3:00.

The public Gallery uses PostgreSQL publication and rights records. Next.js serves the current list in pages of 24 and checks publication before delivering either image size. Review each work and test withdrawal on the protected deployment before releasing the collection.

## Kiosk URL

Use `/gate-five/?kiosk=true` on the Vercel site. Local development supports a debug panel. Production disables it. The private operator Observatory is at `/observatory/`.

## Operator reset

The persistent Restart control is available throughout kiosk mode. If a session contains responses or words, it asks for confirmation before erasing them. An empty opening scene resets immediately.

## Privacy behavior

Kiosk inactivity is based on wall-clock time. Pointer, touch, and keyboard activity renew the session; Canvas animation does not. A 20-second warning appears before reset. If the document is hidden past its deadline, visibility recovery evaluates the elapsed wall time and clears the session. Reset removes responses, notes, completion state, export status, and the prior session identifier before returning to the opening.

## Fullscreen, resize, and projection

- Fullscreen is never requested automatically; operators invoke it through the browser or launch configuration.
- Canvas DPR is capped at 2 to limit long-running GPU and memory cost.
- Geometry remains seeded to the session while viewport mapping, support density, and Canvas pixels respond to resizing.
- Use a dark room where practical. Projectors with washed-out blacks may reduce atmospheric detail, so verify terminal edges, focus indicators, and muted text on the actual surface.
- Keep browser zoom at 100% for projection framing, but confirm the interface remains usable at 200% for accessibility.
- Check overscan so shore labels and controls remain visible.

## Failure recovery

Refresh restores a valid versioned browser session. Malformed or incompatible session records are discarded. If the Canvas cannot render, gate controls, the textual bridge description, interpretation, and Decision Brief remain available. For a persistent failure, use Begin again, then refresh the static application. Raw error details are not shown publicly.

## End-of-day procedure

1. Restart the installation and confirm the clean opening.
2. Close the browser.
3. Stop the local static server if it is not managed automatically.
4. Periodically restart the host according to venue practice and install browser/OS security updates after testing them.

## Accessibility

Gate Five supports keyboard interaction, labeled controls, 44-pixel touch targets, reduced motion, visible focus, live reset/export/copy status, and a text equivalent for the Canvas. Keep a keyboard available or provide staff assistance even when the primary interface is touch. Review the public Accessibility Statement and test with the venue’s actual input configuration.
