// Tiny shared state (replaces Vuex). Components keep using $store.state and
// $store.commit(...), but it's just Vue's own reactivity with no extra library.
import { reactive } from "vue";

const DARK_CLASS = "is-dark-mode-active";

export function createStore() {
  const state = reactive({
    // Starts light everywhere so the prerendered HTML and the first browser
    // render match; App.vue then syncs it with the theme public/head.js applied.
    isDarkModeActive: false,
    // id of the section currently in view, drives nav highlighting
    activeSection: "home",
  });

  const mutations = {
    syncDarkMode() {
      state.isDarkModeActive = document.documentElement.classList.contains(DARK_CLASS);
    },

    darkModeToggle() {
      state.isDarkModeActive = !state.isDarkModeActive;
      document.documentElement.classList.toggle(DARK_CLASS, state.isDarkModeActive);
      try {
        localStorage.setItem("Dark", JSON.stringify(state.isDarkModeActive));
      } catch (e) {
        // storage blocked (private mode etc.) - theme still works for this visit
      }
    },

    setActiveSection(id) {
      state.activeSection = id;
    },
  };

  const store = {
    state,
    commit(name, payload) {
      mutations[name](payload);
    },
    install(app) {
      app.config.globalProperties.$store = store;
    },
  };
  return store;
}
