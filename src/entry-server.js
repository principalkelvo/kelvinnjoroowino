// Build-time only: renders one page of the site to HTML (see scripts/prerender.mjs).
import { createMemoryHistory } from "vue-router";
import { renderToString } from "vue/server-renderer";
import { createApp } from "./createApp";
import { loadProjectPage } from "./content";

export async function render(url) {
  const { app, router } = createApp({ history: createMemoryHistory(), hydrate: true });
  await router.push(url);
  await router.isReady();
  const { name, params } = router.currentRoute.value;
  if (name === "project") await loadProjectPage(params.id);
  return renderToString(app);
}

export { default as content } from "./content";
export { hasProjectPage, img, loadProjectPage } from "./content";
