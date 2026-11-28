import { createRouter as createVueRouter } from "vue-router";
import Home from "@/views/Home.vue";

const routes = [
  { path: "/", name: "home", component: Home },
  {
    path: "/projects/:id",
    name: "project",
    // only downloaded when someone opens a project page
    component: () => import("@/views/Project.vue"),
    props: true,
  },
  // unknown addresses go back to the home page
  { path: "/:pathMatch(.*)*", redirect: "/" },
];

/** history: createWebHistory() in the browser, createMemoryHistory() when prerendering */
export function createRouter(history) {
  return createVueRouter({
    history,
    routes,
    scrollBehavior(to, from, savedPosition) {
      // back/forward: return to where the visitor was
      if (savedPosition) return savedPosition;
      // /#contact etc: scroll to that section of the home page
      if (to.hash) return { el: to.hash, behavior: from.name === to.name ? "smooth" : "auto" };
      return { top: 0 };
    },
  });
}
