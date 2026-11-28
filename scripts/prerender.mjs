// Runs after `vite build` (see the "build" script in package.json).
//
// Turns the single-page app into real HTML pages, so search engines, link
// previews and AI assistants (most of which don't run JavaScript) see the
// actual content. For every page it writes:
//   - the rendered page (dist/index.html, dist/projects/<id>.html)
//   - its own title, description, canonical URL, link-preview tags and
//     structured data (JSON-LD)
// and for the whole site: sitemap.xml, robots.txt, llms.txt, llms-full.txt
// and a link-preview image per project (dist/og/projects/<id>.jpg).
// Everything comes from src/content, so it can't drift out of date.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
// vue-testimonials checks `window && ...` when it loads; declare it (as undefined)
// so that check works in Node instead of throwing
globalThis.window = undefined;
const { render, content, hasProjectPage, loadProjectPage, img } = await import(
  pathToFileURL(root("dist-ssr/entry-server.js")).href
);

const { meta, person, projects, hero } = content;
const SITE = meta.url.replace(/\/$/, "");
const abs = (path) => (/^https?:/.test(path) ? path : `${SITE}${path.startsWith("/") ? "" : "/"}${path}`);
const template = readFileSync(root("dist/index.html"), "utf8");
const problems = [];

/** URL of a built image, checked to exist in dist/ */
function builtImage(path) {
  const url = img(path);
  if (!url || !existsSync(root(`dist${url}`))) problems.push(`image ${path} is not in the build (${url})`);
  return url;
}

/** last commit date of a file, or today when git history isn't available */
function lastModified(...files) {
  const dates = files.map((f) => {
    try {
      return execFileSync("git", ["log", "-1", "--format=%cs", "--", f], { encoding: "utf8" }).trim();
    } catch {
      return "";
    }
  });
  return dates.filter(Boolean).sort().pop() || new Date().toISOString().slice(0, 10);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

function headTags({ title, description, url, image, imageAlt, type, structuredData }) {
  const twitter = person.sameAs.find((u) => /twitter\.com|x\.com/.test(u));
  const handle = twitter && `@${twitter.split("/").filter(Boolean).pop()}`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    handle && `<meta name="twitter:creator" content="${esc(handle)}" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    jsonLd(structuredData),
  ]
    .filter(Boolean)
    .map((t) => `    ${t}`)
    .join("\n");
}

function writePage(file, appHtml, head) {
  const start = template.indexOf("<!--seo-->");
  const end = template.indexOf("<!--/seo-->") + "<!--/seo-->".length;
  if (start < 0 || end < start) throw new Error("index.html is missing the <!--seo--> ... <!--/seo--> block");
  const html = (template.slice(0, start) + head.trimStart() + template.slice(end)).replace(
    '<div id="app"></div>',
    `<div id="app">${appHtml}</div>`
  );
  mkdirSync(dirname(root(`dist/${file}`)), { recursive: true });
  writeFileSync(root(`dist/${file}`), html);
}

// ---- shared structured data ----------------------------------------------
const PERSON_ID = `${SITE}/#person`;
const WEBSITE_ID = `${SITE}/#website`;
const photo = abs(builtImage(hero.photo.light));
const personLd = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: person.name,
  alternateName: person.alternateNames,
  jobTitle: person.jobTitle,
  description: person.summary,
  url: `${SITE}/`,
  image: photo,
  sameAs: person.sameAs,
  knowsAbout: person.knowsAbout,
  address: person.location && {
    "@type": "PostalAddress",
    addressLocality: person.location.city,
    addressCountry: person.location.country,
  },
  worksFor: person.worksFor && {
    "@type": "Organization",
    name: person.worksFor.name,
    url: person.worksFor.url,
  },
  hasOccupation: person.worksFor?.role && {
    "@type": "Occupation",
    name: person.worksFor.role,
  },
};
const websiteLd = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: `${SITE}/`,
  name: meta.author,
  description: meta.description,
  inLanguage: "en",
  publisher: { "@id": PERSON_ID },
};

// ---- project pages ------------------------------------------------------
const withPages = [];
for (const project of projects.items) {
  if (!hasProjectPage(project.id)) continue;
  const page = await loadProjectPage(project.id);
  withPages.push({ project, page, url: `${SITE}/projects/${project.id}` });
}

for (const { project, page, url } of withPages) {
  const cover = page.gallery?.[0]?.image || project.image;
  const ogFile = `og/projects/${project.id}.jpg`;
  mkdirSync(root("dist/og/projects"), { recursive: true });
  await sharp(root(`src/content/images/${cover}`))
    .resize(1200, 630, { fit: "cover", position: "top" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(root(`dist/${ogFile}`));

  const title = `${project.name}: ${page.category || "Project"} | ${meta.author}`;
  const images = [cover, ...(page.gallery || []).slice(1).map((g) => g.image)].map((p) => abs(builtImage(p)));
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: title,
        description: page.tagline,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": `${url}#project` },
        primaryImageOfPage: images[0],
        breadcrumb: { "@id": `${url}#breadcrumb` },
        inLanguage: "en",
        dateModified: lastModified(`src/content/projects/${project.id}.json`),
      },
      {
        "@type": "CreativeWork",
        "@id": `${url}#project`,
        name: project.name,
        description: page.tagline,
        abstract: page.intro.join(" "),
        genre: page.category,
        keywords: page.tags?.join(", "),
        url,
        image: images,
        creator: { "@id": PERSON_ID },
        author: { "@id": PERSON_ID },
        sameAs: project.demo,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Projects", item: `${SITE}/#myWork` },
          { "@type": "ListItem", position: 3, name: project.name, item: url },
        ],
      },
      personLd,
      websiteLd,
    ],
  };
  writePage(
    `projects/${project.id}.html`,
    await render(`/projects/${project.id}`),
    headTags({
      title,
      description: page.tagline,
      url,
      image: abs(`/${ogFile}`),
      imageAlt: `${project.name} screenshot`,
      type: "article",
      structuredData,
    })
  );
}

