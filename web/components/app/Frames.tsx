// Device frames for the designs board and the app's view switch.

import type { ReactNode } from "react";

const ring = "focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_3px_var(--color-spectrum)]";

/** `fit` is the app's own frame: it fits the window's height, and on a real phone it drops the bezel and fills the screen. */
export function PhoneFrame({ children, label, fit }: { children: ReactNode; label?: string; fit?: boolean }) {
  if (fit) {
    return (
      <div data-frame="phone" className="relative w-full md:w-full md:max-w-[390px] md:self-center md:rounded-[48px] md:bg-shadow-grey md:p-[10px] md:shadow-[0_24px_60px_-28px_rgba(41,37,38,0.45)]">
        <div className="relative h-[calc(100svh-var(--chrome))] overflow-hidden bg-snow md:h-[clamp(430px,calc(100svh-var(--chrome)),780px)] md:rounded-[38px]">
          <div className="absolute top-2.5 left-1/2 z-10 hidden h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-shadow-grey md:block" aria-hidden="true" />
          {/* Scrolled text stays clear of the camera cutout. */}
          <div className="absolute inset-x-0 top-0 z-[5] hidden h-11 bg-snow md:block" aria-hidden="true" />
          <div data-screen="" role="region" aria-label={label} tabIndex={0} className={`h-full scroll-pb-24 overflow-y-auto pt-4 md:rounded-[38px] md:pt-12 ${ring}`}>
            {children}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative w-[390px] shrink-0 rounded-[48px] bg-shadow-grey p-[10px] shadow-[0_24px_60px_-28px_rgba(41,37,38,0.45)]">
      <div className="relative h-[780px] overflow-hidden rounded-[38px] bg-snow" aria-label={label}>
        <div className="absolute top-2.5 left-1/2 z-10 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-shadow-grey" aria-hidden="true" />
        <div className="h-full overflow-y-auto pt-12">{children}</div>
      </div>
    </div>
  );
}

/** The app's desktop layout: the same screens, wide. */
export function DesktopLayout({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div data-frame="desktop" className="w-full overflow-hidden rounded-[22px] border border-line bg-snow shadow-[0_24px_60px_-34px_rgba(41,37,38,0.4)]">
      <div data-screen="" role="region" aria-label={label} tabIndex={0} className={`h-[clamp(448px,calc(100svh-var(--chrome)+18px),798px)] scroll-pb-28 overflow-y-auto rounded-[22px] ${ring}`}>
        {children}
      </div>
    </div>
  );
}

export function DesktopFrame({ children, url = "bridge.app/demo" }: { children: ReactNode; url?: string }) {
  return (
    <div className="w-full max-w-[1200px] overflow-hidden rounded-[18px] border border-line bg-white shadow-[0_24px_60px_-34px_rgba(41,37,38,0.4)]">
      <div className="flex h-10 items-center gap-2 border-b border-line bg-[#F7F2EF] px-4" aria-hidden="true">
        <span className="size-3 rounded-full bg-[#E3D6D1]" />
        <span className="size-3 rounded-full bg-[#E3D6D1]" />
        <span className="size-3 rounded-full bg-[#E3D6D1]" />
        <span className="ml-4 rounded-md bg-white px-3 py-1 font-mono text-[11.5px] text-smoky-rose">{url}</span>
      </div>
      <div className="h-[720px] overflow-y-auto bg-snow">{children}</div>
    </div>
  );
}

/** A captioned frame on the board. */
export function Artboard({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <figure id={id} className="flex flex-col gap-3">
      <figcaption>
        <span className="font-mono text-[12px] text-smoky-rose">{id}</span>
        <span className="ml-2 text-[15px] font-semibold text-shadow-grey">{title}</span>
        {note ? <span className="mt-0.5 block max-w-[390px] text-[13px] leading-snug text-body">{note}</span> : null}
      </figcaption>
      {children}
    </figure>
  );
}
