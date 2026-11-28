<template>
  <main v-if="project && page" class="project" :aria-labelledby="`${project.id}-title`">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><router-link to="/">Home</router-link></li>
        <li><router-link :to="{ path: '/', hash: '#myWork' }">Projects</router-link></li>
        <li aria-current="page">{{ project.name }}</li>
      </ol>
    </nav>

    <!-- what it is, whether it's live, where to see it -->
    <header class="head">
      <p v-if="page.category" class="category">{{ page.category }}</p>
      <h1 :id="`${project.id}-title`">{{ project.name }}</h1>
      <p class="tagline">{{ page.tagline }}</p>
      <p v-if="page.status" class="status"><span class="dot" aria-hidden="true"></span>{{ page.status }}</p>
      <div v-if="project.demo || project.design" class="buttons small actions">
        <a v-if="project.demo" :href="project.demo" target="_blank" rel="noopener noreferrer">
          <button tabindex="-1">View live site ↗</button>
        </a>
        <a v-if="project.design" :href="project.design" target="_blank" rel="noopener noreferrer">
          <button class="no-fill" tabindex="-1">View design ↗</button>
        </a>
      </div>
    </header>

    <!-- headline numbers -->
    <ul v-if="page.metrics?.length" class="metrics" aria-label="Key numbers">
      <li v-for="m in page.metrics" :key="m.label">
        <strong>{{ m.value }}</strong>
        <span>{{ m.label }}</span>
      </li>
    </ul>

    <figure class="cover">
      <img
        :src="img(cover.image)"
        :alt="cover.caption"
        width="1400"
        height="875"
        fetchpriority="high"
        decoding="async"
      />
    </figure>

    <div class="layout">
      <article class="story">
        <p v-for="(para, i) in page.intro" :key="i" class="lead">{{ para }}</p>
        <section v-for="section in page.sections || []" :key="section.title">
          <h2>{{ section.title }}</h2>
          <p v-for="(para, i) in section.text || []" :key="i">{{ para }}</p>
          <ul v-if="section.points?.length">
            <li v-for="(point, i) in section.points" :key="i">{{ point }}</li>
          </ul>
        </section>
      </article>

      <aside class="glance" aria-labelledby="glance-title">
        <h2 id="glance-title">At a glance</h2>
        <dl v-if="page.facts?.length">
          <div v-for="fact in page.facts" :key="fact.label">
            <dt>{{ fact.label }}</dt>
            <dd>{{ fact.value }}</dd>
          </div>
        </dl>
        <ul v-if="page.tags?.length" class="tags" aria-label="Technologies">
          <li v-for="tag in page.tags" :key="tag">{{ tag }}</li>
        </ul>
      </aside>
    </div>

    <section v-if="shots.length" class="gallery" aria-labelledby="gallery-title">
      <h2 id="gallery-title">Screens</h2>
      <div class="grid">
        <figure v-for="(shot, i) in shots" :key="shot.image">
          <button type="button" class="zoom" @click="open(i)" :aria-label="`Enlarge: ${shot.caption}`">
            <img :src="img(shot.image)" :alt="shot.caption" loading="lazy" decoding="async" />
          </button>
          <figcaption>{{ shot.caption }}</figcaption>
        </figure>
      </div>
    </section>

    <dialog ref="viewer" class="viewer" @click.self="close" @close="current = null">
      <figure v-if="current !== null">
        <img :src="img(shots[current].image)" :alt="shots[current].caption" />
        <figcaption>{{ shots[current].caption }}</figcaption>
      </figure>
      <button type="button" class="viewer-close" @click="close" aria-label="Close">×</button>
    </dialog>

    <!-- next step for a client or a recruiter -->
    <section class="cta" aria-labelledby="cta-title">
      <h2 id="cta-title">Need something like this for your business?</h2>
      <p>I design, build and maintain systems like {{ project.name }} end to end. Tell me what you need, or grab my CV if you're hiring.</p>
      <div class="buttons small cta-actions">
        <a href="/#contact" @click.prevent="contact">
          <button tabindex="-1">Let's talk</button>
        </a>
        <a :href="cv" download>
          <button class="no-fill" tabindex="-1">Download CV</button>
        </a>
      </div>
    </section>

    <nav class="pager" aria-label="More projects">
      <router-link v-if="prev" :to="{ name: 'project', params: { id: prev.id } }" class="prev">
        <span>← Previous</span>{{ prev.name }}
      </router-link>
      <router-link v-if="next" :to="{ name: 'project', params: { id: next.id } }" class="next">
        <span>Next →</span>{{ next.name }}
      </router-link>
    </nav>
  </main>
