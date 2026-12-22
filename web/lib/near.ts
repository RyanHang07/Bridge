// Runs `start` once, when `el` comes within `screens` screens of view, so work nobody can see yet
// doesn't hold up the page load. `start` may return a cleanup. Browser only.
export function whenNear(el: Element, start: () => void | (() => void), screens = 1) {
  let stop: void | (() => void);
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      stop = start();
    },
    { rootMargin: `${screens * 100}% 0px` },
  );
  io.observe(el);
  return () => {
    io.disconnect();
    stop?.();
  };
}
