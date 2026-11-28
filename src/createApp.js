// Shared by the browser (src/main.js) and the build-time prerender
// (src/entry-server.js), so both render exactly the same app.
import { createApp as createClientApp, createSSRApp } from "vue";
import VueTestimonials from "vue-testimonials";
import App from "./App.vue";
import { createRouter } from "./router";
import { createStore } from "./store";

/** hydrate: reuse prerendered HTML instead of rendering from scratch */
export function createApp({ history, hydrate }) {
  const app = hydrate ? createSSRApp(App) : createClientApp(App);
  const router = createRouter(history);
  app.use(createStore()).use(router).use(VueTestimonials);
  return { app, router };
}
