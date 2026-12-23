"use client";

// Form pieces for own-key mode.

import { useId, type ReactNode } from "react";
import { ActionBar } from "../ui";

export const inputClass =
  "h-[52px] w-full rounded-[14px] border-[1.5px] border-line bg-white px-3.5 text-[16px] text-shadow-grey outline-none placeholder:text-smoky-rose focus-visible:border-spectrum focus-visible:shadow-[0_0_0_3px_#E6E6FF]";

export function Field({ label, hint, children }: { label: string; hint?: string; children: (p: { id: string; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14.5px] font-semibold text-shadow-grey">
        {label}
      </label>
      {children({ id, "aria-describedby": hint ? `${id}-h` : undefined })}
      {hint ? (
        <p id={`${id}-h`} className="text-[13px] leading-snug text-smoky-rose">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-[#F0D9A8] bg-[#FFF6E5] px-3.5 py-3 text-[14.5px] leading-snug text-[#5C3D00]">
      {children}
    </p>
  );
}

/** One of your screens: what it says, then the way on, pinned where the demo has it. */
export function Page({ view, wide, bar, lead, aside, children }: { view: "phone" | "desktop"; wide?: boolean; bar?: ReactNode; lead?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className={view === "phone" ? "flex flex-1 flex-col gap-4 px-5 pt-4 pb-6" : `mx-auto flex w-full flex-1 flex-col gap-4 px-8 pt-8 pb-8 ${wide ? "max-w-[980px]" : "max-w-[600px]"}`}>{children}</div>
      {bar ? (
        <ActionBar view={view} lead={lead} aside={aside}>
          {bar}
        </ActionBar>
      ) : null}
    </>
  );
}
