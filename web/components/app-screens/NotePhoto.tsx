import { noteLines } from "@/content/demo/case1";

// Page 1 of the Case 1 visit note, drawn as a photo of paper. Line 1 is the SYNTHETIC mark, as on the source.
// Set in Hanken, not the mono: Ubuntu Sans Mono is kept for source lines only.
export function NotePhoto() {
  const [synthetic, ...lines] = noteLines.filter((l) => l.n <= 19);
  return (
    <div className="w-[300px] rounded-[6px] bg-paper px-5 pt-4 pb-5 shadow-[0_1px_1px_rgba(41,37,38,0.08),0_24px_44px_-22px_rgba(41,37,38,0.55)]">
      <span className="inline-block rounded-[3px] border-[1.5px] border-smoky-rose px-1.5 text-[10px] font-semibold tracking-[0.08em] text-smoky-rose">
        {synthetic.text}
      </span>
      <ol className="mt-2 text-[9.5px] leading-[1.5] text-ink">
        {lines.map((l) => (
          <li key={l.n} className="whitespace-pre">
            {l.text}
          </li>
        ))}
      </ol>
    </div>
  );
}
