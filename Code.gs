/**
 * Die verliebten Zahlen – Online-Speicher (Google Apps Script) · Version mit drei Klassen
 * In eine Google-Tabelle einfügen: Erweiterungen → Apps Script → diesen Code einfügen.
 * Danach: Bereitstellen → Neue Bereitstellung → Web-App
 *         Ausführen als: Ich   ·   Zugriff: Jeder
 * Bei einem Update: Bereitstellen → Bereitstellungen verwalten → Stift → Version: Neue Version.
 *
 * Zugänge:
 *  - Gesamtzugang (sieht alle Klassen, vergibt die Klassen-PINs). Start-PIN unten, bitte in der App ändern.
 *  - Je eine PIN für 1a, 1b, 1c – werden in der App im Gesamtzugang vergeben (vorher kein Klassenzugang möglich).
 */
const START_PIN = '1234';
const CLASSES = ['1a', '1b', '1c'];

const SHEET = 'Spielrunden';
const HEAD = ['ID', 'Kind-ID', 'Kind', 'Spiel-ID', 'Spiel', 'Datum', 'Uhrzeit', 'Start (ms)', 'Ende (ms)',
  'Dauer (s)', 'Aufgaben gelöst', 'Aufgaben gesamt', 'Versuche', 'Fehlversuche', 'Auf Anhieb richtig',
  'Beendet', 'Sterne', 'Antworten (JSON)', 'Klasse'];
const COL_KLASSE = 18; // Index (0-basiert) der Spalte „Klasse“

