import { sanitizeExternalUrl, sanitizeRichHtml } from "./sanitize";

/**
 * Normalizes a pasted or typed URL string into a safe external URL.
 * Accepts http(s)://, mailto:, or bare www.example.com (auto-prefixed with https://).
 * Returns null if the input is not a standalone URL.
 */
export function normalizeLinkUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const candidate = /^www\./i.test(trimmed) ? `https://${trimmed}` : trimmed;
  return sanitizeExternalUrl(candidate);
}

/**
 * Normalizes user-entered URL inside the Edit Link dialog.
 * Allows bare domains like "example.com/path" by prefixing https:// when no scheme is present.
 */
export function normalizeEditableLinkUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return sanitizeExternalUrl(trimmed);
  }
  if (/^[^\s/]+\.[^\s/]{2,}(\/.*)?$/.test(trimmed)) {
    return sanitizeExternalUrl(`https://${trimmed}`);
  }
  return null;
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderInlineMarkdown(raw: string): string {
  // Protect inline code spans first so markers inside code aren't parsed
  const codeSpans: string[] = [];
  let text = raw.replace(/`([^`\n]+)`/g, (_, code: string) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${escapeHtmlText(code)}</code>`);
    return `@@WBCODE${idx}@@`;
  });

  // Protect Markdown links [label](url)
  const linkSpans: string[] = [];
  text = text.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (full, label: string, url: string) => {
      const safe = normalizeLinkUrl(url);
      if (!safe) return full;
      const idx = linkSpans.length;
      linkSpans.push(
        `<a href="${escapeHtmlText(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtmlText(
          label
        )}</a>`
      );
      return `@@WBLINK${idx}@@`;
    }
  );

  // Escape remaining raw HTML characters
  text = escapeHtmlText(text);

  // Bold (**text** or __text__)
  text = text.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([^_\n]+?)__/g, "<strong>$1</strong>");
  // Strikethrough (~~text~~)
  text = text.replace(/~~([^~\n]+?)~~/g, "<s>$1</s>");
  // Italic (*text* or _text_)
  text = text.replace(/(?<!\*)\*([^*\n]+?)\*(?!\*)/g, "<em>$1</em>");
  text = text.replace(/(?<![\w])_([^_\n]+?)_(?![\w])/g, "<em>$1</em>");

  // Restore link & code placeholders
  text = text.replace(/@@WBLINK(\d+)@@/g, (_, i) => linkSpans[Number(i)] || "");
  text = text.replace(/@@WBCODE(\d+)@@/g, (_, i) => codeSpans[Number(i)] || "");

  return text;
}

type TableAlign = "left" | "center" | "right" | "";

/**
 * Splits a Markdown pipe-table line into trimmed cell strings, respecting escaped pipes `\|`
 * and pipes inside inline code spans `` `a|b` ``.
 */
function splitTableRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.includes("|")) return null;

  let core = trimmed;
  if (core.startsWith("|")) core = core.slice(1);
  if (core.endsWith("|") && !core.endsWith("\\|")) {
    core = core.slice(0, -1);
  }

  const cells: string[] = [];
  let current = "";
  let inCode = false;

  for (let i = 0; i < core.length; i++) {
    const ch = core[i];
    if (ch === "\\" && i + 1 < core.length && core[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (ch === "`") {
      inCode = !inCode;
      current += ch;
      continue;
    }
    if (ch === "|" && !inCode) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells.length >= 1 ? cells : null;
}

/**
 * Parses a GFM table delimiter row such as `| :--- | :---: | ---: |` or `--- | ---`.
 * Returns column alignments if valid, otherwise null.
 */
function parseTableDelimiterRow(line: string): TableAlign[] | null {
  const cells = splitTableRow(line);
  if (!cells || cells.length === 0) return null;

  // Require at least one pipe and every cell matching optional colons + 1+ dashes
  if (!line.includes("|")) return null;
  const aligns: TableAlign[] = [];
  for (const cell of cells) {
    const c = cell.trim();
    if (!/^:?-{1,}:?$/.test(c)) return null;
    if (c.startsWith(":") && c.endsWith(":")) aligns.push("center");
    else if (c.endsWith(":")) aligns.push("right");
    else if (c.startsWith(":")) aligns.push("left");
    else aligns.push("");
  }
  return aligns;
}

function isTableStartAt(lines: string[], idx: number): TableAlign[] | null {
  if (idx + 1 >= lines.length) return null;
  const headerCells = splitTableRow(lines[idx]);
  if (!headerCells || headerCells.length === 0) return null;
  const aligns = parseTableDelimiterRow(lines[idx + 1]);
  if (!aligns) return null;
  if (headerCells.length !== aligns.length) return null;
  return aligns;
}

function buildHtmlTable(
  headerCells: string[],
  aligns: TableAlign[],
  bodyRows: string[][],
  cellToHtml: (raw: string) => string
): string {
  const colCount = headerCells.length;
  const alignAttr = (idx: number) =>
    aligns[idx] ? ` align="${aligns[idx]}"` : "";

  const headHtml = `<thead><tr>${headerCells
    .map((c, idx) => `<th${alignAttr(idx)}>${cellToHtml(c)}</th>`)
    .join("")}</tr></thead>`;

  const bodyHtml =
    bodyRows.length > 0
      ? `<tbody>${bodyRows
          .map((row) => {
            const padded = Array.from({ length: colCount }, (_, idx) => row[idx] ?? "");
            return `<tr>${padded
              .map((c, idx) => `<td${alignAttr(idx)}>${cellToHtml(c)}</td>`)
              .join("")}</tr>`;
          })
          .join("")}</tbody>`
      : "";

  return `<table>${headHtml}${bodyHtml}</table>`;
}

/**
 * Returns true if plain text contains a valid GitHub-Flavored Markdown table.
 */
export function containsMarkdownTableSyntax(text?: string | null): boolean {
  if (!text || !text.includes("|")) return false;
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length - 1; i++) {
    if (isTableStartAt(lines, i)) return true;
  }
  return false;
}

/**
 * Heuristic detector for plain-text clipboard content that clearly uses Markdown formatting
 * (tables, headings, lists, checklists, blockquotes, fenced code, bold, or Markdown links).
 */
export function looksLikeMarkdown(text: string): boolean {
  if (!text || text.trim().length < 3) return false;
  if (containsMarkdownTableSyntax(text)) return true;
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  return (
    lines.some((l) => /^#{1,3}\s+\S/.test(l)) ||
    lines.some((l) => /^[-*+]\s+\[[ xX]\]\s+\S/.test(l)) ||
    lines.some((l) => /^[-*+]\s+\S/.test(l) && lines.length > 1) ||
    lines.some((l) => /^\d+\.\s+\S/.test(l) && lines.length > 1) ||
    lines.some((l) => /^>\s+\S/.test(l)) ||
    /^```/m.test(text) ||
    /\*\*[^*\n]+\*\*/.test(text) ||
    /~~[^~\n]+~~/.test(text) ||
    /`[^`\n]+`/.test(text) ||
    /\[[^\]]+\]\((https?:\/\/|mailto:|www\.)[^)\s]+\)/.test(text)
  );
}

/**
 * Converts standard Markdown (including GFM pipe tables) into sanitized HTML.
 */
export function markdownToRichHtml(markdown: string): string {
  const src = (markdown || "").replace(/\r\n/g, "\n");
  if (!src.trim()) return "";

  const lines = src.split("\n");
  const blocks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip blank lines
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block ```
    if (/^```/.test(line.trim())) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      blocks.push(`<pre>${escapeHtmlText(codeLines.join("\n"))}</pre>`);
      continue;
    }

    // GFM Pipe Table (header row + delimiter row + body rows)
    const tableAligns = isTableStartAt(lines, i);
    if (tableAligns) {
      const headerCells = splitTableRow(lines[i])!;
      i += 2; // advance past header + delimiter
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        const rowCells = splitTableRow(lines[i]);
        if (!rowCells) break;
        bodyRows.push(rowCells);
        i += 1;
      }
      blocks.push(
        buildHtmlTable(headerCells, tableAligns, bodyRows, renderInlineMarkdown)
      );
      continue;
    }

    // Headings #, ##, ###
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(
        `<h${level}>${renderInlineMarkdown(headingMatch[2].trim())}</h${level}>`
      );
      i += 1;
      continue;
    }

    // Horizontal rule --- or ***
    if (/^\s*(?:[-*_]\s*){3,}$/.test(line)) {
      blocks.push("<hr/>");
      i += 1;
      continue;
    }

    // Blockquote > ...
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(renderInlineMarkdown(lines[i].replace(/^>\s?/, "")));
        i += 1;
      }
      blocks.push(`<blockquote>${quoteLines.join("<br/>")}</blockquote>`);
      continue;
    }

    // Checklist items: - [ ] / - [x]
    const checkMatch = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
    if (checkMatch) {
      const checked = checkMatch[1].toLowerCase() === "x";
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
        if (!m) break;
        const itemChecked = m[1].toLowerCase() === "x";
        if (itemChecked !== checked) break;
        items.push(`<li>${renderInlineMarkdown(m[2])}</li>`);
        i += 1;
      }
      blocks.push(
        `<ul data-checked="${checked ? "true" : "false"}">${items.join("")}</ul>`
      );
      continue;
    }

    // Bullet list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (
        i < lines.length &&
        /^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*[-*+]\s+\[[ xX]\]\s+/.test(lines[i])
      ) {
        items.push(
          `<li>${renderInlineMarkdown(lines[i].replace(/^\s*[-*+]\s+/, ""))}</li>`
        );
        i += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(
          `<li>${renderInlineMarkdown(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`
        );
        i += 1;
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Regular paragraph (group contiguous plain lines, stopping before any block or table start)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !isTableStartAt(lines, i) &&
      !/^(#{1,3}\s+|```|>\s?|\s*[-*+]\s+|\s*\d+\.\s+|\s*(?:[-*_]\s*){3,}$)/.test(
        lines[i]
      )
    ) {
      paraLines.push(renderInlineMarkdown(lines[i]));
      i += 1;
    }
    blocks.push(`<p>${paraLines.join("<br/>")}</p>`);
  }

  return sanitizeRichHtml(blocks.join(""));
}

function serializeInlineNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || "";
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.childNodes)
    .map(serializeInlineNodeToMarkdown)
    .join("");

  switch (tag) {
    case "br":
      return "\n";
    case "strong":
    case "b":
      return children.trim() ? `**${children}**` : children;
    case "em":
    case "i":
      return children.trim() ? `*${children}*` : children;
    case "s":
    case "strike":
      return children.trim() ? `~~${children}~~` : children;
    case "code":
      return children ? `\`${children}\`` : "";
    case "a": {
      const href = el.getAttribute("href");
      const safe = normalizeLinkUrl(href);
      if (!safe) return children;
      const label = children.trim() || safe;
      return `[${label}](${safe})`;
    }
    default:
      return children;
  }
}

function escapeTableCellMd(text: string): string {
  return text.replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();
}

function serializeTableElementToMarkdown(tableEl: Element): string {
  const rowEls = Array.from(tableEl.querySelectorAll("tr"));
  if (rowEls.length === 0) return "";

  const rows: { cells: string[]; aligns: TableAlign[] }[] = [];
  for (const tr of rowEls) {
    const cellEls = Array.from(tr.children).filter((c) => {
      const t = c.tagName.toLowerCase();
      return t === "th" || t === "td";
    });
    if (cellEls.length === 0) continue;
    const cells = cellEls.map((c) =>
      escapeTableCellMd(
        Array.from(c.childNodes).map(serializeInlineNodeToMarkdown).join("")
      )
    );
    const aligns: TableAlign[] = cellEls.map((c) => {
      const a = (c.getAttribute("align") || "").toLowerCase();
      if (a === "left" || a === "center" || a === "right") return a;
      return "";
    });
    rows.push({ cells, aligns });
  }

  if (rows.length === 0) return "";
  const colCount = Math.max(...rows.map((r) => r.cells.length));
  const padRow = (cells: string[]) =>
    Array.from({ length: colCount }, (_, idx) => cells[idx] ?? "");

  const header = padRow(rows[0].cells);
  const headerAligns = rows[0].aligns;
  const delim = Array.from({ length: colCount }, (_, idx) => {
    const a = headerAligns[idx] || "";
    if (a === "center") return ":---:";
    if (a === "right") return "---:";
    if (a === "left") return ":---";
    return "---";
  });

  const mdLines = [
    `| ${header.join(" | ")} |`,
    `| ${delim.join(" | ")} |`,
    ...rows.slice(1).map((r) => `| ${padRow(r.cells).join(" | ")} |`),
  ];
  return mdLines.join("\n");
}

