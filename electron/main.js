// Foundations Card Club - Electron main process.
// Folder layout when packaged:
//   <game>/Foundations Card Club.exe
//   <game>/resources/app/      <- this file, index.html, portraits/
//   <game>/art/src/            <- downloaded card art (JPEG, from Scryfall)
//   <game>/art/flavor.json     <- downloaded flavor text (from Scryfall)
//   <game>/art/baked/<style>/  <- pre-rendered pixel art (PNG), made by the game
// Saves and window settings live in %APPDATA%\Foundations Card Club\.
'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, Menu, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { fetchFlavor } = require('./flavor.js');

app.setName('Foundations Card Club');
const APP_DIR = __dirname;
const GAME_DIR = path.dirname(process.execPath);
const ART_DIR = path.join(GAME_DIR, 'art');
const USER_DIR = app.getPath('userData');
const SAVE_FILE = path.join(USER_DIR, 'save.json');
const SETTINGS_FILE = path.join(USER_DIR, 'settings.json');
const UA = 'FoundationsCardClub/1.0 (personal fan project)';

// One custom scheme serves both the game and the art folder from the same origin,
// so the game can read pixels of card art it loads (needed to pixelize it).
protocol.registerSchemesAsPrivileged([{ scheme: 'fcc', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);

function readJSON(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; } }
function writeAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}
// keeps a path inside its root folder (no "..")
function inside(root, rel) {
  const p = path.resolve(root, rel);
  if (p !== root && !p.startsWith(root + path.sep)) throw new Error('path outside folder: ' + rel);
  return p;
}

let settings = readJSON(SETTINGS_FILE, { fullscreen: false });
function saveSettings() { try { writeAtomic(SETTINGS_FILE, JSON.stringify(settings)); } catch (e) { } }

// ---- saves ----
ipcMain.on('save:load', (e) => { try { e.returnValue = fs.readFileSync(SAVE_FILE, 'utf8'); } catch (err) { e.returnValue = null; } });
ipcMain.on('save:write', (e, text) => {
  try {
    if (fs.existsSync(SAVE_FILE)) fs.copyFileSync(SAVE_FILE, SAVE_FILE + '.bak');
    writeAtomic(SAVE_FILE, text); e.returnValue = true;
  } catch (err) { e.returnValue = false; }
});

// ---- art ----
ipcMain.on('art:list', (e, rel) => { try { e.returnValue = fs.readdirSync(inside(ART_DIR, rel)); } catch (err) { e.returnValue = []; } });
ipcMain.handle('art:write', (e, rel, bytes) => { writeAtomic(inside(ART_DIR, rel), Buffer.from(bytes)); return true; });

