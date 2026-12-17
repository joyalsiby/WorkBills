<script setup lang="ts">
import { ref } from "vue";
import { withBase } from "vitepress";

import imgDashboardDark from "../../images/dashboard-dark.png";
import imgDashboardLight from "../../images/dashboard-light.png";
import imgBillEditor from "../../images/bill-editor.png";
import imgTaskEditor from "../../images/task-editor.png";
import imgInvoicePreview from "../../images/invoice-preview.png";
import imgWorkflowDiagram from "../../images/diagram-invoice-workflow.svg";

const previewMode = ref<"dark" | "light">("dark");

function onCardMove(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement | null;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
  el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
}

const capabilities = [
  {
    title: "Clients & billing schedules",
    body: "Store client details with frozen Bill To snapshots, set Weekly, Monthly, Daily, or Custom cycles, and pick Rolling Same-Day or Next-Day windows.",
    link: "/clients-and-billing-cycles",
    accent: "#10b981",
    glow: "rgba(16, 185, 129, 0.14)",
  },
  {
    title: "Live revenue analytics",
    body: "Review 28-day revenue, Paid and Overdue status totals, a horizontally scrollable trajectory chart, and a case-insensitive deliverables mix ring.",
    link: "/dashboard-and-analytics",
    accent: "#2e7bff",
    glow: "rgba(46, 123, 255, 0.13)",
  },
  {
    title: "Rich deliverables & rate math",
    body: "Write formatted notes, attach ClickUp and asset links, reuse templates, and evaluate arithmetic like 95 * 1.25 directly inside cost fields.",
    link: "/creating-and-editing-bills",
    accent: "#ff542e",
    glow: "rgba(255, 84, 46, 0.13)",
  },
  {
    title: "Live preview & HTML/PDF export",
    body: "Switch between Modern, Minimalist, and Corporate layouts, toggle 15 invoice fields live, embed your logo, and print clean vector PDFs.",
    link: "/exporting-and-branding",
    accent: "#0ea5e9",
    glow: "rgba(14, 165, 233, 0.13)",
  },
  {
    title: "Keyboard-first speed",
    body: "Search every bill and task from the Command Palette (Ctrl+K), act from right-click context menus, switch row density, and scale UI Zoom from 75% to 150%.",
    link: "/history-and-workflows",
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.14)",
  },
  {
    title: "Single-file SQLite & backups",
    body: "Keep every invoice in one cloud-sync-safe workbills.db file for Proton Drive or OneDrive, with one-click JSON backups and automatic legacy migration.",
    link: "/storage-backups-and-updates",
    accent: "#10b981",
    glow: "rgba(16, 185, 129, 0.14)",
  },
];

const gallery = [
  {
    title: "Bill & Deliverables Editor",
    caption:
      "Linked titles, duplicate invoice guards, client snapshot sync, drag-to-reorder tasks, and live discount or tax totals.",
    img: imgBillEditor,
    alt: "Bill and Deliverables Editor",
    link: "/creating-and-editing-bills",
  },
  {
    title: "Task Editor & Inline Math",
    caption:
      "Formatted descriptions, ClickUp links, deliverable assets, unit presets, and live formula previews inside rate fields.",
    img: imgTaskEditor,
    alt: "Task Editor Modal with Inline Math",
    link: "/creating-and-editing-bills",
  },
  {
    title: "Live Preview & 15 Field Toggles",
    caption:
      "Inspect the exact exported layout inside a sandboxed preview frame and choose which sections appear before saving PDF or HTML.",
    img: imgInvoicePreview,
    alt: "Live Invoice Preview Modal",
    link: "/exporting-and-branding",
  },
];