/**
 * Converts sanitized rich HTML (including tables) back into clean, human-editable Markdown.
 */
export function richHtmlToMarkdown(html?: string | null): string {
  if (!html || !html.trim()) return "";
  if (typeof DOMParser === "undefined") {
    return html.replace(/<[^>]+>/g, "").trim();
  }

  // Upgrade any legacy raw pipe-table paragraphs first so they serialize cleanly as one GFM table
  const normalized = renderRichDescriptionHtml(html);
  const doc = new DOMParser().parseFromString(normalized, "text/html");
  const blocks: string[] = [];

  for (let i = 0; i < doc.body.childNodes.length; i++) {
    const node = doc.body.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent || "").trim();
      if (t) blocks.push(t);
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;

    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    const inline = () =>
      Array.from(el.childNodes)
        .map(serializeInlineNodeToMarkdown)
        .join("")
        .trim();

    if (tag === "table") {
      const mdTable = serializeTableElementToMarkdown(el);
      if (mdTable) blocks.push(mdTable);
    } else if (tag === "h1") {
      const content = inline();
      if (content) blocks.push(`# ${content}`);
    } else if (tag === "h2") {
      const content = inline();
      if (content) blocks.push(`## ${content}`);
    } else if (tag === "h3") {
      const content = inline();
      if (content) blocks.push(`### ${content}`);
    } else if (tag === "hr") {
      blocks.push("---");
    } else if (tag === "blockquote") {
      const content = inline();
      if (content) {
        blocks.push(
          content
            .split("\n")
            .map((l) => `> ${l}`)
            .join("\n")
        );
      }
    } else if (tag === "pre") {
      const rawCode = (el.textContent || "").replace(/\n$/, "");
      blocks.push(`\`\`\`\n${rawCode}\n\`\`\``);
    } else if (tag === "ul") {
      const checkedAttr = el.getAttribute("data-checked");
      const items = Array.from(el.children)
        .filter((c) => c.tagName.toLowerCase() === "li")
        .map((li) => {
          const text = Array.from(li.childNodes)
            .map(serializeInlineNodeToMarkdown)
            .join("")
            .trim();
          if (checkedAttr === "true") return `- [x] ${text}`;
          if (checkedAttr === "false") return `- [ ] ${text}`;
          return `- ${text}`;
        })
        .filter((s) => s.length > 2);
      if (items.length) blocks.push(items.join("\n"));
    } else if (tag === "ol") {
      const items = Array.from(el.children)
        .filter((c) => c.tagName.toLowerCase() === "li")
        .map((li, idx) => {
          const text = Array.from(li.childNodes)
            .map(serializeInlineNodeToMarkdown)
            .join("")
            .trim();
          return `${idx + 1}. ${text}`;
        });
      if (items.length) blocks.push(items.join("\n"));
    } else if (tag === "p") {
      const content = inline();
      if (content) blocks.push(content);
    } else {
      const content = inline();
      if (content) blocks.push(content);
    }
  }

  return blocks.join("\n\n").trim();
}

/**
 * Splits a single sanitized HTML line (which may already contain <a>, <strong>, etc.)
 * into table cell HTML fragments by splitting on unescaped `|` characters outside HTML tags.
 */
