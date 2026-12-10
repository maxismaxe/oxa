const { app, BrowserWindow, ipcMain } = require('electron'), path = require('path'), fs = require('fs');
const AY = () => path.join(app.getPath('userData'), 'ayar.json');
let srv;
const oku = () => { try { return JSON.parse(fs.readFileSync(AY(), 'utf8')); } catch { return { sunucu: false, adres: '', sifre: '' }; } };
function sunucu(a) {
  if (srv) { srv.closeAllConnections?.(); srv.close(); srv = null; }
  if (a.sunucu && a.sifre) srv = require('./server').baslat(3000, a.sifre, path.join(app.getPath('userData'), 'veri.json'));
}
app.whenReady().then(() => {
  sunucu(oku());
  ipcMain.handle('ayar-oku', oku);
  ipcMain.handle('surum', () => app.getVersion());
  ipcMain.handle('ayar-yaz', (e, a) => { fs.writeFileSync(AY(), JSON.stringify(a)); sunucu(a); });
  const w = new BrowserWindow({ width: 1280, height: 760, minWidth: 1000, minHeight: 600, backgroundColor: '#120a1c', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  w.loadFile('index.html');
  if (app.isPackaged) require('electron-updater').autoUpdater.checkForUpdatesAndNotify().catch(() => {});
});
app.on('window-all-closed', () => app.quit());
