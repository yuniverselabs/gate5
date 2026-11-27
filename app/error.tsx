"use client";

import { Button, Stack } from "@/ui";

export default function ErrorFallback({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 21 }}>
    <Stack gap="var(--nacci-space-4)" className="nacci-card">
      <p>The crossing could not be rendered.</p>
      <Button type="button" onClick={() => { window.sessionStorage.removeItem("gate-five-session"); reset(); }}>Begin again</Button>
    </Stack>
  </main>;
}
