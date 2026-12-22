import { devOnly } from "@/lib/dev-only";

// A working page, not part of the public site.
export default function Layout({ children }: { children: React.ReactNode }) {
  devOnly();
  return children;
}
