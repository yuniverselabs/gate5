import type { Metadata } from "next";
import { ObservatoryPlatform } from "@/components/ObservatoryPlatform/ObservatoryPlatform";

export const metadata: Metadata = { title: "Translation Desk — The Observatory", robots: { index: false, follow: false } };
export default function TranslatorPage() { return <ObservatoryPlatform initialView="translator" />; }
