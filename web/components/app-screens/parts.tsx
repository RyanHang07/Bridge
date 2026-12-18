// Small pieces shared by the landing page's phone screens.

import { citeText } from "@/content/demo/case1";

/** Text split into words, so How it works can stream them in. */
export function Words({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={i} data-word="">
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

export function Check({ className }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className={className}>
      <path d="M3 7.4l2.6 2.6L11 4.6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The family's heading, as in the app: a small line, then Sora. */
export function Head({ eyebrow, title, eyebrowClass = "" }: { eyebrow: string; title: string; eyebrowClass?: string }) {
  return (
    <>
      <p className={`text-[12px] leading-snug font-medium text-smoky-rose ${eyebrowClass}`}>{eyebrow}</p>
      <h3 className="mt-0.5 font-display text-[19px] leading-[1.2] tracking-[-0.02em] text-shadow-grey">{title}</h3>
    </>
  );
}

/** The app's inline source, "[11–12]", without its button. */
export function CiteText({ lines }: { lines: number[] }) {
  return <span className="ml-1 font-mono text-[11px] whitespace-nowrap text-smoky-rose">[{citeText(lines)}]</span>;
}

/** Looks like the app's buttons, but is only a picture of one. */
export const fakeButton = {
  primary: "flex h-12 flex-none items-center justify-center rounded-[14px] bg-clay px-3 text-center text-[14.5px] font-medium text-white shadow-[0_2px_0_rgba(41,37,38,0.22)]",
  secondary: "flex h-11 flex-none items-center justify-center rounded-[14px] border border-line bg-white px-3 text-[14.5px] font-medium text-shadow-grey shadow-[0_2px_0_rgba(41,37,38,0.22)]",
};

export const layer = "absolute inset-0 flex flex-col px-5 pt-11 pb-5";
export const hiddenLayer = { visibility: "hidden" } as const;