const handbookChapters = [
  {
    num: "01",
    title: "Getting Started & Installation",
    desc: "Windows installers, portable build, legacy migration, and initial setup.",
    link: "/getting-started",
  },
  {
    num: "02",
    title: "Dashboard & Revenue Analytics",
    desc: "Time windows, KPI cards, trajectory chart, and deliverables mix.",
    link: "/dashboard-and-analytics",
  },
  {
    num: "03",
    title: "Creating & Editing Bills",
    desc: "New invoice flow, rich tasks, inline rate math, discounts, and tax.",
    link: "/creating-and-editing-bills",
  },
  {
    num: "04",
    title: "Clients, Schedules & Numbering",
    desc: "Client snapshots, Rolling vs. Next-Day cycles, and token numbering.",
    link: "/clients-and-billing-cycles",
  },
  {
    num: "05",
    title: "Live Preview, Branding & Exports",
    desc: "Sender profile, custom logos, 3 invoice styles, and 15 field toggles.",
    link: "/exporting-and-branding",
  },
  {
    num: "06",
    title: "Billing History, Search & Shortcuts",
    desc: "Status filters, undoable deletion, Command Palette, and UI Zoom.",
    link: "/history-and-workflows",
  },
  {
    num: "07",
    title: "Storage, Backups & Updates",
    desc: "Cloud-safe SQLite syncing, JSON backups, updates, and FAQ.",
    link: "/storage-backups-and-updates",
  },
  {
    num: "08",
    title: "Architecture & Advanced Guide",
    desc: "Tauri v2 Rust internals, SQLite schema, and release automation.",
    link: "/ADVANCED",
  },
];
</script>

