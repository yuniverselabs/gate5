import type { Metadata, Viewport } from "next";
import "./globals.scss";
import "../ui/styles/tokens.css";
import "../ui/styles/base.css";
import "../ui/styles/layout.scss";
import { LegalFooter } from "@/components/LegalFooter/LegalFooter";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { SITE_NAME } from "@/lib/siteContent";

export const metadata: Metadata = {
  ...pageMetadata("/"),
  ...(siteUrl ? { metadataBase: new URL(`${siteUrl}/`) } : {}),
  applicationName: SITE_NAME,
  category: "art",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#100f0e",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="nacci-root gate-five-theme">{children}<LegalFooter /></body>
    </html>
  );
}
