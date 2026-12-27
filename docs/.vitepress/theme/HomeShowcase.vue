<script setup lang="ts">
import { ref } from "vue";
import { withBase } from "vitepress";

import imgDashboardDark from "../../images/dashboard-dark.png";
import imgDashboardLight from "../../images/dashboard-light.png";
import imgBillEditor from "../../images/bill-editor.png";
import imgTaskEditor from "../../images/task-editor.png";
import imgInvoicePreview from "../../images/invoice-preview.png";
import imgClientsDirectory from "../../images/clients-directory.png";
import imgTaskTemplates from "../../images/task-templates.png";
import imgSettingsWorkspace from "../../images/settings-workspace.png";
import imgWorkflowDiagram from "../../images/diagram-invoice-workflow.svg";
import imgCreatorPreview from "../../images/creator-preview.webp";
import imgCreatorAvatar from "../../images/creator-avatar.webp";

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
    body: "Manage clients in a dedicated Library directory with invoice stats and frozen Bill To snapshots, plus Weekly, Monthly, Daily, or Custom schedules.",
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
    title: "Markdown notes, tables & templates",
    body: "Write rich or Markdown notes with GFM tables and paste-to-link, save full-task Templates with cost breakdowns and assets, and evaluate inline math like 95 * 1.25.",
    link: "/creating-and-editing-bills",
    accent: "#ff542e",
    glow: "rgba(255, 84, 46, 0.13)",
  },
  {
    title: "Live preview & instant export access",
    body: "Switch between Modern, Minimalist, and Corporate layouts, toggle 14 invoice fields live, export crisp vector PDFs, and click the saved file path directly in the confirmation banner.",
    link: "/exporting-and-branding",
    accent: "#0ea5e9",
    glow: "rgba(14, 165, 233, 0.13)",
  },
  {
    title: "Fluid motion & categorized settings",
    body: "Navigate a grouped sidebar and 4-category Settings Hub with spring-tuned animations, Command Palette (Ctrl+K), right-click menus, row density, and 75%–150% UI Zoom.",
    link: "/history-and-workflows",
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.14)",
  },
  {
    title: "Single-file SQLite & silent updates",
    body: "Keep every invoice in one cloud-sync-safe workbills.db file for Proton Drive or OneDrive, export 1-click JSON backups, and receive silent background Windows updates.",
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
    title: "Task Editor & Markdown Notes",
    caption:
      "Rich Text and Markdown modes, paste-to-hyperlink, right-click link editing, deliverable assets, unit presets, and live formula previews inside rate fields.",
    img: imgTaskEditor,
    alt: "Task Editor Modal with Markdown Notes and Inline Math",
    link: "/creating-and-editing-bills",
  },
  {
    title: "Live Preview & 14 Field Toggles",
    caption:
      "Inspect the exact exported layout inside a sandboxed preview frame with standout attachment badges and toggle which sections appear before saving PDF or HTML.",
    img: imgInvoicePreview,
    alt: "Live Invoice Preview Modal",
    link: "/exporting-and-branding",
  },
  {
    title: "Clients Directory",
    caption:
      "Dedicated Library directory with instant search, default client pinning, per-client billing defaults, and live invoice count and revenue totals.",
    img: imgClientsDirectory,
    alt: "Clients Directory View",
    link: "/clients-and-billing-cycles",
  },
  {
    title: "Full-Task Templates",
    caption:
      "Create, edit, duplicate, and load complete deliverable blueprints with saved Markdown notes, itemized cost breakdowns, rates, and asset links.",
    img: imgTaskTemplates,
    alt: "Task Templates Library View",
    link: "/creating-and-editing-bills",
  },
  {
    title: "4-Category Settings Hub",
    caption:
      "Focused navigation across Business & Billing, Branding & Exports, Appearance & Shortcuts, and Storage & Updates with silent background auto-updates.",
    img: imgSettingsWorkspace,
    alt: "4-Category Settings Hub",
    link: "/storage-backups-and-updates",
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
    desc: "Sender profile, custom logos, 3 invoice styles, attachment chips, and 14 field toggles.",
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
            href="https://joyalsiby.com/"
            target="_blank"
            rel="noopener noreferrer"
            class="wb-hero-byline"
          >
            <span class="wb-hero-byline-text">
              <span class="wb-hero-byline-name">
                By Joyal Siby
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </span>
              <span class="wb-hero-byline-role">Product designer &amp; creative developer</span>
            </span>
            <img
              :src="imgCreatorAvatar"
              alt="Joyal Siby"
              class="wb-hero-byline-avatar"
              width="38"
              height="38"
            />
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

        <!-- Editorial Maker Spotlight (Halo Effect + Visual Portfolio Peek) -->
        <div
          class="wb-maker-spotlight depth-card-light"
          style="--card-glow: rgba(46, 123, 255, 0.1)"
          @pointermove="onCardMove"
        >
          <div class="wb-maker-left">
            <p class="wb-eyebrow-light">Behind WorkBills</p>
            <h2 class="wb-creator-heading">
              <span>LIKE HOW THIS FEELS?</span>
              <span class="wb-title-grad-light">SEE WHAT ELSE I BUILD.</span>
            </h2>
            <p class="wb-creator-desc">
              I built WorkBills for my own weekly invoicing because spreadsheets and bloated SaaS
              tools kept getting in the way. To be honest, it is vibe coded from scratch with
              product design, UX direction, and QA by me, Joyal Siby.
            </p>

            <div class="wb-maker-topics" aria-label="Explore joyalsiby.com sections">
              <a
                href="https://joyalsiby.com/projects"
                target="_blank"
                rel="noopener noreferrer"
                class="wb-maker-topic"
              >
                <span>Case studies &amp; products</span>
                <span aria-hidden="true">↗</span>
              </a>
              <a
                href="https://joyalsiby.com/services"
                target="_blank"
                rel="noopener noreferrer"
                class="wb-maker-topic"
              >
                <span>Design &amp; dev services</span>
                <span aria-hidden="true">↗</span>
              </a>
              <a
                href="https://joyalsiby.com/articles"
                target="_blank"
                rel="noopener noreferrer"
                class="wb-maker-topic"
              >
                <span>Writing &amp; systems notes</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>

            <div class="wb-maker-cta-row">
              <a
                href="https://joyalsiby.com/"
                target="_blank"
                rel="noopener noreferrer"
                class="wb-pill-btn wb-pill-btn--dark"
              >
                <span class="slot-roll" data-label="Explore joyalsiby.com">
                  <span class="slot-roll-inner">Explore joyalsiby.com</span>
                </span>
                <span class="wb-pill-orb" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M7 17L17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </span>
              </a>

              <a
                href="https://joyalsiby.com/contact"
                target="_blank"
                rel="noopener noreferrer"
                class="wb-pill-btn wb-pill-btn--light"
              >
                <span class="slot-roll" data-label="Work with me">
                  <span class="slot-roll-inner">Work with me</span>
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

          <a
            href="https://joyalsiby.com/"
            target="_blank"
            rel="noopener noreferrer"
            class="wb-maker-preview"
            aria-label="Preview of joyalsiby.com portfolio website"
          >
            <div class="wb-maker-preview-media">
              <img
                :src="imgCreatorPreview"
                alt="Joyal Siby portfolio preview — Product Designer and Creative Developer"
                loading="lazy"
              />
            </div>
            <div class="wb-maker-preview-bar">
              <span class="wb-maker-preview-url">joyalsiby.com</span>
              <span class="wb-maker-preview-go">Open portfolio ↗</span>
            </div>
          </a>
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

/* Quiet Editorial Hero Byline (Zero pill box — matches Hero.tsx asymmetric framing) */
.wb-hero-byline {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  text-decoration: none !important;
  color: inherit !important;
  transition: opacity 220ms ease;
}

.wb-hero-byline-text {
  display: flex;
  flex-direction: column;
  text-align: right;
  line-height: 1.35;
}

.wb-hero-byline-name {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #f6f8fd;
  letter-spacing: -0.01em;
  transition: color 220ms ease;
}

.wb-hero-byline-name svg {
  color: #34d399;
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), color 220ms ease;
}

