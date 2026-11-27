"use client";

import { useEffect, useRef, useState } from "react";
import { adPlacementReady, monetizationConfig } from "@/lib/monetization";

declare global { interface Window { adsbygoogle?: object[] } }

export function AdSlot({ placementId, consentGranted = false }: { placementId?: string; consentGranted?: boolean }) {
  const slot = useRef<HTMLModElement>(null);
  const [visible, setVisible] = useState(false);
  const ready = adPlacementReady(placementId, consentGranted);

  useEffect(() => {
    if (!ready || !slot.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setVisible(true); observer.disconnect(); } }, { rootMargin: "200px" });
    observer.observe(slot.current);
    return () => observer.disconnect();
  }, [ready]);

  useEffect(() => {
    if (!ready || !visible || !monetizationConfig.publisherId) return;
    const scriptId = "gatefive-adsense-script";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${monetizationConfig.publisherId}`;
      document.head.appendChild(script);
    }
    const push = () => { window.adsbygoogle = window.adsbygoogle || []; window.adsbygoogle.push({}); };
    if (script.dataset.loaded === "true") push();
    else script.addEventListener("load", () => { script!.dataset.loaded = "true"; push(); }, { once: true });
  }, [ready, visible]);

  if (!ready) return null;
  return <aside aria-label="Advertisement" style={{ minHeight: 250 }}><ins ref={slot} className="adsbygoogle" style={{ display: "block", minHeight: 250 }} data-ad-client={monetizationConfig.publisherId ?? undefined} data-ad-slot={placementId} data-ad-format="auto" data-full-width-responsive="true" /></aside>;
}
