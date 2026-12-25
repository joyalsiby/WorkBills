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
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (full, label: string, url: string) => {
    const safe = normalizeLinkUrl(url);
    if (!safe) return full;
    const idx = linkSpans.length;
    linkSpans.push(
      `<a href="${escapeHtmlText(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtmlText(
        label
      )}</a>`
    );
    return `@@WBLINK${idx}@@`;
  });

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

/**
 * Heuristic detector for plain-text clipboard content that clearly uses Markdown formatting
 * (headings, lists, checklists, blockquotes, fenced code, bold, or Markdown links).
 */
export function looksLikeMarkdown(text: string): boolean {
  if (!text || text.trim().length < 3) return false;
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
 * Converts standard Markdown into sanitized Quill-compatible rich HTML.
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

    // Headings #, ##, ###
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(`<h${level}>${renderInlineMarkdown(headingMatch[2].trim())}</h${level}>`);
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
      blocks.push(`<ul data-checked="${checked ? "true" : "false"}">${items.join("")}</ul>`);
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
        items.push(`<li>${renderInlineMarkdown(lines[i].replace(/^\s*[-*+]\s+/, ""))}</li>`);
        i += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInlineMarkdown(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`);
        i += 1;
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Regular paragraph (group contiguous plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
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

/**
 * Converts Quill / sanitized rich HTML back into clean, human-editable Markdown.
 */
export function richHtmlToMarkdown(html?: string | null): string {
  if (!html || !html.trim()) return "";
  if (typeof DOMParser === "undefined") {
    return html.replace(/<[^>]+>/g, "").trim();
  }

  const doc = new DOMParser().parseFromString(sanitizeRichHtml(html), "text/html");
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

    if (tag === "h1") {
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
