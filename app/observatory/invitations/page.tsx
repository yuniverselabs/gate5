import type { Metadata } from "next";
import { ObservatoryPlatform } from "@/components/ObservatoryPlatform/ObservatoryPlatform";

export const metadata: Metadata = {
  title: "Agent Invitations — The Observatory",
  robots: { index: false, follow: false },
};
export default function InvitationsPage() {
  return <ObservatoryPlatform initialView="invitations" />;
}
