import type { Metadata } from "next";
import { Hanken_Grotesk, Sora, Ubuntu_Sans_Mono } from "next/font/google";
import { PageWipe } from "@/components/PageWipe";
import "./globals.css";

// Type system (design/type-pairings.md, locked Dec 11): three families, one job each.
// Sora: family-facing headlines only, one weight. No full Vietnamese, so never on Bà's screens.
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: "500",
});

// Hanken Grotesk: body, UI and all of Bà's screens. The vietnamese subset keeps diacritics crisp.
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin", "vietnamese"],
});

// Ubuntu Sans Mono: source lines only ("From note, lines 11 to 12").
const ubuntuMono = Ubuntu_Sans_Mono({
  variable: "--font-ubuntu-mono",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Bridge",
  description:
    "Bridge turns a photo of the doctor's note into a plain summary for the family, and medicine cards for your loved one in their own language.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sora.variable} ${hanken.variable} ${ubuntuMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <PageWipe />
      </body>
    </html>
  );
}
