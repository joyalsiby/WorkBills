import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = process.cwd();
const DOCS_DIR = path.join(REPO_ROOT, "docs");
const IMAGES_SRC = path.join(DOCS_DIR, "images");
const OUT_DIR = path.resolve(REPO_ROOT, process.argv[2] || ".wiki-build");

const REPO_URL = "https://github.com/joyalsiby/WorkBills";
const PAGES_URL = "https://joyalsiby.github.io/WorkBills/";

/**
 * Canonical mapping from docs/*.md -> GitHub Wiki page slug (without .md).
 * `docs/index.md` is VitePress-only (homepage) and excluded from Wiki.
 */
const PAGE_MAP = [
  {
    src: "README.md",
    slug: "Home",
    title: "Home",
    group: "User Handbook",
  },
  {
    src: "getting-started.md",
    slug: "Getting-Started",
    title: "Getting Started & Installation",
    group: "User Handbook",
  },
  {
    src: "dashboard-and-analytics.md",
    slug: "Dashboard-and-Analytics",
    title: "Dashboard & Revenue Analytics",
    group: "User Handbook",
  },
  {
    src: "creating-and-editing-bills.md",
    slug: "Creating-and-Editing-Bills",
    title: "Creating & Editing Bills",
    group: "User Handbook",
  },
  {
    src: "clients-and-billing-cycles.md",
    slug: "Clients-and-Billing-Cycles",
    title: "Clients, Schedules & Numbering",
    group: "User Handbook",
  },
  {
    src: "exporting-and-branding.md",
    slug: "Exporting-and-Branding",
    title: "Live Preview, Branding & Exports",
    group: "User Handbook",
  },
  {
    src: "history-and-workflows.md",
    slug: "History-and-Workflows",
    title: "Billing History, Search & Shortcuts",
    group: "User Handbook",
  },
  {
    src: "storage-backups-and-updates.md",
    slug: "Storage-Backups-and-Updates",
    title: "Storage, Backups & Updates",
    group: "User Handbook",
  },
  {
    src: "ADVANCED.md",
    slug: "Architecture-and-Advanced-Guide",
    title: "Architecture & Advanced Guide",
    group: "Technical & Releases",
  },
  {
    src: "DEPENDENCIES.md",
    slug: "Dependencies",
    title: "Dependencies & Tooling",
    group: "Technical & Releases",
  },
  {
    src: "RELEASE_NOTES.md",
    slug: "Release-Notes",
    title: "Latest Release Notes",
    group: "Technical & Releases",
  },
];

const SLUG_BY_FILE = new Map(
  PAGE_MAP.map((entry) => [entry.src.toLowerCase(), entry.slug])
);

