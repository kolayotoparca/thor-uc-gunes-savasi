// Thor: Fractured Reality, masaüstü kabuğu. Oyun dosyaları paketin içinden okunur; internet gerekmez.
const { app, BrowserWindow, protocol, ipcMain, session, Menu } = require('electron'), fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, 'oyun'), TUR = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png' };
app.commandLine.appendSwitch('force_high_performance_gpu'); // dizüstünde güçlü ekran kartı
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
for (const x of ['disable-component-update', 'disable-background-networking', 'no-pings', 'disable-gpu-watchdog']) app.commandLine.appendSwitch(x); // oyun hiçbir yere bağlanmaz; uzun ilk derlemede çizim süreci kesilmez
protocol.registerSchemesAsPrivileged([{ scheme: 'oyun', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
let w = null;
function ac() {
  w = new BrowserWindow({ width: 1600, height: 900, minWidth: 800, minHeight: 450, show: false, backgroundColor: '#04070a', title: 'Thor: Fractured Reality', icon: path.join(__dirname, 'simge.png'), autoHideMenuBar: true, fullscreen: !process.argv.includes('--pencere'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  w.once('ready-to-show', () => w.show()); w.on('closed', () => { w = null; });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('oyun://')) e.preventDefault(); });
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || i.key === 'Enter' && i.alt)) { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
  w.webContents.on('render-process-gone', () => { if (w) w.reload(); });
  w.loadURL('oyun://oyna/index.html');
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('oyun', async r => {
      const p = path.normalize(path.join(KOK, decodeURIComponent(new URL(r.url).pathname))); if (!p.startsWith(KOK + path.sep)) return new Response('', { status: 403 });
      try { return new Response(await fs.promises.readFile(p), { headers: { 'content-type': TUR[p.split('.').pop()] || 'application/octet-stream' } }); } catch { return new Response('', { status: 404 }); }
    });
    session.defaultSession.setPermissionRequestHandler((c, izin, cb) => cb(['pointerLock', 'fullscreen'].includes(izin)));
    session.defaultSession.setSpellCheckerDictionaryDownloadURL('oyun://oyna/yok/'); session.defaultSession.setSpellCheckerLanguages([]); session.defaultSession.setSpellCheckerEnabled(false); // sözlük indirmesin
    ipcMain.on('cik', () => app.quit()); ac();
  });
  app.on('window-all-closed', () => app.quit());
}
