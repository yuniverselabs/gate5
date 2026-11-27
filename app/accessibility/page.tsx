import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/LegalPage/LegalPage";
import { legalContactEmail, legalEffectiveDate } from "@/lib/legal";

export const metadata = pageMetadata("/accessibility/");

export default function AccessibilityPage() {
  return <LegalPage eyebrow="ACCESSIBILITY" title="The crossing has a textual path." lede="Gate Five is designed so its choices and conclusions remain understandable without seeing the Canvas or relying on motion, color, a pointer, or sound." date={legalEffectiveDate}>
    <LegalSection number="01" title="Accessibility goal"><p>WCAG 2.2 Level AA is the project’s design target. This is a goal rather than a claim of certified conformance; automated checks cannot identify every barrier, and formal assistive-technology testing remains advisable before a public exhibition.</p></LegalSection>
    <LegalSection number="02" title="Measures included"><ul><li>Keyboard-operable gates, disclosures, export, copy, restart, and kiosk-warning controls.</li><li>Visible focus treatment and minimum 44-pixel touch targets.</li><li>Labeled radio choices and written-condition fields.</li><li>Semantic headings, landmarks, status messages, and logical reading order.</li><li>Dynamic textual descriptions of generated bridge structure and final interpretation.</li><li>Reduced-motion rendering without delayed information.</li><li>Responsive layouts intended for narrow viewports and browser zoom.</li><li>A meaningful text experience if Canvas drawing is unavailable.</li></ul></LegalSection>
    <LegalSection number="03" title="Compatibility and limitations"><p>The installation targets current major browsers and common assistive technologies. Canvas artwork cannot convey every atmospheric detail nonvisually, so an equivalent structural narrative and complete Decision Brief are provided. High-resolution PNG exports are visual artifacts; the accessible interpretation remains available in the page.</p></LegalSection>
    <LegalSection number="04" title="Feedback and assistance"><p>If a barrier prevents use, email <a href={`mailto:${legalContactEmail}`}>{legalContactEmail}</a> with the page, problem, browser or assistive technology if comfortable sharing it, and the format or assistance that would help. A reasonable effort will be made to provide the information another way.</p><p>For browser-local data details, see <Link href="/privacy">Privacy</Link>.</p></LegalSection>
  </LegalPage>;
}