// ---- home page --------------------------------------------------------------
writePage(
  "index.html",
  await render("/"),
  headTags({
    title: meta.title,
    description: meta.description,
    url: `${SITE}/`,
    image: abs(meta.shareImage || builtImage(hero.photo.light)),
    imageAlt: `${person.name}, ${person.jobTitle}`,
    type: "profile",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "ProfilePage",
          "@id": `${SITE}/`,
          url: `${SITE}/`,
          name: meta.title,
          description: meta.description,
          isPartOf: { "@id": WEBSITE_ID },
          about: { "@id": PERSON_ID },
          mainEntity: { "@id": PERSON_ID },
          primaryImageOfPage: photo,
          inLanguage: "en",
          dateModified: lastModified("src/content/site.json"),
          hasPart: { "@id": `${SITE}/#projects` },
        },
        {
          "@type": "ItemList",
          "@id": `${SITE}/#projects`,
          name: "Selected work",
          itemListElement: withPages.map(({ project, url }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url,
            name: project.name,
          })),
        },
        personLd,
        websiteLd,
      ],
    },
  })
);

// ---- sitemap.xml ------------------------------------------------------------
const imageTags = (urls) =>
  urls.map((u) => `\n    <image:image><image:loc>${esc(u)}</image:loc></image:image>`).join("");
const urlEntry = (loc, lastmod, images) =>
  `  <url>\n    <loc>${esc(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>${imageTags(images)}\n  </url>`;
writeFileSync(
  root("dist/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[
  urlEntry(`${SITE}/`, lastModified("src/content/site.json"), [photo]),
  ...withPages.map(({ project, page, url }) =>
    urlEntry(
      url,
      lastModified(`src/content/projects/${project.id}.json`),
      [page.gallery?.[0]?.image || project.image, ...(page.gallery || []).slice(1).map((g) => g.image)].map((p) =>
        abs(img(p))
      )
    )
  ),
].join("\n")}
</urlset>
`
);

// ---- robots.txt -------------------------------------------------------------
writeFileSync(
  root("dist/robots.txt"),
  `# Search engines and AI assistants are welcome to read and cite this site.
User-agent: *
Allow: /

User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-User
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Google-Extended
User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE}/sitemap.xml
`
);

// ---- llms.txt / llms-full.txt (https://llmstxt.org) --------------------------
const profileLines = [
  person.location && `- Location: ${person.location.city}, ${person.location.country === "KE" ? "Kenya" : person.location.country}`,
  `- Role: ${person.jobTitle}${person.worksFor ? `; ${person.worksFor.role || "works"} at ${person.worksFor.name} (${person.worksFor.url})` : ""}`,
  person.knowsAbout?.length && `- Skills: ${person.knowsAbout.join(", ")}`,
  person.cv && `- CV (PDF): ${abs(person.cv)}`,
  `- Contact: ${SITE}/#contact`,
  `- Profiles: ${person.sameAs.join(", ")}`,
].filter(Boolean);

const projectLine = ({ project, page, url }) =>
  `- [${project.name}](${url}): ${page.tagline}${project.demo ? ` Live: ${project.demo}` : ""}`;

writeFileSync(
  root("dist/llms.txt"),
  `# ${person.name}

> ${person.summary}

${profileLines.join("\n")}

## Projects

${withPages.map(projectLine).join("\n")}

## Optional

- [Full text of every project page](${SITE}/llms-full.txt)
- [Sitemap](${SITE}/sitemap.xml)
`
);

const projectMarkdown = ({ project, page, url }) =>
  [
    `## ${project.name}`,
    ``,
    `URL: ${url}`,
    page.category && `Type: ${page.category}`,
    page.status && `Status: ${page.status}`,
    project.demo && `Live site: ${project.demo}`,
    ``,
    page.tagline,
    ``,
    ...(page.metrics || []).map((m) => `- ${m.value} ${m.label}`),
    page.metrics?.length && ``,
    ...(page.facts || []).map((f) => `- ${f.label}: ${f.value}`),
    page.tags?.length && `- Technologies: ${page.tags.join(", ")}`,
    ``,
    ...page.intro.flatMap((p) => [p, ``]),
    ...(page.sections || []).flatMap((s) => [
      `### ${s.title}`,
      ``,
      ...(s.text || []).flatMap((p) => [p, ``]),
      ...(s.points || []).map((p) => `- ${p}`),
      s.points?.length && ``,
    ]),
  ]
    .filter((l) => l !== false && l !== undefined && l !== null)
    .join("\n");

writeFileSync(
  root("dist/llms-full.txt"),
  `# ${person.name}

> ${person.summary}

${profileLines.join("\n")}

${withPages.map(projectMarkdown).join("\n")}`
);

if (problems.length) {
  console.error(`prerender found problems:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`prerendered ${withPages.length + 1} pages, sitemap.xml, robots.txt, llms.txt, llms-full.txt`);
