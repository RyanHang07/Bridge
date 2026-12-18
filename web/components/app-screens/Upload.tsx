import { upload } from "@/content/app";
import { NotePhoto } from "./NotePhoto";
import { Head } from "./parts";

// A landing page phone screen (How it works). Compact, but its words and facts come from the app's own
// files (content/app.ts, content/demo/case1.ts), so the two can't drift apart (Ryan, Dec 18).
// Markup only, nothing here can be focused: How it works owns the motion and finds these by data attributes.
// The phone is 270 x 580 inside, 270 x 480 under 768 px, so a few extras show on the taller one only.

/** 1 · Upload. Lives in the hero's app layer, which opens from the icon: the photo lands, then Bridge reads it. */
export function UploadScreen() {
  return (
    <>
      <Head eyebrow={upload.eyebrow} title={upload.title} />
      <div className="relative mt-4 grid h-[190px] place-items-center rounded-[20px] border-2 border-dashed border-clay/35 bg-tint text-center">
        <div className="flex flex-col items-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-white text-clay">
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="12" cy="13.2" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </span>
          <span className="mt-2.5 text-[15px] font-semibold text-shadow-grey">{upload.slot}</span>
          <span className="mt-0.5 text-[12.5px] text-smoky-rose">{upload.slotHint}</span>
        </div>
        <div data-up-photo="" className="absolute -inset-0.5 overflow-hidden rounded-[20px] bg-paper text-left" style={{ visibility: "hidden" }}>
          <div className="origin-top-left scale-[0.78]">
            <NotePhoto />
          </div>
        </div>
      </div>
      <div data-up-row="" className="mt-3 rounded-2xl border border-line bg-white px-4 py-3" style={{ visibility: "hidden" }}>
        <p className="truncate text-[14px] font-semibold text-shadow-grey">{upload.fileName}</p>
        <p className="mt-0.5 text-[12.5px] text-smoky-rose">{upload.reading}</p>
        <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-line">
          <div data-up-bar="" className="h-full origin-left rounded-full bg-clay" />
        </div>
      </div>
    </>
  );
}
