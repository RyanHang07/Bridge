import type { Metadata } from "next";
import { AppShell } from "@/components/app/AppShell";
import { shell } from "@/content/app";

export const metadata: Metadata = { title: shell.pageTitle, description: shell.description };

export default function Page() {
  return <AppShell />;
}