<template>
  <div class="wb-home-root">
    <!-- ======================================================================
         CHAPTER 1: MIDNIGHT OBSIDIAN HERO STAGE (#050814)
         ====================================================================== -->
    <section class="wb-hero">
      <!-- Pure radial studio lighting (zero heavy CPU blur) -->
      <div aria-hidden="true" class="wb-hero-lights">
        <div class="wb-light-emerald" />
        <div class="wb-light-warm" />
      </div>

      <div class="wb-container wb-hero-inner">
        <div class="wb-hero-top">
          <div>
            <p class="wb-eyebrow-dark">WorkBills Documentation</p>
            <p class="wb-eyebrow-sub">Offline-first Windows billing &amp; invoicing</p>
          </div>
          <a
            href="https://joyalsiby.com"
            target="_blank"
            rel="noopener noreferrer"
            class="wb-creator-pill chrome-glass"
          >
            <span class="wb-creator-pill-meta">
              <span class="wb-creator-pill-label">Made by Joyal Siby</span>
              <span class="wb-creator-pill-url">joyalsiby.com</span>
            </span>
            <span class="wb-creator-pill-orb" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <path d="M7 17L17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </span>
          </a>
        </div>

        <div class="wb-hero-headline-wrap">
          <h1 class="wb-display-title">
            <span class="wb-display-line1">WORKBILLS</span>
            <span class="wb-display-line2">ZERO CLUTTER BILLING</span>
          </h1>
          <p class="wb-hero-lead">
            Log itemized deliverables, manage clients across weekly or monthly cycles,
            track paid and overdue totals, and export print-ready HTML or vector PDF invoices in seconds.
          </p>

          <div class="wb-hero-actions">
            <a :href="withBase('/getting-started')" class="wb-pill-btn wb-pill-btn--primary">
              <span class="slot-roll" data-label="Start the handbook">
                <span class="slot-roll-inner">Start the handbook</span>
              </span>
              <span class="wb-pill-orb" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </span>
            </a>

            <a :href="withBase('/README')" class="wb-pill-btn wb-pill-btn--glass">
              <span class="slot-roll" data-label="Browse all guides">
                <span class="slot-roll-inner">Browse all guides</span>
              </span>
              <span class="wb-pill-orb" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </span>
            </a>

            <a
              href="https://github.com/joyalsiby/WorkBills/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              class="wb-pill-btn wb-pill-btn--glass"
            >
              <span class="slot-roll" data-label="Download Windows">
                <span class="slot-roll-inner">Download Windows</span>
              </span>
              <span class="wb-pill-orb" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </span>
            </a>
          </div>
        </div>

        <!-- Sculpted Hero Live Preview Stage with Dark / Light Switch -->
        <div class="wb-stage-wrap">
          <div class="wb-stage-toolbar">
            <span class="wb-stage-label">Live interface preview</span>
            <div class="wb-theme-switch" role="tablist" aria-label="Preview app theme">
              <button
                type="button"
                role="tab"
                :aria-selected="previewMode === 'dark'"
                :class="['wb-theme-tab', { active: previewMode === 'dark' }]"
                @click="previewMode = 'dark'"
              >
                Orven Obsidian
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="previewMode === 'light'"
                :class="['wb-theme-tab', { active: previewMode === 'light' }]"
                @click="previewMode = 'light'"
              >
                Alabaster Light
              </button>
            </div>
          </div>

          <div class="wb-stage-frame">
            <img
              :src="previewMode === 'dark' ? imgDashboardDark : imgDashboardLight"
              :alt="
                previewMode === 'dark'
                  ? 'WorkBills Dashboard in Orven Obsidian Dark theme'
                  : 'WorkBills Dashboard in Alabaster Light theme'
              "
            />
          </div>
        </div>
      </div>
    </section>

    <!-- ======================================================================
         CHAPTER 2: WARM MUSEUM ALABASTER GALLERY (#F4F1EA)
         ====================================================================== -->
    <section class="wb-alabaster-chapter">
      <div class="wb-container">
        <div class="wb-section-head">
          <p class="wb-eyebrow-light">What WorkBills covers</p>
          <h2 class="wb-section-title wb-section-title--light">
            <span>EVERY STEP FROM TASK</span>
            <span class="wb-title-grad-light">TO SIGNED PDF</span>
          </h2>
          <p class="wb-section-desc wb-section-desc--light">
            Built around real weekly and monthly client billing workflows, with zero cloud lock-in.
          </p>
        </div>

        <div class="wb-cap-grid">
          <a
            v-for="item in capabilities"
            :key="item.title"
            :href="withBase(item.link)"
            class="wb-cap-card depth-card-light"
            :style="{ '--card-glow': item.glow }"
            @pointermove="onCardMove"
          >
            <div class="wb-cap-bar" :style="{ background: item.accent }" />
            <h3>{{ item.title }}</h3>
            <p>{{ item.body }}</p>
            <span class="wb-cap-more" :style="{ color: item.accent }">
              Read guide →
            </span>
          </a>
        </div>

        <!-- Visual Product Walkthrough -->
        <div class="wb-section-head wb-walkthrough-head">
          <p class="wb-eyebrow-light">Visual walkthrough</p>
          <h2 class="wb-section-title wb-section-title--light">
            <span>BUILT FOR FAST</span>
            <span class="wb-title-grad-vermilion">CLIENT DELIVERY</span>
          </h2>
        </div>

        <div class="wb-gallery-grid">
          <a
            v-for="card in gallery"
            :key="card.title"
            :href="withBase(card.link)"
            class="wb-gallery-card depth-card-light"
            @pointermove="onCardMove"
          >
            <div class="wb-gallery-media">
              <img :src="card.img" :alt="card.alt" loading="lazy" />
            </div>
            <div class="wb-gallery-body">
              <h3>{{ card.title }}</h3>
              <p>{{ card.caption }}</p>
            </div>
          </a>
        </div>

        <!-- Prominent Creator Showcase Card -->
        <div
          class="wb-creator-card depth-card-light"
          style="--card-glow: rgba(46, 123, 255, 0.12)"
          @pointermove="onCardMove"
        >
          <div class="wb-creator-copy">
            <p class="wb-eyebrow-light">Designed &amp; built by</p>
            <h2 class="wb-creator-heading">
              <span>JOYAL SIBY</span>
              <span class="wb-title-grad-light">PRODUCT DESIGNER &amp; DEVELOPER</span>
            </h2>
            <p class="wb-creator-desc">
              To be honest, WorkBills is vibe coded: product design, UX direction, and QA by
              Joyal Siby, built with AI-assisted coding. Explore more work, case studies, and
              writing on joyalsiby.com.
            </p>
          </div>

          <div class="wb-creator-actions">
            <a
              href="https://joyalsiby.com"
              target="_blank"
              rel="noopener noreferrer"
              class="wb-pill-btn wb-pill-btn--dark"
            >
              <span class="slot-roll" data-label="Visit joyalsiby.com">
                <span class="slot-roll-inner">Visit joyalsiby.com</span>
              </span>
              <span class="wb-pill-orb" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </span>
            </a>

            <a
              href="https://github.com/joyalsiby"
              target="_blank"
              rel="noopener noreferrer"
              class="wb-pill-btn wb-pill-btn--light"
            >
              <span class="slot-roll" data-label="GitHub @joyalsiby">
                <span class="slot-roll-inner">GitHub @joyalsiby</span>
              </span>
              <span class="wb-pill-orb" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </span>
            </a>
          </div>
        </div>
      </div>

      <!-- ====================================================================
           CHAPTER 3: EMBEDDED MIDNIGHT OBSIDIAN HANDBOOK & WORKFLOW
           ==================================================================== -->
      <div class="wb-container wb-embedded-wrap">
        <div class="wb-embedded-obsidian">
          <div aria-hidden="true" class="wb-embedded-glow" />

          <div class="wb-section-head wb-embedded-head">
            <p class="wb-eyebrow-dark">Single-source handbook</p>
            <h2 class="wb-section-title wb-section-title--dark">
              <span>EIGHT FOCUSED</span>
              <span class="wb-title-grad-dark">REFERENCE GUIDES</span>
            </h2>
            <p class="wb-section-desc wb-section-desc--dark">
              Jump straight to the chapter you need. Every page stays in sync across GitHub, this docs site, and the Wiki.
            </p>
          </div>

          <div class="wb-chapter-grid">
            <a
              v-for="ch in handbookChapters"
              :key="ch.num"
              :href="withBase(ch.link)"
              class="wb-chapter-card depth-card-dark"
              @pointermove="onCardMove"
            >
              <span class="wb-chapter-num">{{ ch.num }}</span>
              <h3>{{ ch.title }}</h3>
              <p>{{ ch.desc }}</p>
            </a>
          </div>

          <div class="wb-workflow-box">
            <img
              :src="imgWorkflowDiagram"
              alt="WorkBills End-to-End Billing Workflow Diagram"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- ======================================================================
         CHAPTER 4: CLOSING MIDNIGHT OBSIDIAN CTA BANNER
         ====================================================================== -->
    <section class="wb-closing-cta">
      <div aria-hidden="true" class="wb-closing-lights">
        <div class="wb-closing-glow-left" />
        <div class="wb-closing-glow-right" />
      </div>

      <div class="wb-container wb-closing-inner">
        <p class="wb-eyebrow-dark">Free, local, vibe coded &amp; open source</p>
        <h2 class="wb-closing-title">
          <span>START BILLING</span>
          <span class="wb-title-grad-dark">IN TWO MINUTES</span>
        </h2>
        <p class="wb-closing-sub">
          Install the ~5 MB Windows desktop app or run directly from source. Your database stays on your machine.
        </p>

        <div class="wb-hero-actions wb-closing-actions">
          <a
            href="https://github.com/joyalsiby/WorkBills/releases/latest"
            target="_blank"
            rel="noopener noreferrer"
            class="wb-pill-btn wb-pill-btn--primary"
          >
            <span class="slot-roll" data-label="Download latest release">
              <span class="slot-roll-inner">Download latest release</span>
            </span>
            <span class="wb-pill-orb" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <path d="M7 17L17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </span>
          </a>

          <a :href="withBase('/getting-started')" class="wb-pill-btn wb-pill-btn--glass">
            <span class="slot-roll" data-label="Read Getting Started">
              <span class="slot-roll-inner">Read Getting Started</span>
            </span>
            <span class="wb-pill-orb" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </span>
          </a>

          <a
            href="https://joyalsiby.com"
            target="_blank"
            rel="noopener noreferrer"
            class="wb-pill-btn wb-pill-btn--glass"
          >
            <span class="slot-roll" data-label="Visit joyalsiby.com">
              <span class="slot-roll-inner">Visit joyalsiby.com</span>
            </span>
            <span class="wb-pill-orb" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <path d="M7 17L17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </span>
          </a>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.wb-home-root {
  font-family: var(--font-sans);
  overflow-x: clip;
}

.wb-container {
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 24px;
  position: relative;
  z-index: 2;
}

/* --- HERO (Midnight Obsidian) --- */
.wb-hero {
  position: relative;
  background: #050814;
  color: #f6f8fd;
  padding: calc(var(--vp-nav-height, 64px) + 56px) 0 112px;
  overflow: hidden;
}

.wb-hero-lights {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.wb-light-emerald {
  position: absolute;
  top: -18%;
  left: 50%;
  transform: translateX(-50%);
  width: min(92vw, 1120px);
  aspect-ratio: 1;
  border-radius: 9999px;
  background: radial-gradient(
    circle,
    rgba(16, 185, 129, 0.24) 0%,
    rgba(14, 165, 233, 0.12) 34%,
    rgba(5, 8, 20, 0) 68%
  );
}

.wb-light-warm {
  position: absolute;
  top: 22%;
  right: -10%;
  width: min(56vw, 680px);
  aspect-ratio: 1;
  border-radius: 9999px;
  opacity: 0.72;
  background: radial-gradient(
    circle,
    rgba(255, 84, 46, 0.14) 0%,
    rgba(245, 158, 11, 0.05) 36%,
    transparent 66%
  );
}

.wb-hero-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 44px;
}

.wb-eyebrow-dark {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #f6f8fd;
  letter-spacing: -0.01em;
}

.wb-eyebrow-sub {
  margin: 2px 0 0;
  font-size: 0.9375rem;
  color: #8d9ab5;
}

.wb-creator-pill {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 7px 8px 7px 18px;
  border-radius: 9999px;
  text-decoration: none !important;
  color: #f6f8fd !important;
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.wb-creator-pill:hover {
  transform: translateY(-2px);
  box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.22),
    0 20px 50px -14px rgba(16, 185, 129, 0.38);
}

.wb-creator-pill-meta {
  display: flex;
  flex-direction: column;
  text-align: right;
  line-height: 1.25;
}

.wb-creator-pill-label {
  font-size: 0.78rem;
  color: #9aa6c0;
  font-weight: 500;
}

.wb-creator-pill-url {
  font-size: 0.9rem;
  font-weight: 700;
  color: #f6f8fd;
  letter-spacing: -0.015em;
}

.wb-creator-pill-orb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  background: #10b981;
  color: #ffffff;
  transition: background-color 280ms ease, transform 280ms ease;
}

.wb-creator-pill:hover .wb-creator-pill-orb {
  background: #ff542e;
  transform: translate(1px, -1px);
}

.wb-creator-card {
  margin-top: 56px;
  padding: 40px 44px;
  border-radius: 30px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
}

.wb-creator-card > * {
  position: relative;
  z-index: 1;
}

.wb-creator-copy {
  max-width: 640px;
}

.wb-creator-heading {
  margin: 0;
  font-family: var(--font-hero);
  font-weight: 800;
  font-size: clamp(1.55rem, 2.8vw, 2.25rem);
  line-height: 1.06;
  letter-spacing: -0.032em;
  color: #111319;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wb-creator-desc {
  margin: 14px 0 0;
  font-size: 0.98rem;
  line-height: 1.7;
  color: #545b6b;
}

.wb-creator-actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  min-width: 230px;
}

