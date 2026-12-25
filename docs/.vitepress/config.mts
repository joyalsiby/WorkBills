import { defineConfig } from "vitepress";

const SITE_ORIGIN = "https://workbills.joyalsiby.com";
const SITE_BASE = "/";
const SITE_URL = `${SITE_ORIGIN}${SITE_BASE}`;
const DEFAULT_DESCRIPTION =
  "Offline-first Windows desktop app for logging deliverables, managing clients, calculating itemized rates, and exporting client-ready HTML & PDF invoices.";
const OG_IMAGE_URL = `${SITE_URL}social-preview.png`;

const SOFTWARE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "WorkBills",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Windows 10, Windows 11",
  description: DEFAULT_DESCRIPTION,
  url: SITE_URL,
  downloadUrl: "https://github.com/joyalsiby/WorkBills/releases/latest",
  image: OG_IMAGE_URL,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  author: {
    "@type": "Person",
    name: "Joyal Siby",
    url: "https://joyalsiby.com",
  },
});

export default defineConfig({
  lang: "en-US",
  base: SITE_BASE,
  title: "WorkBills",
  titleTemplate: ":title | WorkBills",
  description: DEFAULT_DESCRIPTION,
  cleanUrls: true,
  lastUpdated: true,

  sitemap: {
    hostname: SITE_URL,
  },

  markdown: {
    config(md) {
      const defaultTableOpen =
        md.renderer.rules.table_open ||
        ((tokens, idx, options, _env, self) =>
          self.renderToken(tokens, idx, options));
      const defaultTableClose =
        md.renderer.rules.table_close ||
        ((tokens, idx, options, _env, self) =>
          self.renderToken(tokens, idx, options));

      md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
        `<div class="wb-table-wrap" tabindex="0" role="region" aria-label="Scrollable data table">${defaultTableOpen(
          tokens,
          idx,
          options,
          env,
          self
        )}`;
      md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
        `${defaultTableClose(tokens, idx, options, env, self)}</div>`;
    },
  },

  head: [
    ["meta", { name: "color-scheme", content: "dark light" }],
    [
      "meta",
      {
        name: "theme-color",
        content: "#050814",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    [
      "meta",
      {
        name: "theme-color",
        content: "#f4f1ea",
        media: "(prefers-color-scheme: light)",
      },
    ],
    ["meta", { name: "author", content: "Joyal Siby" }],
    [
      "meta",
      {
        name: "keywords",
        content:
          "WorkBills, work billing, offline invoice app, Windows desktop invoicing, SQLite invoicing, PDF invoice generator, Tauri desktop app, freelance billing",
      },
    ],

    // Editorial Typography (Syne + Plus Jakarta Sans)
    ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
    [
      "link",
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossorigin: "",
      },
    ],
    [
      "link",
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Syne:wght@700;800&display=swap",
      },
    ],

    // Favicons, Apple Touch Icon, Mask Icon & Web Manifest
    [
      "link",
      {
        rel: "icon",
        type: "image/svg+xml",
        href: `${SITE_BASE}logo.svg`,
        sizes: "any",
      },
    ],
    ["link", { rel: "icon", href: `${SITE_BASE}favicon.ico`, sizes: "any" }],
    [
      "link",
      {
        rel: "icon",
        type: "image/png",
        sizes: "64x64",
        href: `${SITE_BASE}favicon.png`,
      },
    ],
    [
      "link",
      {
        rel: "icon",
        type: "image/png",
        sizes: "192x192",
        href: `${SITE_BASE}icon-192.png`,
      },
    ],
    [
      "link",
      {
        rel: "apple-touch-icon",
        sizes: "192x192",
        href: `${SITE_BASE}icon-192.png`,
      },
    ],
    [
      "link",
      {
        rel: "mask-icon",
        href: `${SITE_BASE}logo.svg`,
        color: "#10b981",
      },
    ],
    ["link", { rel: "manifest", href: `${SITE_BASE}site.webmanifest` }],

    // Open Graph defaults
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:locale", content: "en_US" }],
    ["meta", { property: "og:site_name", content: "WorkBills" }],
    ["meta", { property: "og:image", content: OG_IMAGE_URL }],
    ["meta", { property: "og:image:type", content: "image/png" }],
    ["meta", { property: "og:image:width", content: "1280" }],
    ["meta", { property: "og:image:height", content: "640" }],
    [
      "meta",
      {
        property: "og:image:alt",
        content: "WorkBills: Offline-first work billing & invoicing for Windows",
      },
    ],

    // Twitter / X Card defaults
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "twitter:creator", content: "@joyalsiby" }],
    ["meta", { name: "twitter:image", content: OG_IMAGE_URL }],
    [
      "meta",
      {
        name: "twitter:image:alt",
        content: "WorkBills: Offline-first work billing & invoicing for Windows",
      },
    ],

    // Structured Data (SoftwareApplication)
    ["script", { type: "application/ld+json" }, SOFTWARE_JSON_LD],
  ],

  transformHead({ pageData }) {
    const cleanPath = pageData.relativePath
      .replace(/(?:^|\/)index\.md$/, "")
      .replace(/\.md$/, "");
    const pageUrl = cleanPath ? `${SITE_URL}${cleanPath}` : SITE_URL;
    const rawTitle = pageData.frontmatter.title || pageData.title || "WorkBills";
    const fullTitle =
      rawTitle === "WorkBills" || rawTitle.includes("WorkBills")
        ? rawTitle
        : `${rawTitle} | WorkBills`;
    const description =
      pageData.frontmatter.description ||
      pageData.description ||
      DEFAULT_DESCRIPTION;

    return [
      ["link", { rel: "canonical", href: pageUrl }],
      ["meta", { property: "og:url", content: pageUrl }],
      ["meta", { property: "og:title", content: fullTitle }],
      ["meta", { property: "og:description", content: description }],
      ["meta", { name: "twitter:url", content: pageUrl }],
      ["meta", { name: "twitter:title", content: fullTitle }],
      ["meta", { name: "twitter:description", content: description }],
    ];
  },

  themeConfig: {
    logo: "/logo.svg",
    siteTitle: "WorkBills",

    nav: [
      { text: "Home", link: "/" },
      { text: "Handbook", link: "/README" },
      { text: "Architecture", link: "/ADVANCED" },
      {
        text: "Releases",
        link: "https://github.com/joyalsiby/WorkBills/releases/latest",
      },
      {
        text: "joyalsiby.com",
        link: "https://joyalsiby.com",
      },
    ],

    sidebar: [
      {
        text: "User Handbook",
        items: [
          { text: "Documentation Hub", link: "/README" },
          { text: "Getting Started & Installation", link: "/getting-started" },
          {
            text: "Dashboard & Revenue Analytics",
            link: "/dashboard-and-analytics",
          },
          {
            text: "Creating & Editing Bills",
            link: "/creating-and-editing-bills",
          },
          {
            text: "Clients, Schedules & Numbering",
            link: "/clients-and-billing-cycles",
          },
          {
            text: "Live Preview, Branding & Exports",
            link: "/exporting-and-branding",
          },
          {
            text: "Billing History, Search & Shortcuts",
            link: "/history-and-workflows",
          },
          {
            text: "Storage, Backups & Updates",
            link: "/storage-backups-and-updates",
          },
        ],
      },
      {
        text: "Technical & Releases",
        items: [
          { text: "Architecture & Advanced Guide", link: "/ADVANCED" },
          { text: "Dependencies & Tooling", link: "/DEPENDENCIES" },
          { text: "Latest Release Notes", link: "/RELEASE_NOTES" },
        ],
      },
    ],

    search: {
      provider: "local",
    },

    outline: {
      level: [2, 3],
      label: "On this page",
    },

    socialLinks: [
      { icon: "github", link: "https://github.com/joyalsiby/WorkBills" },
    ],

    editLink: {
      pattern: "https://github.com/joyalsiby/WorkBills/edit/main/docs/:path",
      text: "Edit this page on GitHub",
    },

    docFooter: {
      prev: "Previous",
      next: "Next",
    },

    footer: {
      message: "Vibe-coded, offline-first work billing & invoicing for Windows.",
      copyright:
        'Designed & directed by <a href="https://joyalsiby.com" target="_blank" rel="noopener noreferrer">Joyal Siby</a> · <a href="https://joyalsiby.com" target="_blank" rel="noopener noreferrer">joyalsiby.com</a>',
    },
  },
});
