import type { Metadata } from "next";
import { ObservatoryPlatform } from "@/components/ObservatoryPlatform/ObservatoryPlatform";

export const metadata: Metadata = {
  title: "System Gates — The Observatory",
  robots: { index: false, follow: false },
};
export default function SystemPage() {
  return <ObservatoryPlatform initialView="system" />;
}