// Scryfall lookup + download, saved to art/src/<key>.jpg. Spaced out to respect Scryfall's rate limits.
let lastHit = 0;
async function politeFetch(url, accept, body) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const at = Math.max(Date.now(), lastHit + 120); lastHit = at; // reserve a slot, so parallel downloads stay spaced out
    if (at > Date.now()) await new Promise(r => setTimeout(r, at - Date.now()));
    const headers = { 'User-Agent': UA, 'Accept': accept };
    const r = await net.fetch(url, body ? { method: 'POST', headers: Object.assign(headers, { 'Content-Type': 'application/json' }), body: JSON.stringify(body) } : { headers });
    if (r.ok) return r;
    if (r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status}: ${url}`);
    await new Promise(res => setTimeout(res, r.status === 429 ? 3000 : 1000 * (attempt + 1)));
  }
  throw new Error('download failed: ' + url);
}
// lookups to try, most precise first (same order as tools/import_art.py)
function lookupUrls(name, set, num) {
  const q = encodeURIComponent(name), urls = [];
  if (set && num != null) urls.push(`https://api.scryfall.com/cards/${set}/${num}`);
  urls.push(set ? `https://api.scryfall.com/cards/named?exact=${q}&set=${set}` : `https://api.scryfall.com/cards/fdn/${num}`);
  urls.push(`https://api.scryfall.com/cards/named?exact=${q}`); // any printing, as a last resort
  return urls;
}
function sameCard(info, name) {
  const names = [info.name || ''].concat((info.card_faces || []).map(f => f.name || '')).map(n => n.toLowerCase());
  return names.includes(name.toLowerCase());
}
ipcMain.handle('art:fetch', async (e, { name, set, num, key }) => {
  let info = null, last = null;
  for (const url of lookupUrls(name, set, num)) {
    try { const j = await (await politeFetch(url, 'application/json')).json(); if (sameCard(j, name)) { info = j; break; } last = new Error(`${url} returned ${j.name}`); }
    catch (err) { last = err; if (!/HTTP 404/.test(String(err))) throw err; }
  }
  if (!info) throw last || new Error('no match for ' + name);
  const uris = info.image_uris || (info.card_faces && info.card_faces[0].image_uris);
  if (!uris || !uris.art_crop) throw new Error('no art for ' + name);
  const buf = Buffer.from(await (await politeFetch(uris.art_crop, 'image/*')).arrayBuffer());
  if (!(buf[0] === 0xff && buf[1] === 0xd8) && !(buf[0] === 0x89 && buf[1] === 0x50)) throw new Error('download was not an image');
  writeAtomic(inside(ART_DIR, `src/${key}.jpg`), buf);
  return true;
});

// ---- flavor text ----
const FLAVOR_FILE = path.join(ART_DIR, 'flavor.json');
ipcMain.on('flavor:load', (e) => { try { e.returnValue = fs.readFileSync(FLAVOR_FILE, 'utf8'); } catch (err) { e.returnValue = null; } });
ipcMain.handle('flavor:fetch', async (e, cards) => {
  const all = readJSON(FLAVOR_FILE, {});
  const post = async (url, body) => (await politeFetch(url, 'application/json', body)).json();
  return fetchFlavor(cards, post, (got) => { Object.assign(all, got); writeAtomic(FLAVOR_FILE, JSON.stringify(all)); });
});

// ---- window ----
function createWindow() {
  // Open as big as the screen allows: the largest whole multiple of the duel's 480x300 in real (device) pixels that fits
  // in ~92% of the work area. Window sizes are in DIPs, so divide by the display's scale factor (125%, 150%...).
  const d = screen.getPrimaryDisplay(), sf = d.scaleFactor || 1, wa = d.workAreaSize;
  const k = Math.max(1, Math.floor(Math.min(wa.width * sf * 0.92 / 480, wa.height * sf * 0.92 / 300)));
  const win = new BrowserWindow({
    width: Math.round(480 * k / sf), height: Math.round(300 * k / sf), useContentSize: true, minWidth: 480, minHeight: 300,
    backgroundColor: '#1c1c28', title: 'Foundations Card Club', show: false,
    fullscreen: !!settings.fullscreen,
    webPreferences: { preload: path.join(APP_DIR, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.key === 'Enter' && input.alt)) {
      settings.fullscreen = !win.isFullScreen(); win.setFullScreen(settings.fullscreen); saveSettings(); event.preventDefault();
    } else if (input.key === 'F5') { win.webContents.reload(); event.preventDefault(); }
    else if (input.key === 'F12') { win.webContents.toggleDevTools(); event.preventDefault(); }
  });
  win.on('leave-full-screen', () => { if (settings.fullscreen) { settings.fullscreen = false; saveSettings(); } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadURL('fcc://game/app/index.html');
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('fcc', (req) => {
    const u = new URL(req.url);
    const parts = decodeURIComponent(u.pathname).replace(/^\/+/, '').split('/');
    const root = parts.shift() === 'art' ? ART_DIR : APP_DIR;
    try { return net.fetch(pathToFileURL(inside(root, parts.join('/'))).toString()); }
    catch (e) { return new Response('forbidden', { status: 403 }); }
  });
  createWindow();
});
app.on('window-all-closed', () => app.quit());
