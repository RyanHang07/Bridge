import type { Metadata } from "next";
import { references as r } from "@/content/credibility";

export const metadata: Metadata = { title: "References · Bridge" };

// Full citations for every study the landing page uses. Numbers match the research cards.
export default function ReferencesPage() {
  return (
    <main className="min-h-svh bg-snow px-8 py-20 max-md:px-5 max-md:py-10 xl:px-14">
      <div className="mx-auto max-w-[760px]">
        <a
          href={r.back.href}
          className="inline-flex min-h-12 items-center font-mono text-[14px] text-clay underline decoration-clay/30 underline-offset-4 hover:decoration-clay focus-visible:shadow-[0_0_0_3px_#FFFCFA,0_0_0_6px_#4F4FFF] focus-visible:outline-none"
        >
          ← {r.back.label}
        </a>
        <h1 className="mt-8 font-display text-[48px] max-md:text-[38px] leading-[1.05] tracking-[-0.04em] text-shadow-grey">{r.title}</h1>
        <p className="mt-4 text-[18px] leading-[1.5] text-body">{r.intro}</p>
        <ol className="mt-12 space-y-8">
          {r.items.map((it) => (
            <li key={it.n} id={`ref-${it.n}`} className="grid grid-cols-[40px_1fr] gap-2 max-md:grid-cols-[32px_1fr] border-t border-shadow-grey/10 pt-6">
              <span className="font-mono text-[14px] text-clay">[{it.n}]</span>
              <div>
                <p className="text-[17px] leading-[1.55] text-shadow-grey">{it.cite}</p>
                <p className="mt-2 text-[15px] leading-[1.5] text-body">Used for: {it.used}</p>
                <a
                  href={it.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex min-h-12 items-center break-all font-mono text-[13px] text-clay underline decoration-clay/30 underline-offset-4 hover:decoration-clay focus-visible:shadow-[0_0_0_3px_#FFFCFA,0_0_0_6px_#4F4FFF] focus-visible:outline-none"
                >
                  {it.href.replace(/^https?:\/\//, "")}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
