// Device frames for the designs board and the app's view switch.

import type { ReactNode } from "react";

export function PhoneFrame({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="relative w-[390px] shrink-0 rounded-[48px] bg-shadow-grey p-[10px] shadow-[0_24px_60px_-28px_rgba(41,37,38,0.45)]">
      <div className="relative h-[780px] overflow-hidden rounded-[38px] bg-snow" aria-label={label}>
        <div className="absolute top-2.5 left-1/2 z-10 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-shadow-grey" aria-hidden="true" />
        <div className="h-full overflow-y-auto pt-12">{children}</div>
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
