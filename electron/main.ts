/* eslint-disable @typescript-eslint/no-explicit-any */
import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null
let isForceClose = false

// Disable GPU disk cache to avoid permission errors on Windows
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

function createWindow() {
  win = new BrowserWindow({
    width: 1024,
    height: 768,
    minWidth: 800,
    minHeight: 600,
    title: "Weekly Work Billing",
    icon: path.join(process.env.VITE_PUBLIC, 'logo.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Remove the default menu entirely
  win.setMenuBarVisibility(false);
  win.setMenu(null);

  // Register local shortcut for Ctrl+R to reload the window
  win.webContents.on('before-input-event', (event, input) => {
    if (input.control && input.key.toLowerCase() === 'r') {
      event.preventDefault();
      win?.reload();
    }
  });

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
    setTimeout(async () => {
      const html = await win?.webContents.executeJavaScript('document.body.innerHTML');
      console.log('[Renderer DOM]:', html ? html.substring(0, 300) : 'null');
    }, 2000);
  })

  // Intercept window close to allow React to prompt user
  win.on('close', (e) => {
    console.log('[Main] Window close event triggered. isForceClose:', isForceClose);
    if (!isForceClose) {
      e.preventDefault();
      console.log('[Main] Sending window-close-request to renderer');
      win?.webContents.send('window-close-request');
    }
  });

  // Handle links that use target="_blank"
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // Handle normal links (without target="_blank")
  win.webContents.on('will-navigate', (event, url) => {
    // Allow local dev server navigation
    if (VITE_DEV_SERVER_URL && url.startsWith(VITE_DEV_SERVER_URL)) return;
    
    // Open external links in default browser
    if (url.startsWith('http:') || url.startsWith('https:')) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
    win.webContents.on('console-message', (_event, _level, message) => {
      console.log(`[Renderer] ${message}`);
    });
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

ipcMain.on('force-close-window', () => {
  isForceClose = true;
  app.quit();
});

// IPC Handlers
ipcMain.handle('select-folder', async () => {
  if (!win) return null;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openDirectory']
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});

ipcMain.handle('select-logo', async () => {
  if (!win) return null;
  const result = await dialog.showOpenDialog(win, {
    title: 'Select Logo Image',
    properties: ['openFile'],
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'svg', 'webp', 'ico', 'bmp'] }
    ]
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});

ipcMain.handle('get-settings', async () => {
  const settingsPath = path.join(app.getPath('userData'), 'settings.json');
  if (fs.existsSync(settingsPath)) {
    return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  }
  return null;
});

ipcMain.handle('save-settings', async (_, settings) => {
  const settingsPath = path.join(app.getPath('userData'), 'settings.json');
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
});

ipcMain.handle('get-history', async (_, storagePath) => {
  if (!storagePath || !fs.existsSync(storagePath)) return [];
  const files = fs.readdirSync(storagePath).filter(f => f.endsWith('.json'));
  const billsMap = new Map();
  files.forEach(file => {
    try {
      const content = JSON.parse(fs.readFileSync(path.join(storagePath, file), 'utf8'));
      if (content && content.id) {
        billsMap.set(content.id, content);
      }
    } catch (e) {
      // ignore
    }
  });
  const history = Array.from(billsMap.values());
  // Sort by date descending
  return history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
});

ipcMain.handle('save-bill', async (_, storagePath, bill) => {
  if (!storagePath) return;
  if (!fs.existsSync(storagePath)) {
    fs.mkdirSync(storagePath, { recursive: true });
  }

  // Clean up any old ghost files (same ID, different name due to title/date changes)
  const files = fs.readdirSync(storagePath).filter(f => f.endsWith('.json'));
  for (const file of files) {
    const filePath = path.join(storagePath, file);
    try {
      const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (content.id === bill.id) {
        fs.unlinkSync(filePath);
      }
    } catch (e) {
      // ignore
    }
  }

  const dateStr = new Date(bill.date).toISOString().split('T')[0];
  const safeTitle = bill.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const fileName = `bill-${dateStr}-${safeTitle}.json`;
  const filePath = path.join(storagePath, fileName);
  fs.writeFileSync(filePath, JSON.stringify(bill, null, 2));
});

ipcMain.handle('delete-bill', async (_, storagePath, billId) => {
  if (!storagePath || !fs.existsSync(storagePath)) return false;
  const files = fs.readdirSync(storagePath).filter(f => f.endsWith('.json'));
  let deleted = false;
  for (const file of files) {
    const filePath = path.join(storagePath, file);
    try {
      const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (content.id === billId) {
        fs.unlinkSync(filePath);
        deleted = true;
      }
    } catch (e) {
      console.error(e);
    }
  }
  return deleted;
});

function getThemeStyles(themeStyle: 'minimalist' | 'modern' | 'corporate') {
  const commonStyles = `
    * { box-sizing: border-box; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .costs { width: 100%; border-collapse: collapse; margin: 16px 0; }
    .costs th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e4e4e7; padding: 8px 0; }
    .costs td { padding: 10px 0; border-bottom: 1px solid #f4f4f5; font-size: 13px; }
    .task-total { text-align: right; font-weight: bold; margin-top: 12px; }
  `;

  switch (themeStyle) {
    case 'minimalist':
      return commonStyles + `
        body { font-family: -apple-system, sans-serif; padding: 40px; color: #111; max-width: 800px; margin: 0 auto; }
        h1 { font-size: 24px; font-weight: 500; margin-bottom: 32px; border-bottom: 1px solid #eee; padding-bottom: 16px; }
        .task-card { margin-bottom: 40px; }
        .task-card h3 { font-size: 17px; margin-bottom: 8px; }
        .description { font-size: 14px; color: #444; margin-bottom: 12px; }
        .assets, .clickup { font-size: 12px; color: #666; margin-bottom: 8px; }
        .grand-total { text-align: right; font-size: 20px; font-weight: 600; margin-top: 48px; border-top: 1px solid #000; padding-top: 16px; }
      `;
    case 'corporate':
      return commonStyles + `
        body { font-family: "Times New Roman", serif; padding: 50px; color: #000; max-width: 800px; margin: 0 auto; }
        h1 { text-align: center; border: 2px solid #000; padding: 15px; margin-bottom: 40px; text-transform: uppercase; }
        .task-card { margin-bottom: 48px; border: 1px solid #000; padding: 24px; }
        .task-card h3 { margin: -24px -24px 20px -24px; background: #f0f0f0; padding: 12px 24px; border-bottom: 1px solid #000; }
        .costs th { border-bottom: 2px solid #000; color: #000; }
        .costs td { border-bottom: 1px solid #ccc; }
        .grand-total { text-align: right; font-size: 24px; font-weight: bold; margin-top: 60px; border: 3px double #000; padding: 20px; }
      `;
    case 'modern':
    default:
      return commonStyles + `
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

function getLogoDataUri(logoPath: string): string | null {
  if (!logoPath) return null;
  try {
    if (!fs.existsSync(logoPath)) return null;
    const ext = path.extname(logoPath).toLowerCase().replace('.', '');
    const mimeMap: Record<string, string> = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
      svg: 'image/svg+xml', webp: 'image/webp', ico: 'image/x-icon', bmp: 'image/bmp',
    };
    const mime = mimeMap[ext] || 'image/png';
    const data = fs.readFileSync(logoPath);
    return `data:${mime};base64,${data.toString('base64')}`;
  } catch {
    return null;
  }
}

function generateHtml(bill: any, settings: any) {
  const currency = settings.currencySymbol || '$';
  const showBreakdown = settings.exportOptions?.showCostBreakdown !== false;
  const showLinks = settings.exportOptions?.showTaskLinks !== false;
  let totalCost = 0;

  // Build logo header HTML
  const logoDataUri = getLogoDataUri(settings.logoPath || '');
  const logoHtml = logoDataUri
    ? `<div class="logo-header"><img src="${logoDataUri}" alt="Logo" /></div>`
    : '';

  const tasksHtml = (bill.tasks || []).map((task: any) => {
    let taskTotal = 0;
    const costs = task.costs || [];
    
    const costsHtml = costs.map((cost: any) => {
      const lineTotal = (cost.quantity || 0) * (cost.unitCost || 0);
      taskTotal += lineTotal;
      return `
        <tr>
          <td>${cost.label || 'Item'}</td>
          <td>${currency}${cost.unitCost} × ${cost.quantity}</td>
          <td style="text-align: right; font-weight: 600;">${currency}${lineTotal.toFixed(2)}</td>
        </tr>
      `;
    }).join('');

    totalCost += taskTotal;

    const assetsHtml = (task.assets || []).length > 0
      ? `<div class="assets"><strong>Assets</strong>` + task.assets.map((a: any) => `<a href="${a.url}">${a.name || a.url}</a>`).join('<br/>') + `</div>`
      : '';

    const clickupHtml = (showLinks && task.clickupLink)
      ? `<div class="clickup"><a href="${task.clickupLink}">View ClickUp Task</a></div>`
      : '';

    const costBreakdownHtml = (showBreakdown && costs.length > 0)
      ? `<table class="costs">
           <thead>
             <tr>
               <th style="width: 50%;">Description</th>
               <th style="width: 30%;">Rate</th>
               <th style="text-align: right; width: 20%;">Total</th>
             </tr>
           </thead>
           <tbody>${costsHtml}</tbody>
         </table>`
      : '';

    return `
      <div class="task-card">
        <h3>${task.name || 'Untitled Task'}</h3>
        <div class="description">${task.description || ''}</div>
        ${clickupHtml}
        ${assetsHtml}
        ${costBreakdownHtml}
        <div class="task-total">Task Total: ${currency}${taskTotal.toFixed(2)}</div>
      </div>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${bill.title}</title>
        <style>
          ${getThemeStyles(settings.exportOptions?.themeStyle || 'modern')}
          .logo-header { margin-bottom: 24px; }
          .logo-header img { max-height: 64px; max-width: 200px; object-fit: contain; }
        </style>
      </head>
      <body>
        ${logoHtml}
        <h1>${bill.title}</h1>
        ${tasksHtml}
        <div class="grand-total">Total Amount: ${currency}${totalCost.toFixed(2)}</div>
      </body>
    </html>
  `;
}


ipcMain.handle('export-html', async (_, bill, settings) => {
  if (!win) return;
  const result = await dialog.showSaveDialog(win, {
    title: 'Export HTML',
    defaultPath: `bill-${bill.date.split('T')[0]}.html`,
    filters: [{ name: 'HTML', extensions: ['html'] }]
  });
  if (result.canceled || !result.filePath) return;

  const html = generateHtml(bill, settings);
  fs.writeFileSync(result.filePath, html);
});

ipcMain.handle('export-pdf', async (_event, bill, settings) => {
  if (!win) return;
  const result = await dialog.showSaveDialog(win, {
    title: 'Export PDF',
    defaultPath: `bill-${bill.date.split('T')[0]}.pdf`,
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if (result.canceled || !result.filePath) return;

  const html = generateHtml(bill, settings);

  // Create a hidden window to render and print PDF
  const printWin = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: true } });
  printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

  printWin.webContents.on('did-finish-load', async () => {
    try {
      const pdf = await printWin.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
      });
      fs.writeFileSync(result.filePath, pdf);
    } catch (e) {
      console.error(e);
    } finally {
      printWin.close();
    }
  });
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(createWindow)