function rewriteLinkTarget(rawTarget) {
  const target = rawTarget.trim();
  if (
    !target ||
    target.startsWith("http://") ||
    target.startsWith("https://") ||
    target.startsWith("mailto:") ||
    target.startsWith("#")
  ) {
    return target;
  }

  // Relative image links inside docs/images/ -> images/...
  if (/^(?:\.\/)?images\//.test(target)) {
    return target.replace(/^\.\//, "");
  }

  // Relative markdown doc links -> Wiki page slugs
  const match = target.match(/^(?:\.\/)?([^#?]+\.md)(#.*)?$/i);
  if (match) {
    const fileName = path.basename(match[1]).toLowerCase();
    const anchor = match[2] || "";
    const slug = SLUG_BY_FILE.get(fileName);
    if (slug) {
      return `${slug}${anchor}`;
    }
  }

  return target;
}

function transformMarkdownForWiki(content) {
  let out = content.replace(/\r\n/g, "\n");

  // Unwrap <div class="gh-nav"> ... </div> wrappers so GitHub Wiki renders clean markdown nav
  out = out.replace(/<div\s+class="gh-nav">\s*/gi, "");
  out = out.replace(/\s*<\/div>/gi, "");

  // Rewrite Markdown links & images: [text](target) and ![alt](target)
  out = out.replace(/(!?\[[^\]]*\])\(([^)\s]+)(\s+"[^"]*")?\)/g, (full, label, url, title) => {
    const rewritten = rewriteLinkTarget(url);
    return `${label}(${rewritten}${title || ""})`;
  });

  // Rewrite HTML <img src="./images/..."> if present
  out = out.replace(/(<img\b[^>]*\bsrc=["'])(\.\/)?(images\/[^"']+)(["'])/gi, "$1$3$4");

  // Collapse excess leading blank lines
  out = out.replace(/^\n+/, "");

  return out.endsWith("\n") ? out : `${out}\n`;
}

function buildSidebar() {
  const handbook = PAGE_MAP.filter((p) => p.group === "User Handbook");
  const technical = PAGE_MAP.filter((p) => p.group === "Technical & Releases");

  const lines = [
    "### User Handbook",
    "",
    ...handbook.map((p) => `- [${p.title}](${p.slug})`),
    "",
    "### Technical & Releases",
    "",
    ...technical.map((p) => `- [${p.title}](${p.slug})`),
    "",
    "---",
    "",
    `- [Docs Website](${PAGES_URL})`,
    `- [GitHub Repository](${REPO_URL})`,
    `- [Download Latest](${REPO_URL}/releases/latest)`,
    `- [Changelog](${REPO_URL}/blob/main/CHANGELOG.md)`,
    `- [Made by Joyal Siby (joyalsiby.com)](https://joyalsiby.com)`,
    "",
  ];
  return lines.join("\n");
}

function buildFooter() {
  return [
    `[Docs Site](${PAGES_URL}) · [Repository](${REPO_URL}) · [Releases](${REPO_URL}/releases/latest) · [Changelog](${REPO_URL}/blob/main/CHANGELOG.md) · [Issues](${REPO_URL}/issues) · [joyalsiby.com](https://joyalsiby.com)`,
    "",
    "<sub>Vibe coded · Designed & directed by [Joyal Siby](https://joyalsiby.com) · Auto-synced from `docs/` on pushes to `main`.</sub>",
    "",
  ].join("\n");
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Clean previously generated markdown pages & images directory while preserving .git if targeting a cloned wiki repo
  for (const entry of fs.readdirSync(OUT_DIR)) {
    if (entry === ".git") continue;
    const full = path.join(OUT_DIR, entry);
    if (entry === "images" || entry.endsWith(".md")) {
      fs.rmSync(full, { recursive: true, force: true });
    }
  }

  // Copy docs/images/ -> <OUT_DIR>/images/
  const imagesDest = path.join(OUT_DIR, "images");
  if (fs.existsSync(IMAGES_SRC)) {
    fs.mkdirSync(imagesDest, { recursive: true });
    for (const file of fs.readdirSync(IMAGES_SRC)) {
      const srcPath = path.join(IMAGES_SRC, file);
      if (fs.statSync(srcPath).isFile()) {
        fs.copyFileSync(srcPath, path.join(imagesDest, file));
      }
    }
  }

  // Transform and write each mapped page
  let count = 0;
  for (const page of PAGE_MAP) {
    const srcPath = path.join(DOCS_DIR, page.src);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing source doc file: ${srcPath}`);
    }
    const raw = fs.readFileSync(srcPath, "utf8");
    const transformed = transformMarkdownForWiki(raw);
    const destPath = path.join(OUT_DIR, `${page.slug}.md`);
    fs.writeFileSync(destPath, transformed, "utf8");
    count += 1;
  }

  fs.writeFileSync(path.join(OUT_DIR, "_Sidebar.md"), buildSidebar(), "utf8");
  fs.writeFileSync(path.join(OUT_DIR, "_Footer.md"), buildFooter(), "utf8");

  console.log(
    `Built GitHub Wiki output in ${OUT_DIR}: ${count} pages + _Sidebar.md + _Footer.md + images/.`
  );
}

main();