.wb-hero-headline-wrap {
  max-width: 1120px;
}

.wb-display-title {
  margin: 0;
  font-family: var(--font-hero);
  font-weight: 800;
  font-size: clamp(2.35rem, 5.2vw, 4.55rem);
  line-height: 0.98;
  letter-spacing: -0.04em;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.wb-display-line1 {
  color: #f6f8fd;
}

.wb-display-line2 {
  background: linear-gradient(125deg, #34d399 0%, #38bdf8 55%, #7cc4ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}

.wb-hero-lead {
  margin: 26px 0 0;
  max-width: 660px;
  font-size: clamp(1.02rem, 1.4vw, 1.18rem);
  line-height: 1.72;
  color: #9aa6c0;
}

.wb-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
}

/* Hero Live Stage */
.wb-stage-wrap {
  margin-top: 56px;
}

.wb-stage-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.wb-stage-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #9aa6c0;
}

.wb-theme-switch {
  display: inline-flex;
  padding: 4px;
  border-radius: 9999px;
  background: rgba(11, 17, 34, 0.92);
  box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.1);
}

.wb-theme-tab {
  border: none;
  background: transparent;
  color: #9aa6c0;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 7px 16px;
  border-radius: 9999px;
  cursor: pointer;
  transition: background-color 220ms ease, color 220ms ease;
}

