"use client";

import { gsap, useGSAP } from "@/lib/gsap";
import { OUT, SWAP, prefersReducedMotion } from "@/lib/motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { nav, navMenu } from "@/content/hero";
import { demoCta } from "@/content/landing";
import { COLOR } from "@/lib/colors";

const TOP = 8; // px: at or above this, the page counts as "at the top"
const PILL_H = 56; // px: the pill's height, and the menu window's before it grows
const ROLLED_OUT = "translateY(110%)"; // the open menu's label, waiting below its line
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];
const IDLE_HIDE = 2.5; // seconds without scrolling before the solid bar tucks away

/**
 * Top nav with three states:
 * - At the top: transparent, Shadow Grey text, the normal lockup (as in the hero).
 * - Once you scroll: it morphs into a clay pill with Snow text and the reversed lockup
 *   (LOGO.md's approved alternate: everything Snow on clay).
 * - Sitting still for a few seconds: the pill slides up out of view; any scroll brings it back.
 *   It only turns transparent again at the very top. It never hides while hovered or focused.
 * On phones the links fold into a Menu button: the pill itself grows into the menu
 * window and turns from clay to Snow, the logo changes color in place, "Menu" rolls over to "Close",
 * the page darkens behind, and the links rise in one by one. At the top of the page there is no pill,
 * so the window fades in at the bar's place. Closing folds it back into whichever bar is there.
 */
