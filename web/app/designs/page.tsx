import type { Metadata } from "next";
import { Board } from "@/components/designs/Board";

// The designs board: screens, components and the talking logo in one place. Development only.
export const metadata: Metadata = {
  title: "Bridge designs",
  robots: { index: false, follow: false },
};

export default function DesignsPage() {
  return <Board />;
}