.wb-hero-byline:hover .wb-hero-byline-name {
  color: #34d399;
}

.wb-hero-byline:hover .wb-hero-byline-name svg {
  transform: translate(2px, -2px);
}

.wb-hero-byline-role {
  font-size: 0.85rem;
  color: #8d9ab5;
}

.wb-hero-byline-avatar {
  width: 38px;
  height: 38px;
  border-radius: 9999px;
  object-fit: cover;
  filter: grayscale(35%) contrast(1.06);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 8px 20px -6px rgba(0, 0, 0, 0.65);
  transition: filter 320ms ease, transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 320ms ease;
}

.wb-hero-byline:hover .wb-hero-byline-avatar {
  filter: grayscale(0%) contrast(1.04);
  transform: scale(1.06);
  box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.55), 0 10px 24px -6px rgba(16, 185, 129, 0.35);
}

/* Editorial 2-Column Maker Spotlight (Halo Effect + Portfolio Visual Peek) */
.wb-maker-spotlight {
  margin-top: 64px;
  padding: 40px 42px;
  border-radius: 32px;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
  align-items: center;
  gap: 36px;
}

.wb-maker-spotlight > * {
  position: relative;
  z-index: 1;
}

.wb-maker-left {
  display: flex;
  flex-direction: column;
}

