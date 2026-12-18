import type { Metadata } from "next";
import { OwnShell } from "@/components/app/own/OwnShell";
import { own } from "@/content/own";

export const metadata: Metadata = { title: own.pageTitle, description: own.description };

export default function Page() {
  return <OwnShell />;
}
