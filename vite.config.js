import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { imagetools } from "vite-imagetools";
import Ajv from "ajv";

const CONTENT_FILE = fileURLToPath(new URL("./src/content/site.json", import.meta.url));
const IMAGES_DIR = fileURLToPath(new URL("./src/content/images/", import.meta.url));
const SCHEMA_FILE = fileURLToPath(new URL("./src/content/site.schema.json", import.meta.url));
const PUBLIC_DIR = fileURLToPath(new URL("./public/", import.meta.url));
const PROJECTS_DIR = fileURLToPath(new URL("./src/content/projects/", import.meta.url));
const PROJECT_SCHEMA_FILE = fileURLToPath(new URL("./src/content/project.schema.json", import.meta.url));
const IMAGE_FOLDERS = ["profile", "projects", "testimonials", "icons"];

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// every string in site.json that looks like a local image path, with its JSON path
function* imageRefs(value, path = "") {
  if (typeof value === "string") {
    // "/..." paths are files in public/, checked separately
    if (/\.(png|jpe?g|webp|svg|gif|avif)$/i.test(value) && !/^(https?:|\/)/.test(value)) {
      yield [path, value];
    }
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) yield* imageRefs(v, path ? `${path}.${k}` : k);
  }
}

/**
 * Wires src/content/site.json into the parts of the site Vue can't reach:
 * fills {{meta.*}} placeholders in index.html, and fails the build early
 * when site.json or a projects/<id>.json page breaks its schema or points
 * at an image that doesn't exist.
 */
function siteContent() {
  const load = () => JSON.parse(readFileSync(CONTENT_FILE, "utf8"));
  return {
    name: "site-content",
    buildStart() {
      this.addWatchFile(CONTENT_FILE);
      const ajv = new Ajv({ allErrors: true });
      const problems = [];
      const check = (label, data, schemaFile) => {
        const validate = ajv.compile(JSON.parse(readFileSync(schemaFile, "utf8")));
        if (!validate(data)) {
          for (const e of validate.errors) problems.push(`${label}${e.instancePath || " (top level)"} ${e.message}`);
        }
        for (const [path, file] of imageRefs(data)) {
          if (!IMAGE_FOLDERS.includes(file.split("/")[0])) {
            problems.push(`${label} ${path}: "${file}" must be inside one of: ${IMAGE_FOLDERS.join(", ")}`);
          } else if (!existsSync(IMAGES_DIR + file)) {
            problems.push(`${label} ${path}: src/content/images/${file} does not exist`);
          }
        }
      };

      const content = load();
      check("site.json", content, SCHEMA_FILE);
      for (const file of [content.meta.shareImage, content.person?.cv, content.hero.cv?.href]) {
        if (file?.startsWith("/") && !existsSync(PUBLIC_DIR + file.slice(1))) {
          problems.push(`site.json: public${file} does not exist`);
        }
      }

      // project pages: projects/<id>.json must match a card's id in site.json
      const ids = content.projects.items.map((p) => p.id);
      for (const id of ids.filter((id, i) => ids.indexOf(id) !== i)) {
        problems.push(`site.json projects: id "${id}" is used more than once`);
      }
      for (const name of readdirSync(PROJECTS_DIR).filter((f) => f.endsWith(".json"))) {
        const label = `projects/${name}`;
        this.addWatchFile(PROJECTS_DIR + name);
        if (!ids.includes(name.slice(0, -5))) {
          problems.push(`${label}: no project in site.json has the id "${name.slice(0, -5)}"`);
        }
        check(label, JSON.parse(readFileSync(PROJECTS_DIR + name, "utf8")), PROJECT_SCHEMA_FILE);
      }

      if (problems.length) this.error(`content has problems:\n  ${problems.join("\n  ")}`);
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const content = load();
        return html.replace(/\{\{\s*([a-zA-Z][\w.]*)\s*\}\}/g, (match, key) => {
          const value = key.split(".").reduce((o, k) => o?.[k], content);
          if (value === undefined) throw new Error(`index.html: ${match} is not in site.json`);
          return escapeHtml(value);
        });
      },
    },
    handleHotUpdate({ file, server }) {
      // meta tags live in index.html, which only refreshes on a full reload
      if (file === CONTENT_FILE) server.ws.send({ type: "full-reload" });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    global: {},
    // HYDRATION_DEBUG=1 npm run build: explain prerender/browser mismatches in the console
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: JSON.stringify(!!process.env.HYDRATION_DEBUG),
  },
  resolve: {
    alias: [
      { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
      // the package's "main" is a browser-only UMD build; use its ES build everywhere
      { find: /^vue-testimonials$/, replacement: "vue-testimonials/dist/vue-testimonials.es.js" },
    ],
  },
  // base: "/kelvinnjoroowino/",
  plugins: [vue(), imagetools(), siteContent()],
  // the build-time prerender (src/entry-server.js) is bundled with all its
  // dependencies so Node can run it as-is
  ssr: {
    noExternal: true,
  },
});
