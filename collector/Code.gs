/**
 * FaceRace event collector — runs free inside your own Google account.
 *
 * Setup (details in COLLECTOR_SETUP.md):
 *  1. Create a new Google Sheet. Extensions → Apps Script. Paste this whole file.
 *  2. Change SECRET below to a long random string (this is the key you paste on owner.html).
 *  3. Deploy → New deployment → type "Web app" → Execute as: Me → Who has access: Anyone → Deploy.
 *  4. Copy the Web app URL (ends in /exec).
 *
 * The site sends one small message per event (event name, a few settings like theme/mode, and a random
 * anonymous visitor id). No names, photos or personal data are ever sent.
 */
const SECRET = 'CHANGE-ME-to-a-long-random-string';
const SHEET_NAME = 'events';
const MAX_ROWS = 200000;                       // safety cap so a spammer can't fill your Drive
const TZ = 'America/New_York';                 // "days" roll over at midnight Eastern, like the daily puzzle

const ALLOWED = new Set(['app_open','app_installed','appearance_toggle','award_shown','challenge_accepted','challenge_landing',
  'challenge_share','contact_open','contact_send','daily_complete','daily_guess','daily_open','daily_prompt_click',
  'daily_prompt_shown','daily_reveal_watch','daily_share','demo_race','duration_changed','first_photo','first_race_finished',
  'first_race_started','help_open','install_click','mode_selected','number_generated','photo_added','picker_result',
  'picker_spin','prediction_made','prediction_result','preset_loaded','preset_saved','race_abandoned','race_finish',
  'race_lobby_open','race_start','racer_added','racer_edited','racer_stats_reset','racers_reordered','rematch','same_race',
  'share_clip','share_result','tab_view','theme_selected','tournament_complete','tournament_quit',
  'tournament_round_finished','tournament_start']);

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange('B:B').setNumberFormat('@');          // keep the date as plain text
    sh.appendRow(['ts', 'date_et', 'event', 'visitor', 'params']);
    sh.setFrozenRows(1);
  }
  return sh;
}
function clean_(p) {
  const o = {};
  if (p && typeof p === 'object') {
    Object.keys(p).slice(0, 12).forEach(function (k) {
      const v = p[k];
      if (typeof v === 'number' || typeof v === 'boolean') o[k] = v;
      else if (typeof v === 'string') o[k] = v.slice(0, 40);
    });
  }
  return o;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** The website posts events here. */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const events = Array.isArray(body.events) ? body.events.slice(0, 20) : [];
    const visitor = String(body.v || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
    const now = new Date();
    const date = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
    const rows = [];
    events.forEach(function (ev) {
      const name = String(ev && ev.n || '');
      if (ALLOWED.has(name)) rows.push([now, date, name, visitor, JSON.stringify(clean_(ev.p))]);
    });
    if (rows.length) {
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        const sh = sheet_();
        if (sh.getLastRow() < MAX_ROWS) sh.getRange(sh.getLastRow() + 1, 1, rows.length, 5).setValues(rows);
      } finally { lock.releaseLock(); }
    }
  } catch (err) { /* ignore bad requests */ }
  return ContentService.createTextOutput('ok');
}

/** owner.html reads the totals from here: ?key=SECRET&days=14 */
function doGet(e) {
  const q = (e && e.parameter) || {};
  if (q.key !== SECRET) return json_({ error: 'unauthorized' });
  const days = Math.min(90, Math.max(1, parseInt(q.days, 10) || 14));
  return json_(stats_(days));
}

function dateStr_(v) {
  return (v instanceof Date) ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v);
}
function stats_(days) {
  const now = Date.now();
  const list = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = Utilities.formatDate(new Date(now - i * 86400000), TZ, 'yyyy-MM-dd');
    if (list.indexOf(d) < 0) list.push(d);
  }
  const byDay = {};
  list.forEach(function (d) { byDay[d] = { date: d, visitors: {}, events: {} }; });
  const out = {
    generated: new Date(now).toISOString(), windowDays: days, days: [], events: {}, visitors: 0,
    daily: { opens: 0, guesses: 0, completes: 0, wins: 0, shares: 0, prompts: 0, promptClicks: 0, bySource: {} },
    themes: {}, modes: {}
  };
  const sh = sheet_(), last = sh.getLastRow();
  const allVisitors = {};
  if (last >= 2) {
    const vals = sh.getRange(2, 1, last - 1, 5).getValues();
    for (let r = 0; r < vals.length; r++) {
      const date = dateStr_(vals[r][1]), day = byDay[date];
      if (!day) continue;
      const ev = String(vals[r][2]), vis = String(vals[r][3]);
      let p = {}; try { p = JSON.parse(vals[r][4] || '{}'); } catch (x) {}
      day.events[ev] = (day.events[ev] || 0) + 1;
      out.events[ev] = (out.events[ev] || 0) + 1;
      if (vis) { day.visitors[vis] = 1; allVisitors[vis] = 1; }
      if (ev === 'daily_open') { out.daily.opens++; const s = p.source || 'unknown'; out.daily.bySource[s] = (out.daily.bySource[s] || 0) + 1; }
      else if (ev === 'daily_guess') out.daily.guesses++;
      else if (ev === 'daily_complete') { out.daily.completes++; if (p.won === true || p.won === 'true') out.daily.wins++; }
      else if (ev === 'daily_share') out.daily.shares++;
      else if (ev === 'daily_prompt_shown') out.daily.prompts++;
      else if (ev === 'daily_prompt_click') out.daily.promptClicks++;
      else if (ev === 'race_finish' && p.theme) out.themes[p.theme] = (out.themes[p.theme] || 0) + 1;
      else if (ev === 'race_start' && p.mode) out.modes[p.mode] = (out.modes[p.mode] || 0) + 1;
    }
  }
  out.visitors = Object.keys(allVisitors).length;
  out.days = list.map(function (d) { return { date: d, visitors: Object.keys(byDay[d].visitors).length, events: byDay[d].events }; });
  return out;
}
