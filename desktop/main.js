const { app, BrowserWindow, dialog, shell, Menu } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');

// ---- Hard-coded LiteLLM settings (per request, for now) ----
const LITELLM_API = 'sk-fDIeFoq-YBNezyrmkYVm9A';
const LITELLM_URL = 'https://litellm.niit.com/';
const LITELLM_MODEL = 'azure-gpt-l1';

let backend = null;
let win = null;
let port = 0;

const backendDir = app.isPackaged
  ? path.join(process.resourcesPath, 'backend')
  : path.join(__dirname, 'build', 'backend');
const backendBin = path.join(backendDir, 'ppt-backend');

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
    s.on('error', reject);
  });
}

function copyIfMissing(src, dest) {
  if (!fs.existsSync(src) || fs.existsSync(dest)) return;
  fs.cpSync(src, dest, { recursive: true });
}

function seedData(dataDir) {
  const pub = path.join(dataDir, 'public');
  fs.mkdirSync(pub, { recursive: true });
  fs.mkdirSync(path.join(dataDir, 'media'), { recursive: true });
  const bundled = path.join(backendDir, '_internal', 'public');
  copyIfMissing(path.join(bundled, 'scorm_player'), path.join(pub, 'scorm_player'));
  for (const f of fs.existsSync(bundled) ? fs.readdirSync(bundled) : []) {
    if (f.endsWith('.html')) copyIfMissing(path.join(bundled, f), path.join(pub, f));
  }
}

function waitForHealth(p, timeoutMs = 60000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get({ host: '127.0.0.1', port: p, path: '/api/health', timeout: 1500 }, (res) => {
        res.resume();
        res.statusCode === 200 ? resolve() : retry();
      });
      req.on('error', retry);
      req.on('timeout', () => { req.destroy(); retry(); });
    };
    const retry = () => {
      if (backend && backend.exitCode !== null) return reject(new Error('Backend exited unexpectedly (code ' + backend.exitCode + ')'));
      if (Date.now() - start > timeoutMs) return reject(new Error('Backend did not start in time'));
      setTimeout(tick, 400);
    };
    tick();
  });
}

async function startBackend() {
  port = await freePort();
  const dataDir = app.getPath('userData');
  seedData(dataDir);
  const extraPath = ['/opt/homebrew/bin', '/usr/local/bin', '/Applications/LibreOffice.app/Contents/MacOS', '/usr/bin', '/bin'];
  backend = spawn(backendBin, [], {
    cwd: dataDir,
    env: {
      ...process.env,
      PATH: [...extraPath, process.env.PATH || ''].join(':'),
      PORT: String(port),
      APP_DATA_DIR: dataDir,
      LITELLM_API, LITELLM_URL, LITELLM_MODEL,
      PYTHONUNBUFFERED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const logFile = fs.createWriteStream(path.join(dataDir, 'backend.log'), { flags: 'a' });
  backend.stdout.pipe(logFile); backend.stderr.pipe(logFile);
  await waitForHealth(port);
}

function stopBackend() {
  if (backend && backend.exitCode === null) { try { backend.kill('SIGTERM'); } catch (_) { } }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1000, minHeight: 640,
    title: 'SlideCraft', backgroundColor: '#f8fafc',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  win.loadURL(`http://127.0.0.1:${port}/`);
  // Open external links in the default browser, keep local ones in-app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(`http://127.0.0.1:${port}`)) return { action: 'allow' };
    shell.openExternal(url); return { action: 'deny' };
  });
  win.on('closed', () => { win = null; });
}

if (!app.requestSingleInstanceLock()) { app.quit(); } else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' },
    ]));
    try {
      await startBackend();
      createWindow();
    } catch (e) {
      dialog.showErrorBox('SlideCraft failed to start', String(e && e.message || e) + '\n\nLog: ' + path.join(app.getPath('userData'), 'backend.log'));
      app.quit();
    }
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', stopBackend);
  process.on('exit', stopBackend);
}
