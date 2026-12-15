import { phone } from "@/content/hero";
import { NotePhoto } from "./NotePhoto";

// Upload step pieces on Mom's phone (the hero's app layer, step 1 of How it works).
// Markup only: the hero and How it works own the motion and find these by their data attributes.
// Every string comes from content/hero.ts (Case 1 only).

/** Step 1's extra: the note photo lands in the slot, then Bridge reads it. Lives in the hero's app layer. */
export function UploadPhoto() {
  return (
    <div data-up-photo="" className="absolute inset-0 overflow-hidden rounded-2xl bg-paper" style={{ visibility: "hidden" }}>
      <div className="origin-top-left translate-x-[6px] scale-[0.74]">
        <NotePhoto />
      </div>
    </div>
  );
}

export function UploadRow() {
  return (
    <div data-up-row="" className="mt-4 flex items-center gap-3" style={{ visibility: "hidden" }}>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-shadow-grey">{phone.newVisit.fileName}</p>
        <p className="mt-0.5 text-[12.5px] text-smoky-rose">{phone.newVisit.reading}</p>
        <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-line">
          <div data-up-bar="" className="h-full origin-left rounded-full bg-clay" />
        </div>
      </div>
    </div>
  );
}
