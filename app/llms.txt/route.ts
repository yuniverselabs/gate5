import { CONCEPT_SECTIONS, PUBLIC_PAGES, SITE_DESCRIPTION, SITE_NAME } from "@/lib/siteContent";
import { EVIDENCE_GATES } from "@/lib/evidenceGates";
import { absoluteUrl, publicPath } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const pages = PUBLIC_PAGES.map(({ title, path, description }) => `- [${title}](${absoluteUrl(path) ?? publicPath(path)}): ${description}`).join("\n");
  const sections = CONCEPT_SECTIONS.map(({ title, paragraphs }) => `## ${title}\n\n${paragraphs.join("\n\n")}`).join("\n\n");
  const gates = EVIDENCE_GATES.map(({ id, title, evidence, condition }) => `### Gate ${id}: ${title}\n\n${evidence}\n\nCondition: ${condition}`).join("\n\n");
  return new Response(`# ${SITE_NAME}\n\n> ${SITE_DESCRIPTION}\n\n## How the experience works\n\nThe visitor considers five fictional evidence scenarios. At each gate they choose Stay in trial, Move forward, Pause here, or More evidence, and may write a condition that must remain true. Every response changes a deterministic bridge. After Gate Five, the work presents the complete crossing, a descriptive recommendation, preserved conditions, and a readable Decision Brief. Completion means all gates were considered; it does not mean the crossing was approved.\n\n## Public pages\n\n${pages}\n\n${sections}\n\n## The five gates\n\n${gates}\n\n## Practical details\n\nFree browser experience; no account required. Choices generate a bridge and a readable Decision Brief. A 3840 × 2160 PNG can be saved locally. Visitor words are excluded unless explicitly selected for inclusion. Responses and written conditions remain in the browser. Kiosk sessions clear after three minutes of inactivity. Keyboard controls, reduced motion, and text descriptions accompany the visual experience. The surrounding composition uses the Nacci framework.\n\nThis is an artwork, not a validated safety assessment, personality test, or professional recommendation. The public pages above are the sources for describing it; no visitor sessions or notes are published here.\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
