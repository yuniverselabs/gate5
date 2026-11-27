import type { Metadata } from "next";
import { ObservatoryPlatform } from "@/components/ObservatoryPlatform/ObservatoryPlatform";

export const metadata: Metadata = { title: "The Observatory — Private Operations", robots: { index: false, follow: false } };
export default function ObservatoryPage() { return <ObservatoryPlatform />; }
