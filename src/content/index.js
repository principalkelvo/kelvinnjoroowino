// Single source of truth for the site's content: edit site.json and drop images
// into ./images. Raster images are resized + converted to WebP at build time
// (vite-imagetools), so originals of any size can be committed as-is.
import site from "./site.json";

// Per-folder size presets. Each glob only bundles files that exist in that folder.
const presets = [
  import.meta.glob("./images/profile/*.{png,jpg,jpeg,webp}", {
    eager: true, import: "default", query: { h: 1000, format: "webp", quality: 82 },
  }),
  // card screenshots
  import.meta.glob("./images/projects/*.{png,jpg,jpeg,webp}", {
    eager: true, import: "default", query: { w: 760, format: "webp", quality: 80 },
  }),
  // project page galleries (projects/<id>/*); only URLs, the files load on that page
  import.meta.glob("./images/projects/*/*.{png,jpg,jpeg,webp}", {
    eager: true, import: "default", query: { w: 1400, withoutEnlargement: true, format: "webp", quality: 80 },
  }),
  import.meta.glob("./images/testimonials/*.{png,jpg,jpeg,webp}", {
    eager: true, import: "default", query: { w: 160, h: 160, fit: "cover", format: "webp" },
  }),
  // icons are small already; SVGs can't go through the raster pipeline
  import.meta.glob("./images/icons/*", {
    eager: true, import: "default", query: "?url",
  }),
];

const urls = Object.assign({}, ...presets);

/** Resolve an image path from site.json (relative to ./images) to its built URL. */
export function img(path) {
  const url = urls[`./images/${path}`];
  if (!url) console.warn(`[content] image not found: images/${path}`);
  return url;
}

export default site;

// Project pages: one JSON file per project in ./projects/<id>.json. Each file is
// its own small chunk, fetched only when someone opens /projects/<id>.
const projectPages = import.meta.glob("./projects/*.json", { import: "default" });

/** Whether the project with this id has its own page. */
export function hasProjectPage(id) {
  return `./projects/${id}.json` in projectPages;
}

const loadedPages = new Map();

/** Load a project's page content (resolves to undefined if it has none). */
export async function loadProjectPage(id) {
  if (!loadedPages.has(id)) {
    const load = projectPages[`./projects/${id}.json`];
    if (!load) return undefined;
    loadedPages.set(id, await load());
  }
  return loadedPages.get(id);
}

/** A page already loaded by loadProjectPage, without waiting (used when hydrating). */
export function loadedProjectPage(id) {
  return loadedPages.get(id);
}
