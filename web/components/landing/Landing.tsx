import { DitherFooter } from "@/components/landing/DitherFooter";
import { CardCarousel } from "@/components/landing/cards/CardCarousel";
import { Credibility } from "@/components/landing/Credibility";
import { HeroScene } from "@/components/landing/hero/HeroScene";
import { Loader } from "@/components/landing/Loader";
import { SceneNav } from "@/components/landing/SceneNav";
import { SmoothScroll } from "@/components/landing/SmoothScroll";

// Landing page (docs/SCOPE-hero-mark-scene.md, docs/SCOPE-landing-rest.md). The hero is the mark
// scene: the loader mark flies into it, vines grow, the family of birds arrives, and scrolling
// carries the mark onto Mom's phone and into How it works (its anchor lives inside the scene).
// Then the cards, the credibility section and the dither footer.
// SmoothScroll must come before Loader: the loader pauses Lenis during the hand-off.
export function Landing() {
  return (
    <>
      <SmoothScroll />
      <Loader />
      <SceneNav />
      <main>
        <HeroScene />
        <CardCarousel />
        <Credibility />
      </main>
      <DitherFooter />
    </>
  );
}
