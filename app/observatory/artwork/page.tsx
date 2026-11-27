import type { Metadata } from "next";
import { ObservatoryPlatform } from "@/components/ObservatoryPlatform/ObservatoryPlatform";

export const metadata: Metadata = { title: "Gallery Review — The Observatory", robots: { index: false, follow: false } };
export default function ArtworkPage() { return <ObservatoryPlatform initialView="artwork" />; }
