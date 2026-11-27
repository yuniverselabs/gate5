import type { Metadata } from "next";
import { RelayBoard } from "@/components/RelayBoard/RelayBoard";

export const metadata: Metadata = { title: "The Relay — Registered Integrations", robots: { index: false, follow: false } };
export default function RelayPage() { return <RelayBoard />; }
