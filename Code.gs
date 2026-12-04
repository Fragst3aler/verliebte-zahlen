/**
 * Die verliebten Zahlen – Online-Speicher (Google Apps Script)
 * In eine Google-Tabelle einfügen: Erweiterungen → Apps Script → diesen Code einfügen.
 * Danach: Bereitstellen → Neue Bereitstellung → Web-App
 *         Ausführen als: Ich   ·   Zugriff: Jeder
 *
 * Die Start-PIN für den Lehrerbereich ist unten eingetragen. Sie kann später in der App geändert werden.
 */
const START_PIN = '1234';

const SHEET = 'Spielrunden';
const HEAD = ['ID', 'Kind-ID', 'Kind', 'Spiel-ID', 'Spiel', 'Datum', 'Uhrzeit', 'Start (ms)', 'Ende (ms)',
  'Dauer (s)', 'Aufgaben gelöst', 'Aufgaben gesamt', 'Versuche', 'Fehlversuche', 'Auf Anhieb richtig',
  'Beendet', 'Sterne', 'Antworten (JSON)'];
const DEFAULT_CHILDREN = [['Löwe','🦁'],['Tiger','🐯'],['Bär','🐻'],['Panda','🐼'],['Koala','🐨'],['Fuchs','🦊'],
  ['Hase','🐰'],['Katze','🐱'],['Hund','🐶'],['Maus','🐭'],['Frosch','🐸'],['Affe','🐵'],['Einhorn','🦄'],
  ['Pinguin','🐧'],['Eule','🦉'],['Elefant','🐘'],['Giraffe','🦒'],['Zebra','🦓'],['Schildkröte','🐢'],
  ['Igel','🦔'],['Delfin','🐬'],['Schmetterling','🦋'],['Biene','🐝'],['Marienkäfer','🐞']];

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
        return { ok: true, children: getChildren(), settings: getSettings(), best: getBest(readRows()) };
      case 'log':
        saveSession(b.session);
        return { ok: true };
      case 'data': {
        checkPin(b.pin);
        const rows = readRows();
        return { ok: true, children: getChildren(), settings: getSettings(), best: getBest(rows), sessions: rows.map(toSession) };
      }
      case 'save':
        checkPin(b.pin);
        saveConfig(b);
        return { ok: true };
      case 'wipe':
        checkPin(b.pin);
        wipe();
        return { ok: true };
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

/* ---------- Einstellungen, PIN, Kinderliste ---------- */
function props() { return PropertiesService.getScriptProperties(); }

function getSettings() {
  const s = JSON.parse(props().getProperty('settings') || '{}');
  return { n: s.n === 5 ? 5 : 10, zero: !!s.zero, sound: s.sound !== false, voice: s.voice !== false };
}

function getPin() { return props().getProperty('pin') || START_PIN; }

function checkPin(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails') || 0);
  if (fails >= 8) throw new Error('gesperrt');
  if (String(pin) !== String(getPin())) {
    cache.put('fails', String(fails + 1), 600);
    throw new Error('pin');
  }
}

function getChildren() {
  const c = props().getProperty('children');
  return c ? JSON.parse(c) : DEFAULT_CHILDREN.map((a, i) => ({ id: 'k' + (i + 1), name: a[0], av: a[1] }));
}

function saveConfig(b) {
  if (b.settings && typeof b.settings === 'object') {
    const s = Object.assign(getSettings(), b.settings);
    props().setProperty('settings', JSON.stringify({ n: Number(s.n) === 5 ? 5 : 10, zero: !!s.zero, sound: !!s.sound, voice: !!s.voice }));
  }
  if (Array.isArray(b.children)) {
    const list = b.children.slice(0, 60)
      .filter(c => c && c.id && c.name)
      .map(c => ({ id: String(c.id).slice(0, 40), name: String(c.name).slice(0, 24), av: String(c.av || '🙂').slice(0, 8) }));
    if (!list.length) throw new Error('leer');
    props().setProperty('children', JSON.stringify(list));
  }
  if (b.newPin !== undefined) {
    if (!/^\d{4}$/.test(String(b.newPin))) throw new Error('pinformat');
    props().setProperty('pin', String(b.newPin));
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

function saveSession(s) {
  if (!s || typeof s.id !== 'string' || !/^[a-z0-9]{6,40}$/i.test(s.id)) throw new Error('bad');
  const tz = Session.getScriptTimeZone();
  const start = new Date(num(s.start));
  const log = (Array.isArray(s.log) ? s.log : []).slice(0, 400).map(l => ({
    task: String(l.task).slice(0, 60), given: String(l.given).slice(0, 30), ok: !!l.ok, ms: num(l.ms), at: num(l.at)
  }));
  const row = [
    s.id, txt(s.child, 40), txt(s.name, 24), txt(s.game, 30), txt(s.title, 40),
    Utilities.formatDate(start, tz, 'dd.MM.yyyy'), Utilities.formatDate(start, tz, 'HH:mm'),
    num(s.start), num(s.end), Math.round((num(s.end) - num(s.start)) / 1000),
    num(s.solved), num(s.total), num(s.attempts), num(s.errors),
    s.ft === false ? '' : num(s.first), s.done ? 'ja' : 'nein', s.stars ? num(s.stars) : '',
    JSON.stringify(log).slice(0, 45000)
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
    ft: r[14] !== '', first: num(r[14]), done: r[15] === 'ja', stars: num(r[16]), log: log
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

function wipe() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet();
    const last = sh.getLastRow();
    if (last > 1) sh.deleteRows(2, last - 1);
  } finally {
    lock.releaseLock();
  }
}
