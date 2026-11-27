import type { Metadata } from "next";
import { ObservatoryPlatform } from "@/components/ObservatoryPlatform/ObservatoryPlatform";

export const metadata: Metadata = { title: "System Controls — The Observatory", robots: { index: false, follow: false } };
export default function SettingsPage() { return <ObservatoryPlatform initialView="settings" />; }
