import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const pkg = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8")
) as { version?: string };
const appVersion = pkg.version || "0.0.0";

const host = process.env.TAURI_DEV_HOST;

async function loadFreshBackend() {
  const backendPath = path.resolve(process.cwd(), "local-backend/server.mjs");
  const mtime = fs.statSync(backendPath).mtimeMs;
  const fileUrl = `${pathToFileURL(backendPath).href}?t=${mtime}`;
  return import(fileUrl);
}

/**
 * Vite Embedded Local Filesystem & Native Dialog Backend Plugin
 * Mirrors the Tauri v2 Rust commands so running `npm run dev` or the
 * 1-click Zero-Chrome Desktop Window Launcher reads/writes the exact same
 * `%APPDATA%\WorkBills\settings.json` (auto-migrated from legacy `weekly-work-billing`) and `workbills.db` SQLite workspace database
 * and opens native Windows Explorer file/folder dialogs.
 */
function workbillsLocalBackendPlugin(): Plugin {
  return {
    name: "workbills-local-backend",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/__workbills/")) {
          return next();
        }

        // Guard local RPC against cross-origin browser CSRF
        const origin = String(req.headers.origin || "");
        const allowedOrigins = new Set([
          "http://localhost:1425",
          "http://127.0.0.1:1425",
        ]);
        if (origin && !allowedOrigins.has(origin)) {
          res.setHeader("Content-Type", "application/json");
          res.writeHead(403);
          res.end(JSON.stringify({ ok: false, message: "Forbidden origin" }));
          return;
        }
        const contentType = String(req.headers["content-type"] || "").toLowerCase();
        if (req.method === "POST" && !contentType.includes("application/json")) {
          res.setHeader("Content-Type", "application/json");
          res.writeHead(415);
          res.end(
            JSON.stringify({ ok: false, message: "Content-Type must be application/json" })
          );
          return;
        }

        res.setHeader("Content-Type", "application/json");
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", async () => {
          try {
            const backend = await loadFreshBackend();
            const parsed = body ? JSON.parse(body) : {};

            if (req.url === "/__workbills/rpc" && req.method === "POST") {
              const { cmd, args } = parsed;
              const data = await backend.executeCommand(cmd, args || {});
              res.writeHead(200);
              res.end(JSON.stringify({ ok: true, data }));
              return;
            }

            res.writeHead(404);
            res.end(JSON.stringify({ ok: false, message: "Not found" }));
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            res.writeHead(500);
            res.end(JSON.stringify({ ok: false, message: msg }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), workbillsLocalBackendPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  clearScreen: false,
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "lucide-react", "framer-motion"],
          pdf: ["jspdf", "jspdf-autotable"],
        },
      },
    },
  },
  server: {
    port: 1425,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1426,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**", "**/data/**"],
    },
  },
});
