import { OpeningScene } from "@/components/OpeningScene/OpeningScene";
import { artworkStructuredData, serializeStructuredData, publicPath, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/gate-five/");

export default function GateFive() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(artworkStructuredData()) }} />
    <OpeningScene />
    <noscript><p>The interactive crossing needs JavaScript. <a href={publicPath("/about/")}>Read about the artwork and all five gates</a> without it.</p></noscript>
  </>;
}
