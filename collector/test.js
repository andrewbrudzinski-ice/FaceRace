// Local test for Code.gs using simple mocks of the Google services.  Run: node collector/test.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const rows = [['ts','date_et','event','visitor','params']];
const sheet = { getLastRow: () => rows.length, getRange: (r, c, n, m) => ({ setValues: v => { v.forEach(x => rows.push(x)); }, getValues: () => rows.slice(r - 1, r - 1 + n), setNumberFormat() {} }), appendRow() {}, setFrozenRows() {} };
const ctx = {
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet, insertSheet: () => sheet }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: { formatDate: (d, tz, f) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d) },
  Date, JSON, Set, Math, Object, Array, String, parseInt, Intl
};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/Code.gs', 'utf8'), ctx);
const post = (body) => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
post({ v: 'abc123', events: [{ n: 'app_open', p: {} }, { n: 'daily_open', p: { source: 'card' } }, { n: 'evil_event', p: {} }] });
post({ v: 'abc123', events: [{ n: 'daily_complete', p: { won: true, guesses: 3 } }, { n: 'race_finish', p: { theme: 'space', big: 'x'.repeat(100) } }] });
post({ v: 'zzz999', events: [{ n: 'daily_open', p: { source: 'post_race_prompt' } }, { n: 'daily_complete', p: { won: false } }] });
post('not json at all');
assert.strictEqual(rows.length - 1, 6, 'only allowed events stored');
assert.ok(rows.every((r, i) => i === 0 || r[4].length < 100), 'params trimmed');
const bad = JSON.parse(ctx.doGet({ parameter: { key: 'nope' } }).s); assert.strictEqual(bad.error, 'unauthorized');
const s = JSON.parse(ctx.doGet({ parameter: { key: vm.runInContext('SECRET', ctx), days: '7' } }).s);
assert.strictEqual(s.days.length, 7); assert.strictEqual(s.visitors, 2);
assert.strictEqual(s.daily.opens, 2); assert.strictEqual(s.daily.completes, 2); assert.strictEqual(s.daily.wins, 1);
assert.deepStrictEqual(s.daily.bySource, { card: 1, post_race_prompt: 1 }); assert.strictEqual(s.themes.space, 1);
console.log('collector tests passed:', JSON.stringify({ visitors: s.visitors, daily: s.daily, today: s.days[s.days.length - 1] }));