.wb-creator-heading {
  margin: 0;
  font-family: var(--font-hero);
  font-weight: 800;
  font-size: clamp(1.45rem, 1.05rem + 1.8vw, 2.2rem);
  line-height: 1.04;
  letter-spacing: -0.034em;
  text-wrap: balance;
  color: #111319;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wb-creator-desc {
  margin: 14px 0 0;
  font-size: 0.96rem;
  line-height: 1.72;
  color: #545b6b;
}

.wb-maker-topics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
}

.wb-maker-topic {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 9999px;
  background: #f4f1ea;
  color: #111319 !important;
  font-size: 0.825rem;
  font-weight: 600;
  text-decoration: none !important;
  transition: background-color 200ms ease, transform 220ms ease, color 200ms ease;
}

.wb-maker-topic:hover {
  background: #111319;
  color: #ffffff !important;
  transform: translateY(-1px);
}

.wb-maker-cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 24px;
}

/* Clickable Portfolio Preview Window */
.wb-maker-preview {
  display: flex;
  flex-direction: column;
  border-radius: 22px;
  overflow: hidden;
  background: #050814;
  text-decoration: none !important;
  box-shadow: 0 26px 64px -20px rgba(5, 8, 20, 0.45);
  transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 380ms cubic-bezier(0.22, 1, 0.36, 1);
}

.wb-maker-preview:hover {
  transform: translateY(-4px);
  box-shadow: 0 34px 76px -20px rgba(46, 123, 255, 0.35);
}

.wb-maker-preview-media {
  overflow: hidden;
  background: #050814;
}

.wb-maker-preview-media img {
  display: block;
  width: 100%;
  height: auto;
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
}

.wb-maker-preview:hover .wb-maker-preview-media img {
  transform: scale(1.035);
}

.wb-maker-preview-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 18px;
  background: #0b1122;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
}

.wb-maker-preview-url {
  font-size: 0.84rem;
  font-weight: 700;
  color: #f6f8fd;
  letter-spacing: -0.01em;
}

.wb-maker-preview-go {
  font-size: 0.8rem;
  font-weight: 600;
  color: #38bdf8;
  transition: color 200ms ease;
}

.wb-maker-preview:hover .wb-maker-preview-go {
  color: #34d399;
}

