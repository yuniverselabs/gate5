import type { Metadata } from "next";
import { ObservatoryPlatform } from "@/components/ObservatoryPlatform/ObservatoryPlatform";

export const metadata: Metadata = {
  title: "Agent Access — The Observatory",
  robots: { index: false, follow: false },
};
export default function AgentsPage() {
  return <ObservatoryPlatform initialView="agents" />;
}