function doGet(e) {
  const p = (e && e.parameter) || {};
  // Ausweichweg für ältere iPads (JSONP): Antwort als JavaScript-Aufruf
  if (p.cb && /^vz[a-z0-9]{6,40}$/i.test(p.cb)) {
    let res;
    try { res = handle(JSON.parse(p.p || '{}')); } catch (x) { res = { ok: false, error: 'bad' }; }
    const js = JSON.stringify(res).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return ContentService.createTextOutput(p.cb + '(' + js + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return out({ ok: true, info: 'Der Online-Speicher für „Die verliebten Zahlen“ läuft.' });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad' }); }
  return out(handle(b));
}

function handle(b) {
  try {
    switch (b && b.action) {
      case 'config':
        return { ok: true, settingsBy: settingsBy(), best: getBest(readRows()) };
      case 'log':
        saveSession(b.session);
        return { ok: true };
      case 'data': {
        const a = auth(b.pin);
        const k = classFor(a, b.klasse);
        const rows = readRows();
        const res = {
          ok: true, role: a.role, klasse: k, settings: getSettings(k), best: getBest(rows),
          sessions: rows.filter(r => rowClass(r) === k).map(toSession)
        };
        if (a.role === 'admin') res.pins = pinStatus();
        return res;
      }
      case 'save':
        saveConfig(auth(b.pin), b);
        return { ok: true };
      case 'wipe': {
        const a = auth(b.pin);
        wipe(classFor(a, b.klasse));
        return { ok: true };
      }
      default:
        return { ok: false, error: 'unknown' };
    }
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Zugänge (PINs) ---------- */
function props() { return PropertiesService.getScriptProperties(); }
function adminPin() { return props().getProperty('pin') || START_PIN; }
function classPin(k) { return props().getProperty('pin_' + k) || ''; }
function pinStatus() { const s = {}; CLASSES.forEach(k => s[k] = !!classPin(k)); return s; }

// Prüft die PIN und liefert die Rolle: Gesamtzugang oder eine Klasse
function auth(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails') || 0);
  if (fails >= 8) throw new Error('gesperrt');
  pin = String(pin || '');
  if (pin && pin === String(adminPin())) return { role: 'admin' };
  for (const k of CLASSES) {
    if (pin && pin === classPin(k)) return { role: 'class', klasse: k };
  }
  cache.put('fails', String(fails + 1), 600);
  throw new Error('pin');
}

// Klassen-Lehrpersonen sehen immer nur ihre eigene Klasse
function classFor(a, wanted) {
  if (a.role === 'class') return a.klasse;
  return CLASSES.indexOf(wanted) >= 0 ? wanted : CLASSES[0];
}

/* ---------- Einstellungen pro Klasse ---------- */
function allSettings() {
  const raw = JSON.parse(props().getProperty('settings') || '{}');
  // ältere Version: eine Einstellung für alle → für jede Klasse übernehmen
  if (raw.n !== undefined && !raw['1a']) { const o = {}; CLASSES.forEach(k => o[k] = raw); return o; }
  return raw;
}
function norm(s) {
  s = s || {};
  return { n: Number(s.n) === 5 ? 5 : 10, zero: !!s.zero, sound: s.sound !== false, voice: s.voice !== false };
}
function getSettings(k) { return norm(allSettings()[k]); }
function settingsBy() { const o = {}; CLASSES.forEach(k => o[k] = getSettings(k)); return o; }

function saveConfig(a, b) {
  const k = classFor(a, b.klasse);
  if (b.settings && typeof b.settings === 'object') {
    const all = allSettings();
    all[k] = norm(Object.assign(getSettings(k), b.settings));
    CLASSES.forEach(c => { if (!all[c]) all[c] = getSettings(c); });
    props().setProperty('settings', JSON.stringify(all));
  }
  if (b.newPin !== undefined) {
    const p = String(b.newPin);
    if (!/^\d{4}$/.test(p)) throw new Error('pinformat');
    // Ziel: Klassen-Lehrperson → nur eigene PIN; Gesamtzugang → eigene oder eine Klassen-PIN
    const target = a.role === 'class' ? a.klasse : (b.pinFor === 'admin' ? 'admin' : classFor(a, b.pinFor));
    const others = [];
    if (target !== 'admin') others.push(adminPin());
    CLASSES.forEach(c => { if (c !== target && classPin(c)) others.push(classPin(c)); });
    if (others.indexOf(p) >= 0) throw new Error('pinvergeben');
    props().setProperty(target === 'admin' ? 'pin' : 'pin_' + target, p);
  }
}

/* ---------- Spielrunden ---------- */
function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold');
  } else if (sh.getRange(1, COL_KLASSE + 1).getValue() !== 'Klasse') {
    sh.getRange(1, COL_KLASSE + 1).setValue('Klasse').setFontWeight('bold');
  }
  return sh;
}

// Schutz vor Formeln in Zellen
function txt(v, max) {
  let t = String(v === undefined || v === null ? '' : v).slice(0, max || 100);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}
function num(v) { const n = Number(v); return isFinite(n) ? n : 0; }

// Runden aus der Zeit vor den drei Klassen haben keine Klasse → gehören zur 1a
function rowClass(r) { return String(r[COL_KLASSE] || '').replace(/^'/, '') || '1a'; }

function saveSession(s) {
  if (!s || typeof s.id !== 'string' || !/^[a-z0-9]{6,40}$/i.test(s.id)) throw new Error('bad');
  const tz = Session.getScriptTimeZone();
  const start = new Date(num(s.start));
  const log = (Array.isArray(s.log) ? s.log : []).slice(0, 400).map(l => ({
    task: String(l.task).slice(0, 60), given: String(l.given).slice(0, 30), ok: !!l.ok, ms: num(l.ms), at: num(l.at)
  }));
  const klasse = CLASSES.indexOf(s.klasse) >= 0 ? s.klasse : '1a';
  const row = [
    s.id, txt(s.child, 40), txt(s.name, 24), txt(s.game, 30), txt(s.title, 40),
    Utilities.formatDate(start, tz, 'dd.MM.yyyy'), Utilities.formatDate(start, tz, 'HH:mm'),
    num(s.start), num(s.end), Math.round((num(s.end) - num(s.start)) / 1000),
    num(s.solved), num(s.total), num(s.attempts), num(s.errors),
    s.ft === false ? '' : num(s.first), s.done ? 'ja' : 'nein', s.stars ? num(s.stars) : '',
    JSON.stringify(log).slice(0, 45000), klasse
  ];
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet();
    const last = sh.getLastRow();
    let found = null;
    if (last > 1) {
      found = sh.getRange(2, 1, last - 1, 1).createTextFinder(s.id).matchEntireCell(true).findNext();
    }
    if (found) sh.getRange(found.getRow(), 1, 1, row.length).setValues([row]);
    else sh.getRange(last + 1, 1, 1, row.length).setValues([row]);
  } finally {
    lock.releaseLock();
  }
}

function readRows() {
  const sh = sheet();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, HEAD.length).getValues().filter(r => r[0]);
}

function toSession(r) {
  let log = [];
  try { log = JSON.parse(r[17] || '[]'); } catch (e) {}
  const clean = v => String(v).replace(/^'/, '');
  return {
    id: String(r[0]), child: clean(r[1]), name: clean(r[2]), game: clean(r[3]), title: clean(r[4]),
    start: num(r[7]), end: num(r[8]), solved: num(r[10]), total: num(r[11]), attempts: num(r[12]), errors: num(r[13]),
    ft: r[14] !== '', first: num(r[14]), done: r[15] === 'ja', stars: num(r[16]), log: log, klasse: rowClass(r)
  };
}

function getBest(rows) {
  const best = {};
  rows.forEach(r => {
    const st = num(r[16]);
    if (!st) return;
    const k = String(r[1]).replace(/^'/, '') + '|' + String(r[3]).replace(/^'/, '');
    best[k] = Math.max(best[k] || 0, st);
  });
  return best;
}

// Löscht nur die Runden einer Klasse
function wipe(k) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet();
    const last = sh.getLastRow();
    if (last < 2) return;
    const all = sh.getRange(2, 1, last - 1, HEAD.length).getValues();
    const keep = all.filter(r => r[0] && rowClass(r) !== k);
    sh.getRange(2, 1, last - 1, HEAD.length).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, HEAD.length).setValues(keep);
  } finally {
    lock.releaseLock();
  }
}