.wb-hero-headline-wrap {
  max-width: 1120px;
}

.wb-display-title {
  margin: 0;
  font-family: var(--font-hero);
  font-weight: 800;
  font-size: clamp(1.85rem, 1.1rem + 3.4vw, 4.4rem);
  line-height: 0.98;
  letter-spacing: -0.04em;
  text-wrap: balance;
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
  font-size: clamp(1.6rem, 1.1rem + 2.2vw, 2.9rem);
  line-height: 1.04;
  letter-spacing: -0.036em;
  text-wrap: balance;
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
  font-size: clamp(1.85rem, 1.15rem + 3.2vw, 4rem);
  line-height: 1.02;
  letter-spacing: -0.04em;
  text-wrap: balance;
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
@media (pointer: coarse) {
  .wb-theme-tab,
  .wb-maker-topic {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

@media (max-width: 1024px) {
  .wb-maker-spotlight {
    grid-template-columns: 1fr;
    padding: 32px 28px;
  }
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

/* Promote an odd last gallery card to a horizontal spotlight on tablet so there is no orphan card */
@media (min-width: 681px) and (max-width: 1024px) {
  .wb-gallery-card:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    align-items: center;
  }

  .wb-gallery-card:last-child:nth-child(odd) .wb-gallery-media {
    padding: 16px 0 16px 16px;
  }

  .wb-gallery-card:last-child:nth-child(odd) .wb-gallery-body {
    padding: 24px 28px;
  }
}

@media (max-width: 680px) {
  .wb-container {
    padding: 0 18px;
  }
  .wb-hero {
    padding: calc(var(--vp-nav-height, 64px) + 28px) 0 72px;
  }
  .wb-hero-top {
    gap: 18px;
    margin-bottom: 32px;
  }
  .wb-hero-byline {
    flex-direction: row-reverse;
  }
  .wb-hero-byline-text {
    text-align: left;
  }
  .wb-hero-byline-name {
    justify-content: flex-start;
  }
  .wb-hero-lead {
    margin-top: 18px;
  }
  .wb-hero-actions {
    margin-top: 24px;
  }
  .wb-stage-wrap {
    margin-top: 40px;
  }
  .wb-stage-frame {
    border-radius: 16px;
  }
  .wb-maker-spotlight {
    margin-top: 48px;
    padding: 24px 18px;
    border-radius: 24px;
    gap: 24px;
  }
  .wb-alabaster-chapter {
    margin-top: -24px;
    border-radius: 28px 28px 0 0;
    padding: 56px 0 64px;
  }
  .wb-section-head {
    margin-bottom: 28px;
  }
  .wb-walkthrough-head {
    margin-top: 56px;
  }
  .wb-embedded-wrap {
    margin-top: 56px;
  }
  .wb-cap-card {
    padding: 22px;
    border-radius: 20px;
  }
  .wb-gallery-card {
    border-radius: 20px;
  }
  .wb-gallery-body {
    padding: 16px 18px 22px;
  }
  .wb-cap-grid,
  .wb-gallery-grid,
  .wb-chapter-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .wb-embedded-obsidian {
    border-radius: 24px;
    padding: 32px 18px;
  }
  .wb-workflow-box {
    margin-top: 24px;
    border-radius: 14px;
  }
  .wb-closing-cta {
    padding: 68px 0 80px;
  }
}

@media (max-width: 520px) {
  .wb-hero-actions,
  .wb-maker-cta-row,
  .wb-closing-actions {
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    max-width: 340px;
  }

  .wb-hero-actions .wb-pill-btn,
  .wb-maker-cta-row .wb-pill-btn,
  .wb-closing-actions .wb-pill-btn {
    width: 100%;
  }

  .wb-theme-switch {
    width: 100%;
  }

  .wb-theme-tab {
    flex: 1;
    padding: 8px 12px;
    text-align: center;
  }
}
</style>
