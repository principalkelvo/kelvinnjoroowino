// Scroll effects for the home page: reveal animations and nav highlighting.
// Returns a function that stops them (call it when the page unmounts).

// element selector -> class added once it scrolls into view
const REVEALS = {
  ".fadeIn, .jumpIn": "fade-in",
  ".circle": "rotateIn",
};

export function startScrollEffects(root, onSectionInView) {
  // Reveal animations: add the class when an element's top passes 80% of the
  // viewport; only remove it again when it drops back below (not when it
  // scrolls off the top), so content doesn't vanish while reading.
  // The observer watches each element's nearest non-animated ancestor:
  // a .jumpIn starts translated off-screen and is clipped by #app's
  // overflow-x, so watching it directly would never report it visible.
  const animated = Object.keys(REVEALS).join(", ");
  const targetsByAnchor = new Map();
  for (const [selector, cls] of Object.entries(REVEALS)) {
    root.querySelectorAll(selector).forEach((el) => {
      el.dataset.reveal = cls;
      let anchor = el.parentElement;
      while (anchor.matches(animated)) anchor = anchor.parentElement;
      if (!targetsByAnchor.has(anchor)) targetsByAnchor.set(anchor, []);
      targetsByAnchor.get(anchor).push(el);
    });
  }
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        for (const el of targetsByAnchor.get(target)) {
          if (isIntersecting) el.classList.add(el.dataset.reveal);
          else if (boundingClientRect.top > 0) el.classList.remove(el.dataset.reveal);
        }
      }
    },
    { rootMargin: "0px 0px -20% 0px" }
  );
  targetsByAnchor.forEach((_, anchor) => revealObserver.observe(anchor));

  // Nav highlighting: whichever section crosses a line near the top of the viewport
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) onSectionInView(entry.target.id);
      }
    },
    { rootMargin: "-20% 0px -75% 0px" }
  );
  root.querySelectorAll("section[id]").forEach((s) => sectionObserver.observe(s));

  return () => {
    revealObserver.disconnect();
    sectionObserver.disconnect();
  };
}
