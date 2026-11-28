import { createWebHistory } from "vue-router";
import { createApp } from "./createApp";
import { loadProjectPage } from "./content";

// self-hosted font (no render-blocking request to Google Fonts)
import "@fontsource/istok-web/400.css";
import "@fontsource/istok-web/700.css";
import "vue-testimonials/dist/style.css";

const container = document.getElementById("app");
// production pages arrive prerendered (scripts/prerender.mjs); `npm run dev` doesn't prerender
const hydrate = container.hasChildNodes();
const { app, router } = createApp({ history: createWebHistory(), hydrate });

router.isReady().then(async () => {
  // a project page needs its text before hydrating, or it would flash empty
  const { name, params } = router.currentRoute.value;
  if (name === "project") await loadProjectPage(params.id);
  app.mount(container);
});
