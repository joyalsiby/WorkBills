import { defineConfig } from "vitepress";

export default defineConfig({
  base: "/WorkBills/",
  title: "WorkBills",
  description:
    "Offline-first Windows desktop app for logging deliverables, managing clients, calculating itemized rates, and exporting client-ready HTML & PDF invoices.",
  cleanUrls: true,
  lastUpdated: true,

  head: [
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
    ["link", { rel: "icon", type: "image/svg+xml", href: "/WorkBills/logo.svg" }],
    ["link", { rel: "icon", type: "image/png", href: "/WorkBills/logo.png" }],
    ["meta", { name: "theme-color", content: "#050814" }],
  ],

  themeConfig: {
    logo: "/logo.svg",
    siteTitle: "WorkBills",

    nav: [
      { text: "Home", link: "/" },
      { text: "Handbook", link: "/README" },
      { text: "Getting Started", link: "/getting-started" },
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
          { text: "Dashboard & Revenue Analytics", link: "/dashboard-and-analytics" },
          { text: "Creating & Editing Bills", link: "/creating-and-editing-bills" },
          { text: "Clients, Schedules & Numbering", link: "/clients-and-billing-cycles" },
          { text: "Live Preview, Branding & Exports", link: "/exporting-and-branding" },
          { text: "Billing History, Search & Shortcuts", link: "/history-and-workflows" },
          { text: "Storage, Backups & Updates", link: "/storage-backups-and-updates" },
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
