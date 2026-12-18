import { notFound } from "next/navigation";

/** Working pages (/demo, /designs) exist only under `next dev`. Any production build answers 404. */
export function devOnly() {
  if (process.env.NODE_ENV === "production") notFound();
}
