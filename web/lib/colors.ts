// Palette for places that need a colour value in JavaScript: inline styles, GSAP tweens and SVG.
// The same values as the CSS tokens in app/globals.css (design/tokens.md). Keep the two in step;
// in class names, use the Tailwind tokens (bg-snow, text-clay...) instead.

export const COLOR = {
  snow: "#FFFCFA",
  shadowGrey: "#292526",
  clay: "#784343",
  spectrum: "#4F4FFF",
  cardDark: "#3A3435",
  tint: "#F6EEEA",
  urgent: "#C62828", // 911 only
} as const;

/** The soft lilac and blue wash on the "languages" surfaces (a How it works window and its card). */
export const LILAC_WASH = (a: string, b: string) =>
  `radial-gradient(${a}, #E7CFE0, transparent), radial-gradient(${b}, #DCDDFC, transparent), ${COLOR.tint}`;
