"use client";

import { gsap, useGSAP } from "@/lib/gsap";
import { OUT, SWAP, prefersReducedMotion } from "@/lib/motion";
import Image from "next/image";
import { useRef } from "react";
import { nav } from "@/content/hero";
import { COLOR } from "@/lib/colors";

const TOP = 8; // px: at or above this, the page counts as "at the top"
const IDLE_HIDE = 2.5; // seconds without scrolling before the solid bar tucks away

/**
 * Top nav with three states:
 * - At the top: transparent, Shadow Grey text, the normal lockup (as in the hero).
 * - Once you scroll: it morphs into a clay pill with Snow text and the reversed lockup
 *   (LOGO.md's approved alternate: everything Snow on clay).
 * - Sitting still for a few seconds: the pill slides up out of view; any scroll brings it back.
 *   It only turns transparent again at the very top. It never hides while hovered or focused.
 */
export function SceneNav() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    (_ctx, contextSafe) => {
      const header = root.current!;
      const q = gsap.utils.selector(header);
      const reduced = prefersReducedMotion();
      const d = (s: number) => (reduced ? 0 : s);

      // Solid state, as one reversible timeline: the clay layer fades in while it pulls in from the
      // full bar to a rounded pill; text and logo swap to Snow at the same time.
      const solid = gsap
        .timeline({ paused: true, defaults: { duration: d(0.45), ease: OUT } })
        .fromTo(
          q("[data-nav-bg]"),
          { autoAlpha: 0, clipPath: "inset(0px 0px 0px 0px round 0px)" },
          { autoAlpha: 1, clipPath: "inset(8px 16px 8px 16px round 999px)" },
          0,
        )
        .to(q("[data-nav-link]"), { color: COLOR.snow }, 0)
        .to(q("[data-logo=default]"), { autoAlpha: 0 }, 0)
        .to(q("[data-logo=snow]"), { autoAlpha: 1 }, 0);

      let isSolid = false;
      let hidden = false;
      let timer: number | undefined;

      const show = () => {
        if (!hidden) return;
        hidden = false;
        gsap.to(header, { yPercent: 0, duration: d(0.35), ease: OUT, overwrite: true });
      };
      const hide = () => {
        if (hidden || !isSolid || header.matches(":hover, :focus-within")) return;
        hidden = true;
        gsap.to(header, { yPercent: -110, duration: d(0.45), ease: SWAP, overwrite: true });
      };
      const armIdle = () => {
        window.clearTimeout(timer);
        if (isSolid) timer = window.setTimeout(hide, IDLE_HIDE * 1000);
      };

      const onScroll = contextSafe!(() => {
        const atTop = window.scrollY <= TOP;
        if (atTop && isSolid) {
          isSolid = false;
          header.dataset.solid = "false";
          solid.reverse();
        } else if (!atTop && !isSolid) {
          isSolid = true;
          header.dataset.solid = "true";
          solid.play();
        }
        show();
        armIdle();
      });

      // Reloaded partway down the page: start solid, no morph.
      if (window.scrollY > TOP) {
        isSolid = true;
        header.dataset.solid = "true";
        solid.progress(1);
        armIdle();
      }

      const onLeave = () => armIdle();
      const onFocus = () => show();
      window.addEventListener("scroll", onScroll, { passive: true });
      header.addEventListener("mouseleave", onLeave);
      header.addEventListener("focusin", onFocus);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("scroll", onScroll);
        header.removeEventListener("mouseleave", onLeave);
        header.removeEventListener("focusin", onFocus);
      };
    },
    { scope: root },
  );

  // Focus ring: Snow then blue on the light bar; Snow only on clay (never blue on clay).
  const ring =
    "focus-visible:outline-none focus-visible:shadow-[0_0_0_4px_var(--color-snow),0_0_0_7px_var(--color-spectrum)] group-data-[solid=true]:focus-visible:shadow-[0_0_0_3px_var(--color-snow)]";

  return (
    <header ref={root} data-solid="false" className="group fixed inset-x-0 top-0 z-50 will-change-transform">
      <div
        data-nav-bg=""
        aria-hidden="true"
        className="absolute inset-0 bg-clay shadow-[0_10px_30px_-12px_rgba(41,37,38,0.45),inset_0_0_0_1px_rgba(255,252,250,0.16)]"
        style={{ visibility: "hidden", opacity: 0 }}
      />
      <nav aria-label="Main" className="relative mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-8 xl:px-14">
        <a href="#top" className={`relative rounded-lg ${ring}`}>
          {/* Lockup W4-05, never retyped (design/logo/LOGO.md). Default and reversed, crossfaded. */}
          <Image data-logo="default" src="/brand/bridge-lockup.svg" alt="Bridge" width={128} height={29} priority />
          <Image
            data-logo="snow"
            src="/brand/bridge-lockup-snow.svg"
            alt=""
            aria-hidden="true"
            width={128}
            height={29}
            priority
            className="absolute inset-0"
            style={{ visibility: "hidden", opacity: 0 }}
          />
        </a>
        <ul className="flex items-center gap-1">
          {nav.map((item) => (
            <li key={item.href}>
              <a
                data-nav-link=""
                href={item.href}
                className={`inline-flex min-h-12 items-center rounded-full px-4 text-[16px] text-shadow-grey transition-[background-color] duration-150 hover:bg-tint group-data-[solid=true]:hover:bg-snow/15 ${ring}`}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