function splitHtmlTableLine(htmlLine: string): string[] | null {
  const trimmed = htmlLine.trim();
  if (!trimmed || !trimmed.includes("|")) return null;

  // Strip optional leading and trailing outer pipes (outside tags)
  let core = trimmed;
  if (core.startsWith("|")) core = core.slice(1);
  if (core.endsWith("|") && !core.endsWith("\\|")) {
    core = core.slice(0, -1);
  }

  const cells: string[] = [];
  let current = "";
  let inTag = false;

  for (let i = 0; i < core.length; i++) {
    const ch = core[i];
    if (ch === "<") {
      inTag = true;
      current += ch;
      continue;
    }
    if (ch === ">") {
      inTag = false;
      current += ch;
      continue;
    }
    if (!inTag && ch === "\\" && i + 1 < core.length && core[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (!inTag && ch === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells.length >= 1 ? cells : null;
}

/**
 * Sanitizes rich task description HTML AND seamlessly upgrades any raw GFM pipe-table lines
 * stored inside <p> / <br> blocks (e.g. from older saved tasks) into proper <table> HTML.
 */
export function renderRichDescriptionHtml(html?: string | null): string {
  const sanitized = sanitizeRichHtml(html);
  if (!sanitized || !sanitized.includes("|") || typeof DOMParser === "undefined") {
    return sanitized;
  }

  const doc = new DOMParser().parseFromString(sanitized, "text/html");
  // Flatten top-level <p> elements into individual lines when they look like pipe rows,
  // while keeping non-paragraph blocks intact.
  type Entry =
    | { kind: "line"; plain: string; html: string }
    | { kind: "block"; html: string };

  const entries: Entry[] = [];

  for (let i = 0; i < doc.body.childNodes.length; i++) {
    const node = doc.body.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || "").trim();
      if (txt) {
        entries.push({ kind: "line", plain: txt, html: escapeHtmlText(txt) });
      }
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (tag === "p") {
      // A single <p> may contain multiple <br/>-separated pipe rows
      const rawInner = el.innerHTML;
      const htmlLines = rawInner.split(/<br\s*\/?>/i);
      for (const hLine of htmlLines) {
        const plain = hLine.replace(/<[^>]+>/g, "").trim();
        if (plain) {
          entries.push({ kind: "line", plain, html: hLine.trim() });
        }
      }
    } else {
      entries.push({ kind: "block", html: el.outerHTML });
    }
  }

  const out: string[] = [];
  let i = 0;
  let upgraded = false;

  while (i < entries.length) {
    const cur = entries[i];
    if (cur.kind === "block") {
      out.push(cur.html);
      i += 1;
      continue;
    }

    const next = entries[i + 1];
    if (next && next.kind === "line") {
      const headerHtmlCells = splitHtmlTableLine(cur.html);
      const aligns = parseTableDelimiterRow(next.plain);
      if (headerHtmlCells && aligns && headerHtmlCells.length === aligns.length) {
        upgraded = true;
        i += 2;
        const bodyRows: string[][] = [];
        while (
          i < entries.length &&
          entries[i].kind === "line" &&
          (entries[i] as { kind: "line"; plain: string; html: string }).plain.includes("|")
        ) {
          const rowCells = splitHtmlTableLine(
            (entries[i] as { kind: "line"; plain: string; html: string }).html
          );
          if (!rowCells) break;
          bodyRows.push(rowCells);
          i += 1;
        }
        out.push(
          buildHtmlTable(headerHtmlCells, aligns, bodyRows, (cellHtml) => cellHtml)
        );
        continue;
      }
    }

    out.push(`<p>${cur.html}</p>`);
    i += 1;
  }

  return upgraded ? sanitizeRichHtml(out.join("")) : sanitized;
}

/**
 * Returns true if the task description HTML contains an HTML <table> or GFM pipe-table lines.
 */
export function containsHtmlOrMarkdownTable(html?: string | null): boolean {
  if (!html) return false;
  if (/<table\b/i.test(html)) return true;
  if (!html.includes("|")) return false;
  const rendered = renderRichDescriptionHtml(html);
  return /<table\b/i.test(rendered);
}
