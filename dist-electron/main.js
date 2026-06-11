import { app as h, ipcMain as f, dialog as y, BrowserWindow as S, shell as T } from "electron";
import { fileURLToPath as E } from "node:url";
import l from "node:path";
import r from "node:fs";
const $ = l.dirname(E(import.meta.url));
process.env.APP_ROOT = l.join($, "..");
const u = process.env.VITE_DEV_SERVER_URL, M = l.join(process.env.APP_ROOT, "dist-electron"), j = l.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = u ? l.join(process.env.APP_ROOT, "public") : j;
let o, w = !1;
function _() {
  o = new S({
    width: 1024,
    height: 768,
    minWidth: 800,
    minHeight: 600,
    title: "Weekly Work Billing",
    icon: l.join(process.env.VITE_PUBLIC, "logo.png"),
    autoHideMenuBar: !0,
    webPreferences: {
      preload: l.join($, "preload.mjs")
    }
  }), o.setMenuBarVisibility(!1), o.setMenu(null), o.webContents.on("before-input-event", (e, t) => {
    t.control && t.key.toLowerCase() === "r" && (e.preventDefault(), o == null || o.reload());
  }), o.webContents.on("did-finish-load", () => {
    o == null || o.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), setTimeout(async () => {
      const e = await (o == null ? void 0 : o.webContents.executeJavaScript("document.body.innerHTML"));
      console.log("[Renderer DOM]:", e ? e.substring(0, 300) : "null");
    }, 2e3);
  }), o.on("close", (e) => {
    console.log("[Main] Window close event triggered. isForceClose:", w), w || (e.preventDefault(), console.log("[Main] Sending window-close-request to renderer"), o == null || o.webContents.send("window-close-request"));
  }), o.webContents.setWindowOpenHandler(({ url: e }) => ((e.startsWith("http:") || e.startsWith("https:")) && T.openExternal(e), { action: "deny" })), o.webContents.on("will-navigate", (e, t) => {
    u && t.startsWith(u) || (t.startsWith("http:") || t.startsWith("https:")) && (e.preventDefault(), T.openExternal(t));
  }), u ? o.loadURL(u) : (o.loadFile(l.join(j, "index.html")), o.webContents.on("console-message", (e, t, n) => {
    console.log(`[Renderer] ${n}`);
  }));
}
h.on("window-all-closed", () => {
  process.platform !== "darwin" && (h.quit(), o = null);
});
f.on("force-close-window", () => {
  w = !0, h.quit();
});
f.handle("select-folder", async () => {
  if (!o) return null;
  const e = await y.showOpenDialog(o, {
    properties: ["openDirectory"]
  });
  return e.canceled ? null : e.filePaths[0];
});
f.handle("get-settings", async () => {
  const e = l.join(h.getPath("userData"), "settings.json");
  return r.existsSync(e) ? JSON.parse(r.readFileSync(e, "utf8")) : null;
});
f.handle("save-settings", async (e, t) => {
  const n = l.join(h.getPath("userData"), "settings.json");
  r.writeFileSync(n, JSON.stringify(t, null, 2));
});
f.handle("get-history", async (e, t) => {
  if (!t || !r.existsSync(t)) return [];
  const n = r.readdirSync(t).filter((i) => i.endsWith(".json")), a = /* @__PURE__ */ new Map();
  return n.forEach((i) => {
    try {
      const s = JSON.parse(r.readFileSync(l.join(t, i), "utf8"));
      s && s.id && a.set(s.id, s);
    } catch {
    }
  }), Array.from(a.values()).sort((i, s) => new Date(s.date).getTime() - new Date(i.date).getTime());
});
f.handle("save-bill", async (e, t, n) => {
  if (!t) return;
  r.existsSync(t) || r.mkdirSync(t, { recursive: !0 });
  const a = r.readdirSync(t).filter((x) => x.endsWith(".json"));
  for (const x of a) {
    const g = l.join(t, x);
    try {
      JSON.parse(r.readFileSync(g, "utf8")).id === n.id && r.unlinkSync(g);
    } catch {
    }
  }
  const d = new Date(n.date).toISOString().split("T")[0], i = n.title.replace(/[^a-z0-9]/gi, "_").toLowerCase(), s = `bill-${d}-${i}.json`, m = l.join(t, s);
  r.writeFileSync(m, JSON.stringify(n, null, 2));
});
f.handle("delete-bill", async (e, t, n) => {
  if (!t || !r.existsSync(t)) return !1;
  const a = r.readdirSync(t).filter((i) => i.endsWith(".json"));
  let d = !1;
  for (const i of a) {
    const s = l.join(t, i);
    try {
      JSON.parse(r.readFileSync(s, "utf8")).id === n && (r.unlinkSync(s), d = !0);
    } catch (m) {
      console.error(m);
    }
  }
  return d;
});
function z(e) {
  const t = `
    * { box-sizing: border-box; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .costs { width: 100%; border-collapse: collapse; margin: 16px 0; }
    .costs th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e4e4e7; padding: 8px 0; }
    .costs td { padding: 10px 0; border-bottom: 1px solid #f4f4f5; font-size: 13px; }
    .task-total { text-align: right; font-weight: bold; margin-top: 12px; }
  `;
  switch (e) {
    case "minimalist":
      return t + `
        body { font-family: -apple-system, sans-serif; padding: 40px; color: #111; max-width: 800px; margin: 0 auto; }
        h1 { font-size: 24px; font-weight: 500; margin-bottom: 32px; border-bottom: 1px solid #eee; padding-bottom: 16px; }
        .task-card { margin-bottom: 40px; }
        .task-card h3 { font-size: 17px; margin-bottom: 8px; }
        .description { font-size: 14px; color: #444; margin-bottom: 12px; }
        .assets, .clickup { font-size: 12px; color: #666; margin-bottom: 8px; }
        .grand-total { text-align: right; font-size: 20px; font-weight: 600; margin-top: 48px; border-top: 1px solid #000; padding-top: 16px; }
      `;
    case "corporate":
      return t + `
        body { font-family: "Times New Roman", serif; padding: 50px; color: #000; max-width: 800px; margin: 0 auto; }
        h1 { text-align: center; border: 2px solid #000; padding: 15px; margin-bottom: 40px; text-transform: uppercase; }
        .task-card { margin-bottom: 48px; border: 1px solid #000; padding: 24px; }
        .task-card h3 { margin: -24px -24px 20px -24px; background: #f0f0f0; padding: 12px 24px; border-bottom: 1px solid #000; }
        .costs th { border-bottom: 2px solid #000; color: #000; }
        .costs td { border-bottom: 1px solid #ccc; }
        .grand-total { text-align: right; font-size: 24px; font-weight: bold; margin-top: 60px; border: 3px double #000; padding: 20px; }
      `;
    case "modern":
    default:
      return t + `
        body { font-family: 'Inter', system-ui, sans-serif; padding: 40px; color: #27272a; max-width: 850px; margin: 0 auto; background: #ffffff; }
        h1 { font-size: 32px; font-weight: 800; border-bottom: 2px solid #f4f4f5; padding-bottom: 24px; margin-bottom: 40px; letter-spacing: -0.02em; }
        .task-card { background: #ffffff; padding: 32px; border-radius: 16px; margin-top: 24px; border: 1px solid #f1f5f9; page-break-inside: avoid; }
        .task-card h3 { font-size: 20px; font-weight: 700; margin: 0 0 12px 0; color: #0f172a; }
        .description { font-size: 14px; color: #475569; margin-bottom: 20px; line-height: 1.6; }
        .assets, .clickup { background: #f8fafc; padding: 16px; border-radius: 10px; border: 1px solid #f1f5f9; margin-bottom: 16px; }
        .assets strong { display: block; font-size: 11px; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em; margin-bottom: 8px; }
        .costs th { color: #64748b; border-bottom: 1px solid #f1f5f9; }
        .costs td { color: #334155; border-bottom: 1px solid #f8fafc; }
        .task-total { font-size: 16px; color: #0f172a; border-top: 1px dashed #e2e8f0; padding-top: 16px; }
        .grand-total { text-align: right; font-size: 36px; font-weight: 900; margin-top: 64px; border-top: 4px solid #0f172a; padding-top: 32px; color: #0f172a; }
        a { color: #2563eb; text-decoration: none; }
      `;
  }
}
function D(e, t) {
  var m, x, g;
  const n = t.currencySymbol || "$", a = ((m = t.exportOptions) == null ? void 0 : m.showCostBreakdown) !== !1, d = ((x = t.exportOptions) == null ? void 0 : x.showTaskLinks) !== !1;
  let i = 0;
  const s = (e.tasks || []).map((c) => {
    let b = 0;
    const k = c.costs || [], C = k.map((p) => {
      const v = (p.quantity || 0) * (p.unitCost || 0);
      return b += v, `
        <tr>
          <td>${p.label || "Item"}</td>
          <td>${n}${p.unitCost} × ${p.quantity}</td>
          <td style="text-align: right; font-weight: 600;">${n}${v.toFixed(2)}</td>
        </tr>
      `;
    }).join("");
    i += b;
    const O = (c.assets || []).length > 0 ? '<div class="assets"><strong>Assets</strong>' + c.assets.map((p) => `<a href="${p.url}">${p.name || p.url}</a>`).join("<br/>") + "</div>" : "", R = d && c.clickupLink ? `<div class="clickup"><a href="${c.clickupLink}">View ClickUp Task</a></div>` : "", P = a && k.length > 0 ? `<table class="costs">
           <thead>
             <tr>
               <th style="width: 50%;">Description</th>
               <th style="width: 30%;">Rate</th>
               <th style="text-align: right; width: 20%;">Total</th>
             </tr>
           </thead>
           <tbody>${C}</tbody>
         </table>` : "";
    return `
      <div class="task-card">
        <h3>${c.name || "Untitled Task"}</h3>
        <div class="description">${c.description || ""}</div>
        ${R}
        ${O}
        ${P}
        <div class="task-total">Task Total: ${n}${b.toFixed(2)}</div>
      </div>
    `;
  }).join("");
  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${e.title}</title>
        <style>
          ${z(((g = t.exportOptions) == null ? void 0 : g.themeStyle) || "modern")}
        </style>
      </head>
      <body>
        <h1>${e.title}</h1>
        ${s}
        <div class="grand-total">Total Amount: ${n}${i.toFixed(2)}</div>
      </body>
    </html>
  `;
}
f.handle("export-html", async (e, t, n) => {
  if (!o) return;
  const a = await y.showSaveDialog(o, {
    title: "Export HTML",
    defaultPath: `bill-${t.date.split("T")[0]}.html`,
    filters: [{ name: "HTML", extensions: ["html"] }]
  });
  if (a.canceled || !a.filePath) return;
  const d = D(t, n);
  r.writeFileSync(a.filePath, d);
});
f.handle("export-pdf", async (e, t, n) => {
  if (!o) return;
  const a = await y.showSaveDialog(o, {
    title: "Export PDF",
    defaultPath: `bill-${t.date.split("T")[0]}.pdf`,
    filters: [{ name: "PDF", extensions: ["pdf"] }]
  });
  if (a.canceled || !a.filePath) return;
  const d = D(t, n), i = new S({ show: !1, webPreferences: { nodeIntegration: !0 } });
  i.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(d)}`), i.webContents.on("did-finish-load", async () => {
    try {
      const s = await i.webContents.printToPDF({
        printBackground: !0,
        pageSize: "A4"
      });
      r.writeFileSync(a.filePath, s);
    } catch (s) {
      console.error(s);
    } finally {
      i.close();
    }
  });
});
h.on("activate", () => {
  S.getAllWindows().length === 0 && _();
});
h.whenReady().then(_);
export {
  M as MAIN_DIST,
  j as RENDERER_DIST,
  u as VITE_DEV_SERVER_URL
};