</template>

<script>
import content, { hasProjectPage, img, loadedProjectPage, loadProjectPage } from "@/content";
import { goToSection } from "@/lib/goToSection";

// only projects that have their own page, in card order
const withPages = content.projects.items.filter((p) => hasProjectPage(p.id));

function setMeta(name, value) {
  document.querySelector(`meta[name="${name}"]`)?.setAttribute("content", value);
}

export default {
  name: "Project",
  props: { id: { type: String, required: true } },
  data() {
    // filled when prerendering and hydrating, so the page shows without a flash
    return { page: loadedProjectPage(this.id) || null, current: null };
  },
  computed: {
    index() {
      return withPages.findIndex((p) => p.id === this.id);
    },
    project() {
      return withPages[this.index];
    },
    prev() {
      return withPages[this.index - 1];
    },
    next() {
      return withPages[this.index + 1];
    },
    // the first screenshot is the big cover; the gallery shows the rest
    cover() {
      return this.page.gallery?.[0] || { image: this.project.image, caption: `${this.project.name} screenshot` };
    },
    shots() {
      return (this.page.gallery || []).slice(1);
    },
    cv() {
      return content.person?.cv || content.hero.cv?.href;
    },
  },
  watch: {
    id: "load",
  },
  mounted() {
    this.$store.commit("setActiveSection", "myWork");
    this.load(this.id);
  },
  unmounted() {
    document.title = content.meta.title;
    setMeta("description", content.meta.description);
  },
  methods: {
    img,
    async load(id) {
      if (!this.project) {
        this.$router.replace({ path: "/", hash: "#myWork" });
        return;
      }
      const page = await loadProjectPage(id);
      if (id !== this.id) return; // visitor already moved on to another project
      this.page = page;
      document.title = `${this.project.name}: ${page.category || "Project"} | ${content.meta.author}`;
      setMeta("description", page.tagline);
    },
    open(i) {
      this.current = i;
      this.$refs.viewer.showModal();
    },
    close() {
      this.$refs.viewer.close();
    },
    contact() {
      goToSection(this.$router, this.$store, "contact");
    },
  },
};
</script>

<style scoped>
.project {
  max-width: 68rem;
  margin: 0 auto;
  padding: 0 1.5rem 7rem;
  --accent: #fa964d;
  --accent-soft: #fff4e8;
  --muted: #6b6b6b;
  --card: #fff;
  --line: #f1e2d3;
}

.is-dark-mode-active .project {
  --accent: #8f9cff;
  --accent-soft: #3d3d48;
  --muted: #b0b0b0;
  --card: #3a3a3a;
  --line: #555;
}

/* breadcrumb */
.crumbs ol {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
}

.crumbs li {
  font-size: 0.8em;
  color: var(--muted);
}

.crumbs li + li::before {
  content: "/";
  margin-right: 0.4rem;
}

.crumbs a {
  font-size: 1em;
  color: var(--accent);
  text-decoration: none;
  font-weight: 700;
}

.crumbs a:hover,
.crumbs a:focus-visible {
  text-decoration: underline;
}

/* header */
.head {
  margin: 2rem 0 1.5rem;
}

.category {
  margin: 0;
  font-size: 0.8em;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-weight: 700;
  color: var(--accent);
}

h1 {
  margin: 0.15em 0 0.25em;
  font-size: 3em;
  line-height: 1.05;
}

.tagline {
  margin: 0;
  max-width: 44rem;
  font-size: 1.25em;
  line-height: 1.45;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin: 1.2rem 0 0;
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  background: var(--accent-soft);
  font-size: 0.8em;
  font-weight: 700;
}

.dot {
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 50%;
  background: #22a559;
  box-shadow: 0 0 0 3px rgba(34, 165, 89, 0.25);
}

.actions {
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.actions .no-fill,
.cta-actions .no-fill {
  margin: 0;
}

/* headline numbers */
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 1rem;
  list-style: none;
  margin: 0 0 2rem;
  padding: 0;
}

