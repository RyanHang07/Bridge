// Landing page copy that isn't tied to one section's content file: the hero button, the motion
// toggle, the phone's home screen and the footer. Ryan writes the final words.
import { nav } from "./hero";

/** The way into the app (demo mode). */
export const demoCta = { label: "Try the demo", href: "/app" } as const;

export const heroCta = { label: "See how it works", href: "#how-it-works" } as const;

/** The idle motion's pause button (motion rules: idle past 5 s gets a visible pause). */
export const motionToggle = { pause: "Pause motion", play: "Play motion" } as const;

/** Mom's home screen before the Bridge icon lands. The empty string is the slot it lands in. */
export const homeScreen = {
  apps: ["Photos", "Calendar", "Messages", "Camera", "Clock", "Notes", "", "Maps", "Weather", "Mail", "Music", "Settings"],
  bridge: "Bridge",
} as const;

export const footer = {
  heading: "Bridge",
  columns: [
    { title: "Bridge", links: nav },
    {
      title: "More",
      links: [
        demoCta,
        { label: "The research", href: "#research-title" },
        { label: "References", href: "/references" },
        { label: "Ryan Hang", href: "https://ryanhang.io" },
        { label: "Back to top", href: "#top" },
      ],
    },
  ],
  note: "Bridge is a portfolio demo by Ryan Hang. Synthetic data only.",
} as const;
