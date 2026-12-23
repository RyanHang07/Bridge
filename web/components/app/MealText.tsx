// Makes "with meals" stand out inside a dose: bold, with a small plate: it's part of
// how to take the medicine, and easy to miss. The words never change, so the voice clips still match the card.

import { Fragment, type ReactNode } from "react";
import { splitMeal } from "@/lib/meal";

function PlateIcon() {
  return (
    <svg data-meal-icon="" viewBox="0 0 20 20" aria-hidden="true" className="mr-[0.22em] inline-block size-[1.05em] align-[-0.17em] text-clay">
      <circle cx="10" cy="10" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2.6 3v3.6a1.4 1.4 0 002.8 0V3M4 8v9M17.4 17V3c-1.6.6-2.2 2.6-2.2 4.8 0 1.6.8 2.4 2.2 2.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The plate never ends a line on its own, and a short phrase stays in one piece. */
function Meal({ text, render, icon }: { text: string; render: (s: string) => ReactNode; icon: ReactNode }) {
  const cut = text.length <= 14 ? text.length : text.indexOf(" ");
  return (
    <b data-meal="" className="font-bold">
      <span className="whitespace-nowrap">
        {icon}
        {render(text.slice(0, cut))}
      </span>
      {cut < text.length ? <> {render(text.slice(cut + 1))}</> : null}
    </b>
  );
}

/** `render`: how each piece of text is drawn (the landing page streams its words in). `icon` wraps the plate the same way. */
export function MealText({ text, render = (s) => s, icon = (n) => n }: { text: string; render?: (s: string) => ReactNode; icon?: (n: ReactNode) => ReactNode }) {
  return (
    <>
      {splitMeal(text).map((bit, i) =>
        bit.meal ? (
          <Meal key={i} text={bit.text} render={render} icon={icon(<PlateIcon />)} />
        ) : (
          <Fragment key={i}>{render(bit.text)}</Fragment>
        ),
      )}
    </>
  );
}