.wb-theme-tab.active {
  background: #ffffff;
  color: #0b1020;
}

.wb-stage-frame {
  border-radius: 24px;
  overflow: hidden;
  background: #0b1122;
  box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.12),
    0 36px 96px -24px rgba(0, 0, 0, 0.82);
}

.wb-stage-frame img {
  display: block;
  width: 100%;
  height: auto;
}

/* --- CHAPTER 2: WARM MUSEUM ALABASTER (#F4F1EA) --- */
.wb-alabaster-chapter {
  position: relative;
  z-index: 10;
  background: #f4f1ea;
  color: #111319;
  border-radius: 44px 44px 0 0;
  margin-top: -40px;
  padding: 88px 0 96px;
}

.wb-section-head {
  max-width: 760px;
  margin-bottom: 44px;
}

.wb-eyebrow-light {
  margin: 0 0 12px;
  font-size: 0.9rem;
  font-weight: 600;
  color: #7b8293;
}

.wb-section-title {
  margin: 0;
  font-family: var(--font-hero);
  font-weight: 800;
  font-size: clamp(1.85rem, 3.6vw, 2.95rem);
  line-height: 1.04;
  letter-spacing: -0.036em;
  display: flex;
  flex-direction: column;
}

.wb-section-title--light {
  color: #111319;
}