.metrics li {
  padding: 1.1rem 1.2rem;
  border-radius: 12px;
  background: var(--accent-soft);
  border: 1px solid var(--line);
}

.metrics strong {
  display: block;
  font-size: 2em;
  line-height: 1.1;
  color: var(--accent);
}

.metrics span {
  display: block;
  margin-top: 0.3rem;
  font-size: 0.8em;
  line-height: 1.35;
}

/* cover */
.cover {
  margin: 0 0 2.5rem;
}

.cover img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 14px;
  box-shadow: 0 18px 50px -20px rgba(0, 0, 0, 0.45);
}

/* story + at a glance */
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 19rem;
  gap: 3rem;
  align-items: start;
}

.story .lead {
  margin-top: 0;
  font-size: 1.15em;
}

.story p,
.story li {
  line-height: 1.65;
}

.story ul {
  padding-left: 1.2rem;
}

.story li {
  margin: 0.5em 0;
}

.story li::marker {
  color: var(--accent);
}

h2 {
  margin: 2.2rem 0 0.6rem;
  font-size: 1.5em;
}

.glance {
  position: sticky;
  top: 1.5rem;
  padding: 1.3rem 1.4rem;
  border-radius: 14px;
  background: var(--card);
  border: 1px solid var(--line);
  box-shadow: 0 10px 30px -18px rgba(0, 0, 0, 0.35);
}

.glance h2 {
  margin: 0 0 0.8rem;
  font-size: 1.1em;
}

.glance dl {
  margin: 0;
}

.glance dl div + div {
  margin-top: 0.9rem;
}

.glance dt {
  font-size: 0.7em;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 700;
  color: var(--accent);
}

.glance dd {
  margin: 0.2rem 0 0;
  font-size: 0.85em;
  line-height: 1.45;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  list-style: none;
  margin: 1.2rem 0 0;
  padding: 0;
}

.tags li {
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: var(--accent-soft);
  font-size: 0.7em;
  font-weight: 700;
}

/* gallery */
.gallery {
  margin-top: 3.5rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2rem 1.5rem;
}

.grid figure {
  margin: 0;
}

.zoom {
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
  border-radius: 12px;
}

.zoom img {
  display: block;
  max-width: 100%;
  max-height: 30rem;
  width: auto;
  height: auto;
  border-radius: 12px;
  box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.4);
  transition: transform 0.3s ease;
}

.zoom:hover img,
.zoom:focus-visible img {
  transform: translateY(-4px);
}

.grid figcaption {
  margin-top: 0.7rem;
  text-align: center;
  font-size: 0.8em;
  color: var(--muted);
}

/* enlarged screenshot */
.viewer {
  max-width: min(92vw, 1400px);
  max-height: 92vh;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: #111;
  overflow: auto;
}

.viewer::backdrop {
  background: rgba(0, 0, 0, 0.75);
}

.viewer figure {
  margin: 0;
}

.viewer img {
  display: block;
  max-width: 100%;
  max-height: calc(92vh - 3rem);
  margin: 0 auto;
}

.viewer figcaption {
  padding: 0.7rem 1rem;
  color: #ddd;
  font-size: 0.8em;
  text-align: center;
}

.viewer-close {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  width: 2.2rem;
  height: 2.2rem;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 1.3em;
  cursor: pointer;
}

/* call to action */
.cta {
  margin-top: 4rem;
  padding: 2rem;
  border-radius: 16px;
  background: linear-gradient(135deg, #fff1e0 0%, #f1e9ff 100%);
  text-align: center;
}

.is-dark-mode-active .cta {
  background: linear-gradient(135deg, #3d3d48 0%, #2f3360 100%);
}

.cta h2 {
  margin: 0 0 0.5rem;
}

.cta p {
  margin: 0 auto;
  max-width: 36rem;
  line-height: 1.5;
}

.cta-actions {
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

/* previous / next */
.pager {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--line);
}

.pager a {
  display: flex;
  flex-direction: column;
  color: inherit;
  text-decoration: none;
  font-weight: 700;
}

.pager a:hover,
.pager a:focus-visible {
  color: var(--accent);
}

.pager span {
  font-size: 0.75em;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.pager .next {
  margin-left: auto;
  text-align: right;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  .glance {
    position: static;
  }

  .grid {
    grid-template-columns: minmax(0, 1fr);
  }

  h1 {
    font-size: 2.3em;
  }
}
</style>
