import { ReleaseAsset, ReleaseAssetKind, UpdateInfo } from "../types";
import { backendService } from "../services/backend";

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "2.4.110";

export const GITHUB_REPO = "joyalsiby/WorkBills";
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases`;
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const RELEASE_CACHE_KEY = "workbills_release_cache_v2";

interface GitHubAssetPayload {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  html_url?: string;
  published_at?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubAssetPayload[];
}

export function normalizeVersion(raw: string): string {
  return String(raw || "")
    .trim()
    .replace(/^v/i, "");
}

/**
 * Compares two SemVer-style version strings (including 3-digit patch numbers like 2.0.200).
 * Returns > 0 if `a > b`, < 0 if `a < b`, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const [aCore, aPre] = normalizeVersion(a).split("-", 2);
  const [bCore, bPre] = normalizeVersion(b).split("-", 2);

  const aParts = aCore.split(".").map((n) => parseInt(n, 10) || 0);
  const bParts = bCore.split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(aParts.length, bParts.length, 3);

  for (let i = 0; i < len; i++) {
    const av = aParts[i] || 0;
    const bv = bParts[i] || 0;
    if (av !== bv) return av - bv;
  }

  // Stable release beats prerelease of the same core version
  if (!aPre && bPre) return 1;
  if (aPre && !bPre) return -1;
  if (aPre && bPre) return aPre.localeCompare(bPre);
  return 0;
}

export function classifyAsset(name: string): ReleaseAssetKind {
  const lower = name.toLowerCase();
  if (lower.endsWith("-setup.exe") || lower.includes("setup.exe")) {
    return "installer";
  }
  if (lower.endsWith(".msi")) {
    return "msi";
  }
  if (lower.includes("portable") && lower.endsWith(".exe")) {
    return "portable";
  }
  return "other";
}

export function getAssetDisplayLabel(asset: ReleaseAsset): string {
  switch (asset.kind) {
    case "installer":
      return "Windows Installer (.exe, Recommended)";
    case "msi":
      return "Windows MSI Package (.msi)";
    case "portable":
      return "Standalone Portable (.exe)";
    default:
      return asset.name;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val >= 100 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

export function extractReleaseHighlights(markdown: string, maxItems = 5): string[] {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);
  const highlights: string[] = [];

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("- ") && !trimmed.startsWith("* ")) continue;
    const cleaned = trimmed
      .slice(2)
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .trim();
    if (!cleaned || cleaned.toLowerCase().startsWith("full details in")) continue;
    highlights.push(cleaned);
    if (highlights.length >= maxItems) break;
  }

  return highlights;
}

interface CachedReleaseEntry {
  etag?: string;
  payload: GitHubReleasePayload;
}

function readCachedRelease(): CachedReleaseEntry | null {
  try {
    const raw = localStorage.getItem(RELEASE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedReleaseEntry;
    if (parsed?.payload && typeof parsed.payload === "object") {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedRelease(entry: CachedReleaseEntry): void {
  try {
    localStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // ignore storage errors
  }
}

function parseReleasePayload(
  data: GitHubReleasePayload,
  currentVersion: string
): UpdateInfo {
  const latestVersion = normalizeVersion(data.tag_name || data.name || "");
  if (!latestVersion) {
    throw new Error("Latest GitHub release is missing a version tag.");
  }

  const rawAssets = Array.isArray(data.assets) ? data.assets : [];
  const assets: ReleaseAsset[] = rawAssets
    .filter(
      (
        a
      ): a is Required<
        Pick<GitHubAssetPayload, "name" | "browser_download_url">
      > &
        GitHubAssetPayload => Boolean(a?.name && a?.browser_download_url)
    )
    .map((a) => ({
      name: a.name,
      downloadUrl: a.browser_download_url,
      size: Number(a.size) || 0,
      kind: classifyAsset(a.name),
    }))
    .sort((a, b) => {
      const order: Record<ReleaseAssetKind, number> = {
        installer: 0,
        msi: 1,
        portable: 2,
        other: 3,
      };
      return order[a.kind] - order[b.kind];
    });

  const recommendedAsset =
    assets.find((a) => a.kind === "installer") ||
    assets.find((a) => a.kind === "msi") ||
    assets.find((a) => a.kind === "portable") ||
    assets[0] ||
    null;

  return {
    currentVersion: normalizeVersion(currentVersion),
    latestVersion,
    hasUpdate: compareVersions(latestVersion, currentVersion) > 0,
    releaseName: data.name || `WorkBills v${latestVersion}`,
    releaseUrl: data.html_url || RELEASES_PAGE_URL,
    publishedAt: data.published_at || "",
    releaseNotes: data.body || "",
    recommendedAsset,
    assets,
  };
}

export async function fetchLatestRelease(
  currentVersion: string = APP_VERSION,
  timeoutMs = 12000
): Promise<UpdateInfo> {
  // 1. Prefer native backend lookup (Tauri Rust / local Node backend):
  //    static latest.json CDN -> GitHub API -> /releases/latest redirect (zero API rate limit!)
  try {
    const nativePayload = await backendService.fetchLatestReleasePayload();
    if (nativePayload) {
      const parsed = nativePayload as GitHubReleasePayload;
      writeCachedRelease({ payload: parsed });
      return parseReleasePayload(parsed, currentVersion);
    }
  } catch (err) {
    // In native runtimes, surface offline/network failure cleanly instead of hitting uncached API
    if (
      typeof window !== "undefined" &&
      ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
    ) {
      throw err instanceof Error
        ? err
        : new Error("Unable to check for updates.");
    }
  }

  // 2. Standalone browser fallback: conditional ETag (If-None-Match) request so 304 uses 0 quota
  const cached = readCachedRelease();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
    };
    if (cached?.etag) {
      headers["If-None-Match"] = cached.etag;
    }

    const res = await fetch(LATEST_RELEASE_API_URL, {
      method: "GET",
      headers,
      signal: controller.signal,
    });

    if (res.status === 304 && cached?.payload) {
      return parseReleasePayload(cached.payload, currentVersion);
    }

    if (!res.ok) {
      if (res.status === 404) {
        throw new Error("No published releases found on GitHub yet.");
      }
      if (res.status === 403 || res.status === 429) {
        if (cached?.payload) {
          return parseReleasePayload(cached.payload, currentVersion);
        }
        const resetSec = Number(res.headers.get("x-ratelimit-reset") || 0);
        const minsLeft =
          resetSec > 0
            ? Math.max(1, Math.ceil((resetSec * 1000 - Date.now()) / 60000))
            : 0;
        throw new Error(
          minsLeft > 0
            ? `GitHub API rate limit reached. Try again in ~${minsLeft} min.`
            : "GitHub API rate limit reached. Try again later."
        );
      }
      throw new Error(`GitHub returned HTTP ${res.status}.`);
    }

    const data = (await res.json()) as GitHubReleasePayload;
    const etag = res.headers.get("etag") || undefined;
    writeCachedRelease({ etag, payload: data });
    return parseReleasePayload(data, currentVersion);
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Update check timed out. Check your internet connection.");
    }
    throw err instanceof Error
      ? err
      : new Error("Unable to check for updates.");
  } finally {
    window.clearTimeout(timer);
  }
}
