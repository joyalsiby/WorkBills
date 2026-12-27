/**
 * Safe HTML and URL sanitization utilities for rich task descriptions and external links.
 * Prevents stored XSS from imported JSON backups or pasted HTML in WebView2 and exported reports.
 */

const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/**
 * Validates that a URL uses an allowed external scheme (http, https, or mailto).
 * Returns the trimmed URL if safe, or null if unsafe/empty.
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "hr",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "span",
  "sub",
  "sup",
  "pre",
  "code",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
]);

const ALLOWED_TABLE_ALIGNS = new Set(["left", "center", "right"]);

const DROP_WITH_CONTENT_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "applet",
  "svg",
  "math",
  "template",
  "noscript",
  "textarea",
  "title",
]);

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function serializeSanitizedNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeText(node.textContent || "");
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return "";
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (DROP_WITH_CONTENT_TAGS.has(tag)) {
    return "";
  }

  let childrenHtml = "";
  for (let i = 0; i < el.childNodes.length; i++) {
    childrenHtml += serializeSanitizedNode(el.childNodes[i]);
  }

  if (!ALLOWED_TAGS.has(tag)) {
    // Unwrap disallowed structural tags while preserving safe inner text/formatting
    return childrenHtml;
  }

  if (tag === "br") {
    return "<br/>";
  }

  if (tag === "hr") {
    return "<hr/>";
  }

  if (tag === "ul") {
    const checked = el.getAttribute("data-checked");
    if (checked === "true" || checked === "false") {
      return `<ul data-checked="${checked}">${childrenHtml}</ul>`;
    }
  }

  if (tag === "th" || tag === "td") {
    const rawAlign = (el.getAttribute("align") || "").trim().toLowerCase();
    if (ALLOWED_TABLE_ALIGNS.has(rawAlign)) {
      return `<${tag} align="${rawAlign}">${childrenHtml}</${tag}>`;
    }
    return `<${tag}>${childrenHtml}</${tag}>`;
  }

  if (tag === "a") {
    const safeHref = sanitizeExternalUrl(el.getAttribute("href"));
    if (!safeHref) {
      return childrenHtml;
    }
    return `<a href="${escapeText(safeHref)}" target="_blank" rel="noopener noreferrer">${childrenHtml}</a>`;
  }

  return `<${tag}>${childrenHtml}</${tag}>`;
}

/**
 * Sanitizes rich-text HTML (e.g. ReactQuill task descriptions) to a strict formatting allowlist.
 * Strips scripts, iframes, SVGs, inline event handlers, inline styles, and unsafe link protocols.
 */
export function sanitizeRichHtml(html?: string | null): string {
  if (!html) return "";
  const input = String(html);
  if (!input.trim()) return "";

  if (typeof DOMParser !== "undefined") {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(input, "text/html");
      let out = "";
      for (let i = 0; i < doc.body.childNodes.length; i++) {
        out += serializeSanitizedNode(doc.body.childNodes[i]);
      }
      return out;
    } catch {
      // Fall through to safe plain-text escape
    }
  }

  return escapeText(input);
}
