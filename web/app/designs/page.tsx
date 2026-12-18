import type { Metadata } from "next";
import { Board } from "@/components/designs/Board";

// The designs board: Week 3 screens, components and the talking logo, reviewed before the app is built.
export const metadata: Metadata = {
  title: "Bridge designs",
  robots: { index: false, follow: false },
};

export default function DesignsPage() {
  return <Board />;
}