export function SceneNav() {
  const root = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const animateMenu = useRef<((open: boolean, toPill: boolean) => void) | null>(null);
  const viaLink = useRef(false);

  const toggle = () => {
    viaLink.current = false;
    setOpen((o) => !o);
  };
  /** A link scrolls the page down, so the window folds into the clay pill even from the very top. */
  const follow = () => {
    viaLink.current = true;
    setOpen(false);
  };

  useEffect(() => animateMenu.current?.(open, viaLink.current), [open]);
  // Next keeps a page you left in memory: don't come back to an open menu.
  useEffect(() => () => setOpen(false), []);

  // While it's open the page behind holds still and can't be reached by keyboard or screen reader.
  useEffect(() => {
    if (!open) return;
    const list = root.current!.querySelector<HTMLElement>("#phone-menu")!;
    const behind = [...root.current!.parentElement!.children].filter((el) => el !== root.current && !el.hasAttribute("inert"));
    behind.forEach((el) => el.setAttribute("inert", ""));
    const close = () => {
      viaLink.current = false;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.includes(e.key)) e.preventDefault();
      if (e.key !== "Escape") return;
      close();
      menuButton.current?.focus();
    };
    const still = (e: Event) => {
      e.stopPropagation(); // Lenis listens further out
      // On a very short screen the list itself scrolls.
      const own = list.scrollHeight > list.clientHeight && list.contains(e.target as Node);
      if (!own && e.cancelable) e.preventDefault();
    };
    const wide = window.matchMedia("(min-width: 768px)");
    const opts = { passive: false, capture: true };
    document.addEventListener("keydown", onKey);
    document.addEventListener("touchmove", still, opts);
    document.addEventListener("wheel", still, opts);
    wide.addEventListener("change", close);
    return () => {
      behind.forEach((el) => el.removeAttribute("inert"));
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("touchmove", still, opts);
      document.removeEventListener("wheel", still, opts);
      wide.removeEventListener("change", close);
    };
  }, [open]);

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
        if (hidden || !isSolid || header.matches(":hover, :focus-within") || header.querySelector("[aria-expanded=true]")) return;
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

      // The phone menu. `cut` is how much of the window is still folded away: 1 is the pill, 0 is open.
      // Every tween starts from where things are, so a quick second tap turns it around mid-way.
      const win = q("[data-menu-window]")[0] as HTMLElement;
      const links = q("[data-menu-link]");
      const fold = { cut: 1 };
      gsap.set(q("[data-roll=in]"), { y: 0, yPercent: 110 }); // ROLLED_OUT, in GSAP's own terms
      const shape = () => {
        win.style.clipPath = `inset(0px 0px calc(${fold.cut * 100}% - ${fold.cut * PILL_H}px) 0px round ${PILL_H / 2}px)`;
      };
      let menu: gsap.core.Timeline | undefined;
      animateMenu.current = contextSafe!((open: boolean, viaLink: boolean) => {
        if (!open && !menu) return; // first render
        const folded = fold.cut === 1;
        const toPill = isSolid || viaLink;
        menu?.kill();
        menu = gsap.timeline();
        if (open) {
          show();
          if (folded) {
            shape();
            gsap.set(win, { visibility: "visible", opacity: isSolid ? 1 : 0, backgroundColor: isSolid ? COLOR.clay : COLOR.snow });
            gsap.set(links, { opacity: 0, y: reduced ? 0 : 18 });
          }
          menu
            .set(q("[data-nav-pill]"), { autoAlpha: 0 }, 0) // the window has taken the pill's place
            .to(q("[data-menu-scrim]"), { autoAlpha: 1, duration: d(0.45), ease: "none" }, 0)
            .to(win, { opacity: 1, duration: d(0.15), ease: "none" }, 0)
            .to(fold, { cut: 0, duration: d(0.55), ease: OUT, onUpdate: shape }, 0)
            .to(win, { backgroundColor: COLOR.snow, duration: d(0.35), ease: "none" }, 0)
            .to(q("[data-roll=out]"), { yPercent: -110, duration: d(0.4), ease: OUT }, d(0.08))
            .to(q("[data-roll=in]"), { yPercent: 0, duration: d(0.4), ease: OUT }, d(0.08))
            // Once the window is light enough: changing at the same time, the logo would match it and vanish.
            .to(q("[data-menu-logo]"), { opacity: 1, duration: d(0.16), ease: "none" }, d(0.12))
            .to(links, { opacity: 1, y: 0, duration: d(0.4), ease: OUT, stagger: d(0.05) }, d(0.16));
        } else {
          menu
            // From the top, the pill is still pulling in from the full bar: keep it hidden until the fold is done.
            .set(q("[data-nav-pill]"), { autoAlpha: 1 }, d(toPill ? 0.46 : 0))
            .to(links, { opacity: 0, duration: d(0.14), ease: "none" }, 0)
            .to(q("[data-menu-scrim]"), { autoAlpha: 0, duration: d(0.32), ease: "none" }, 0)
            .to(fold, { cut: 1, duration: d(0.36), ease: SWAP, onUpdate: shape }, 0)
            .to(win, { backgroundColor: toPill ? COLOR.clay : COLOR.snow, duration: d(0.3), ease: "none" }, d(0.06))
            .to(q("[data-roll=out]"), { yPercent: 0, duration: d(0.3), ease: OUT }, d(0.08))
            .to(q("[data-roll=in]"), { yPercent: 110, duration: d(0.3), ease: OUT }, d(0.08))
            .to(q("[data-menu-logo]"), { opacity: 0, duration: d(0.16), ease: "none" }, d(0.14))
            // By now the real pill is back underneath (or there is none, at the top).
            .to(win, { autoAlpha: 0, duration: d(0.12), ease: "none" }, d(toPill ? 0.5 : 0.3));
          armIdle();
        }
      });

      const onLeave = () => armIdle();
      const onFocus = () => show();
      window.addEventListener("scroll", onScroll, { passive: true });
      header.addEventListener("mouseleave", onLeave);
      header.addEventListener("focusin", onFocus);
      return () => {
        animateMenu.current = null;
        window.clearTimeout(timer);
        window.removeEventListener("scroll", onScroll);
        header.removeEventListener("mouseleave", onLeave);
        header.removeEventListener("focusin", onFocus);
      };
    },
    { scope: root },
  );

  // Focus ring: Snow then blue on the light bar; Snow only on clay (never blue on clay).
  const ring = `focus-visible:outline-none focus-visible:shadow-[0_0_0_4px_var(--color-snow),0_0_0_7px_var(--color-spectrum)] ${open ? "" : "group-data-[solid=true]:focus-visible:shadow-[0_0_0_3px_var(--color-snow)]"}`;

  return (
    <header ref={root} data-solid="false" className="group fixed inset-x-0 top-0 z-50 will-change-transform">
      {/* Inside the header, so its height is the screen's own: the header's transform holds fixed children. */}
      <div
        data-menu-scrim=""
        aria-hidden="true"
        onClick={toggle}
        className="absolute inset-x-0 top-0 h-lvh bg-shadow-grey/60 md:hidden"
        style={{ visibility: "hidden", opacity: 0 }}
      />
      <div data-nav-pill="" aria-hidden="true" className="absolute inset-0">
        <div
          data-nav-bg=""
          className="absolute inset-0 bg-clay shadow-[0_10px_30px_-12px_rgba(41,37,38,0.45),inset_0_0_0_1px_rgba(255,252,250,0.16)]"
          style={{ visibility: "hidden", opacity: 0 }}
        />
      </div>
      <nav aria-label="Main">
      <div className="relative z-10 mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-8 max-md:px-9 xl:px-14">
        <a href="#top" onClick={() => setOpen(false)} className={`relative shrink-0 rounded-lg max-md:flex max-md:min-h-12 max-md:items-center ${ring}`}>
          {/* The logo lockup, never retyped. Default and reversed, crossfaded; the
              open menu fades a default one in right on top, so the logo only changes color. */}
          <span className="relative block">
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
            <Image
              data-menu-logo=""
              src="/brand/bridge-lockup.svg"
              alt=""
              aria-hidden="true"
              width={128}
              height={29}
              className="absolute inset-0 md:hidden"
              style={{ opacity: 0 }}
            />
          </span>
        </a>
        <button
          ref={menuButton}
          type="button"
          data-nav-link=""
          data-menu-button=""
          aria-expanded={open}
          aria-controls="phone-menu"
          aria-label={open ? navMenu.close : navMenu.open}
          onClick={toggle}
          className={`-mr-4 inline-flex min-h-12 items-center rounded-full px-4 text-[16px] font-medium text-shadow-grey md:hidden ${ring}`}
        >
          <span aria-hidden="true" className="relative grid justify-items-end overflow-hidden">
            <span data-roll="out" className="col-start-1 row-start-1">
              {navMenu.open}
            </span>
            <span data-roll="in" className="col-start-1 row-start-1 text-shadow-grey" style={{ transform: ROLLED_OUT }}>
              {navMenu.close}
            </span>
          </span>
        </button>
        <ul className="flex items-center gap-1 max-md:hidden">
          {[...nav, demoCta].map((item) => (
            <li key={item.href} className={item === demoCta ? "max-lg:hidden" : undefined}>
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
      </div>
      {/* The menu window: the pill's own box, grown. Links line up with the logo. */}
      <div
        data-menu-window=""
        className={`absolute inset-x-4 top-2 overflow-hidden rounded-[28px] bg-snow md:hidden ${open ? "" : "pointer-events-none"}`}
        style={{ visibility: "hidden", opacity: 0, paddingTop: PILL_H }}
      >
        <ul id="phone-menu" inert={!open} className="max-h-[calc(100svh-80px)] overflow-y-auto overscroll-contain p-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[...nav, demoCta].map((item) => (
            <li key={item.href} data-menu-link="">
              <a
                href={item.href}
                onClick={follow}
                className="flex min-h-14 items-center rounded-[20px] px-3 text-[20px] font-medium text-shadow-grey active:bg-tint focus-visible:shadow-[inset_0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      </nav>
    </header>
  );
}