.wb-section-title--dark {
  color: #f6f8fd;
}

.wb-title-grad-light {
  background: linear-gradient(125deg, #059669 0%, #2563eb 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}

.wb-title-grad-vermilion {
  background: linear-gradient(125deg, #ff542e 0%, #d97706 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}

.wb-title-grad-dark {
  background: linear-gradient(125deg, #34d399 0%, #38bdf8 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}

.wb-section-desc {
  margin: 16px 0 0;
  font-size: 1.02rem;
  line-height: 1.7;
}

.wb-section-desc--light {
  color: #545b6b;
}

.wb-section-desc--dark {
  color: #9aa6c0;
}

/* Capabilities Grid */
.wb-cap-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.wb-cap-card {
  display: flex;
  flex-direction: column;
  padding: 28px;
  border-radius: 24px;
  text-decoration: none !important;
  color: #111319 !important;
}

.wb-cap-card > * {
  position: relative;
  z-index: 1;
}

.wb-cap-bar {
  width: 34px;
  height: 4px;
  border-radius: 9999px;
  margin-bottom: 20px;
}

.wb-cap-card h3 {
  margin: 0 0 10px;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: -0.024em;
  color: #111319;
}

.wb-cap-card p {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.68;
  color: #545b6b;
  flex: 1;
}

.wb-cap-more {
  margin-top: 20px;
  font-size: 0.875rem;
  font-weight: 600;
}

/* Visual Walkthrough Gallery */
.wb-walkthrough-head {
  margin-top: 84px;
}

.wb-gallery-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.wb-gallery-card {
  display: flex;
  flex-direction: column;
  border-radius: 24px;
  text-decoration: none !important;
  color: #111319 !important;
}

.wb-gallery-card > * {
  position: relative;
  z-index: 1;
}

.wb-gallery-media {
  padding: 14px 14px 0;
}

.wb-gallery-media img {
  display: block;
  width: 100%;
  border-radius: 14px;
  box-shadow: 0 10px 28px -12px rgba(17, 19, 25, 0.25);
}

.wb-gallery-body {
  padding: 20px 24px 26px;
}

.wb-gallery-body h3 {
  margin: 0 0 8px;
  font-size: 1.08rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #111319;
}

.wb-gallery-body p {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.65;
  color: #545b6b;
}

/* --- CHAPTER 3: EMBEDDED MIDNIGHT OBSIDIAN --- */
.wb-embedded-wrap {
  margin-top: 88px;
}

.wb-embedded-obsidian {
  position: relative;
  overflow: hidden;
  background: #050814;
  color: #f6f8fd;
  border-radius: 36px;
  padding: 64px 48px;
  box-shadow: 0 36px 96px -28px rgba(5, 8, 20, 0.55);
}

.wb-embedded-glow {
  position: absolute;
  top: -28%;
  right: -12%;
  width: 680px;
  aspect-ratio: 1;
  border-radius: 9999px;
  pointer-events: none;
  background: radial-gradient(
    circle,
    rgba(46, 123, 255, 0.22) 0%,
    rgba(16, 185, 129, 0.08) 40%,
    transparent 68%
  );
}

.wb-embedded-head {
  position: relative;
  z-index: 2;
}

.wb-chapter-grid {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.wb-chapter-card {
  display: flex;
  flex-direction: column;
  padding: 22px;
  border-radius: 20px;
  text-decoration: none !important;
  color: #f6f8fd !important;
}

.wb-chapter-card > * {
  position: relative;
  z-index: 1;
}

.wb-chapter-num {
  font-family: var(--font-hero);
  font-size: 0.95rem;
  font-weight: 800;
  color: #34d399;
  margin-bottom: 12px;
}

.wb-chapter-card h3 {
  margin: 0 0 8px;
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.02em;
  color: #f6f8fd;
}

.wb-chapter-card p {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.6;
  color: #9aa6c0;
}

.wb-workflow-box {
  position: relative;
  z-index: 2;
  margin-top: 32px;
  border-radius: 20px;
  overflow: hidden;
}

.wb-workflow-box img {
  display: block;
  width: 100%;
  height: auto;
}

/* --- CHAPTER 4: CLOSING CTA --- */
.wb-closing-cta {
  position: relative;
  background: #050814;
  color: #f6f8fd;
  padding: 96px 0 108px;
  overflow: hidden;
}

.wb-closing-lights {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.wb-closing-glow-left {
  position: absolute;
  bottom: -40%;
  left: 14%;
  width: 620px;
  aspect-ratio: 1;
  border-radius: 9999px;
  background: radial-gradient(
    circle,
    rgba(16, 185, 129, 0.22) 0%,
    rgba(56, 189, 248, 0.08) 40%,
    transparent 68%
  );
}

.wb-closing-glow-right {
  position: absolute;
  top: -30%;
  right: 12%;
  width: 520px;
  aspect-ratio: 1;
  border-radius: 9999px;
  background: radial-gradient(
    circle,
    rgba(255, 84, 46, 0.16) 0%,
    transparent 66%
  );
}

.wb-closing-inner {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.wb-closing-title {
  margin: 14px 0 0;
  font-family: var(--font-hero);
  font-weight: 800;
  font-size: clamp(2.25rem, 5.2vw, 4.1rem);
  line-height: 1.02;
  letter-spacing: -0.04em;
  display: flex;
  flex-direction: column;
}

.wb-closing-sub {
  margin: 18px 0 0;
  max-width: 520px;
  font-size: 1.02rem;
  line-height: 1.7;
  color: #9aa6c0;
}

.wb-closing-actions {
  justify-content: center;
}

/* --- RESPONSIVE --- */
@media (max-width: 1024px) {
  .wb-cap-grid,
  .wb-gallery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .wb-chapter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .wb-embedded-obsidian {
    padding: 44px 28px;
  }
}

@media (max-width: 680px) {
  .wb-hero {
    padding: calc(var(--vp-nav-height, 64px) + 32px) 0 84px;
  }
  .wb-creator-pill-meta {
    text-align: left;
  }
  .wb-creator-card {
    padding: 28px 24px;
    border-radius: 24px;
  }
  .wb-alabaster-chapter {
    border-radius: 30px 30px 0 0;
    padding: 64px 0 72px;
  }
  .wb-cap-grid,
  .wb-gallery-grid,
  .wb-chapter-grid {
    grid-template-columns: 1fr;
  }
  .wb-embedded-obsidian {
    border-radius: 26px;
    padding: 36px 20px;
  }
}
</style>
