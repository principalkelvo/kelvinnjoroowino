// Navbar links point at sections of the home page (/#services, /#contact ...).
// From a project page this goes home first (no full reload); on the home page
// it just scrolls, even when the address already ends in that #section.
export function goToSection(router, store, section) {
  store.commit("setActiveSection", section);
  const el = document.getElementById(section);
  if (router.currentRoute.value.name === "home" && el) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    router.replace({ hash: `#${section}` }).catch(() => {});
  } else {
    router.push({ path: "/", hash: `#${section}` });
  }
}
