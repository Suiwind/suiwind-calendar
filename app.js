/* 苏伊温德日历 V3.0 · 新中式极简手账主程序
 * 100% 兼容 V1.x / V2.x 本地存储键名 (zx_*) 与 Supabase calendar_state 结构
 */
(() => {
'use strict';

const D = window.SUIWIND_DATA;
if (!D) { console.error('SUIWIND_DATA 未加载'); return; }

const {
  APP_VERSION, LEARNING_TIME_ZONE,
  SOLAR_TERM_NAMES, SOLAR_TERM_MINUTES, LUNAR_FESTIVALS, SOLAR_FESTIVALS,
  HOLIDAY_RANGES, HOLIDAY_WORKDAYS
} = D;

const BACKUP_KEY = 'zx_v160BackupHistory';
const $ = s => document.querySelector(s);
const rawGet = (k, f) => { try { return JSON.parse(localStorage.getItem('zx_' + k)) ?? f; } catch { return f; } };
const rawSet = (k, v) => localStorage.setItem('zx_' + k, JSON.stringify(v));

let syncSuppressed = false;
let cloudDirty = false;
let syncTimer = null;
let syncMaxWaitTimer = null;

const S = {
  g: rawGet,
  s(k, v, opts) {
    rawSet(k, v);
    if (syncSuppressed) return;
    if (!['sentReminders', 'cloudConfig', 'syncMeta'].includes(k)) {
      const m = syncMeta();
      rawSet('syncMeta', { ...m, localUpdatedAt: new Date().toISOString(), dirty: true });
      markCloudDirty();
      renderSyncMeta();
      scheduleCloudSync(opts);
    }
  }
};

/* ===== 基础工具 ===== */
const now = new Date();
const pad = n => String(n).padStart(2, '0');
const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [a, b, c] = String(s).split('-').map(Number); return new Date(a, b - 1, c, 12); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
const ico = (id, cls = '') => `<svg class="ico${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const uuid = () => crypto.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
const same = (a, b) => fmt(a) === fmt(b);
const wd = d => ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const dateOk = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const isoNow = () => new Date().toISOString();

function dayDiff(a, b) {
  return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
}
function addDaysKey(k, n) { const d = parse(k); d.setDate(d.getDate() + n); return fmt(d); }
function startOfWeek(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
function endOfWeek(d) { const x = startOfWeek(d); x.setDate(x.getDate() + 6); return x; }
function eachDate(a, b) { const out = [], d = new Date(a); for (; d <= b; d.setDate(d.getDate() + 1)) out.push(new Date(d)); return out; }
function weekKey(d) {
  const x = new Date(d), day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day + 3);
  const f = new Date(x.getFullYear(), 0, 4, 12);
  const w = 1 + Math.round(((x - f) / 86400000 - 3 + (f.getDay() + 6) % 7) / 7);
  return `${x.getFullYear()}-W${pad(w)}`;
}

const TZ_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: LEARNING_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});
function bjParts(v = new Date()) {
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  const p = {};
  TZ_FMT.formatToParts(d).forEach(x => { if (x.type !== 'literal') p[x.type] = x.value; });
  return p;
}
function bjDateKey(v = new Date()) { const p = bjParts(v); return p ? `${p.year}-${p.month}-${p.day}` : fmt(new Date()); }
function bjDateTime(v) { const p = bjParts(v); return p ? `${p.month}-${p.day} ${p.hour}:${p.minute}` : '—'; }
function todayDate() { const p = bjParts(); return p ? new Date(Number(p.year), Number(p.month) - 1, Number(p.day), 12) : new Date(); }
function todayKey() { return bjDateKey(); }

function durSec(s) { if (!s) return 0; const a = String(s).split(':').map(Number); return a.length === 2 ? a[0] * 60 + a[1] : 0; }
function secHuman(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h}小时${m ? m + '分' : ''}` : `${m}分钟`;
}
function clockStr(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

let toastTimer = null;
function toast(msg, success = false) {
  let t = $('#v3Toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'v3Toast';
    t.className = 'toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.className = 'toast' + (success ? ' success' : '');
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

function copyText(text) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('已复制到剪贴板', true)).catch(() => alert('复制失败，请手动复制。'));
  } else {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast('已复制到剪贴板', true);
  }
}

function downloadText(name, text, mime = 'text/markdown;charset=utf-8') {
  const blob = new Blob([text], { type: mime }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

/* ===== 节假日 / 节气 / 农历 ===== */
const H = {};
HOLIDAY_RANGES.forEach(([a, b, type, name]) => {
  const d = parse(a), e = parse(b);
  for (; d <= e; d.setDate(d.getDate() + 1)) H[fmt(d)] = { type, name };
});
HOLIDAY_WORKDAYS.forEach(x => { H[x] = { type: 'work', name: '调休上班' }; });

function solarTermDate(year, idx) {
  const raw = new Date(Date.UTC(1900, 0, 6, 2, 5) + 31556925974.7 * (year - 1900) + SOLAR_TERM_MINUTES[idx] * 60000);
  return new Date(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate(), 12);
}
function solarTermForDate(d) {
  const k = fmt(d), y = d.getFullYear();
  for (let i = 0; i < 24; i++) if (fmt(solarTermDate(y, i)) === k) return SOLAR_TERM_NAMES[i];
  return '';
}
function nextSolarTerm(from) {
  const base = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
  let best = null;
  for (let y = base.getFullYear(); y <= base.getFullYear() + 1; y++) {
    for (let i = 0; i < 24; i++) {
      const date = solarTermDate(y, i);
      if (date < base) continue;
      if (!best || date < best.date) best = { name: SOLAR_TERM_NAMES[i], date };
    }
  }
  return best;
}
function lunarDayText(n) {
  n = Number(n);
  const nums = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  if (n <= 0 || n > 30) return '';
  if (n <= 10) return n === 10 ? '初十' : `初${nums[n]}`;
  if (n < 20) return `十${nums[n - 10]}`;
  if (n === 20) return '二十';
  if (n < 30) return `廿${nums[n - 20]}`;
  return '三十';
}
const LUNAR_MONTH_NAMES = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const LUNAR_MONTH_MAP = {
  正: 1, 一: 1, '1': 1, 二: 2, '2': 2, 三: 3, '3': 3, 四: 4, '4': 4,
  五: 5, '5': 5, 六: 6, '6': 6, 七: 7, '7': 7, 八: 8, '8': 8,
  九: 9, '9': 9, 十: 10, '10': 10, 冬: 11, 十一: 11, '11': 11, 腊: 12, 十二: 12, '12': 12
};
function parseLunarMonthRaw(raw) {
  const s = String(raw || '').trim();
  const isLeap = s.startsWith('闰');
  const clean = s.replace(/^闰/, '').replace(/月+$/, '');
  return { month: LUNAR_MONTH_MAP[clean] || 1, isLeap };
}
function lunarLabel(month, day, isLeap = false, year = 0) {
  const m = LUNAR_MONTH_NAMES[Math.max(0, Math.min(11, Number(month) - 1))] || '';
  const d = lunarDayText(day);
  return `${year ? `${year}年` : ''}${isLeap ? '闰' : ''}${m}${d}`;
}
let zhCalFmt = null;
const _lunarCache = new Map();
function lunar(d) {
  const key = fmt(d);
  const hit = _lunarCache.get(key);
  if (hit) return hit;
  try {
    if (!zhCalFmt) zhCalFmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { year: 'numeric', month: 'long', day: 'numeric' });
    const parts = zhCalFmt.formatToParts(d);
    const rawYear = Number(parts.find(x => x.type === 'relatedYear' || x.type === 'year')?.value || 0);
    const monthRaw = (parts.find(x => x.type === 'month')?.value || '').replace(/月月$/, '月');
    const dayNum = Number(parts.find(x => x.type === 'day')?.value || 0);
    const { month: monthNum, isLeap } = parseLunarMonthRaw(monthRaw);
    const di = lunarDayText(dayNum), mTxt = monthRaw.endsWith('月') ? monthRaw : `${monthRaw}月`;
    const term = solarTermForDate(d), fest = [];
    const lf = LUNAR_FESTIVALS[`${monthRaw}-${dayNum}`]; if (lf) fest.push(lf);
    const sf = SOLAR_FESTIVALS[`${pad(d.getMonth() + 1)}-${pad(d.getDate())}`]; if (sf && !fest.includes(sf)) fest.push(sf);
    const res = {
      text: dayNum === 1 ? mTxt : di,
      fullText: `${mTxt}${di}`,
      fest,
      term,
      year: rawYear || d.getFullYear(),
      month: monthNum,
      day: dayNum,
      isLeap,
      monthText: mTxt,
      dayText: di
    };
    if (_lunarCache.size > 5000) _lunarCache.clear();
    _lunarCache.set(key, res);
    return res;
  } catch {
    return { text: '', fullText: '—', fest: [], term: solarTermForDate(d), year: d.getFullYear(), month: 1, day: 1, isLeap: false, monthText: '', dayText: '' };
  }
}

/* ===== 状态加载与向后兼容规范化 ===== */
function normCountdown(c) {
  const date = String(c?.date || '');
  let endDate = String(c?.endDate || '');
  if (!dateOk(date)) return null;
  if (!dateOk(endDate) || endDate < date) endDate = '';
  return { id: String(c.id || uuid()), title: String(c.title || '').trim(), date, endDate, kind: String(c.kind || '考试'), note: String(c.note || ''), createdAt: String(c.createdAt || '') };
}

function normalizeLS(raw) {
  const x = (raw && typeof raw === 'object') ? { ...raw } : {};
  const en = x.english || {};
  x.version = Math.max(12, Number(x.version) || 0);
  x.busyDates = (x.busyDates && typeof x.busyDates === 'object') ? x.busyDates : {};
  x.countdowns = (Array.isArray(x.countdowns) ? x.countdowns : (D.DEFAULT_LEARNING_COUNTDOWNS || [])).map(normCountdown).filter(Boolean);
  x.english = {
    round1: (en.round1 && typeof en.round1 === 'object') ? en.round1 : {},
    round2: (en.round2 && typeof en.round2 === 'object') ? en.round2 : {},
    skills: (en.skills && typeof en.skills === 'object') ? en.skills : {},
    reviews: (en.reviews && typeof en.reviews === 'object') ? en.reviews : {}
  };
  x.finance = { completions: (x.finance?.completions && typeof x.finance.completions === 'object') ? x.finance.completions : {} };
  x.math = { completions: (x.math?.completions && typeof x.math.completions === 'object') ? x.math.completions : {} };
  x.studyTimer = {
    active: (x.studyTimer?.active && typeof x.studyTimer.active === 'object') ? x.studyTimer.active : null,
    sessions: Array.isArray(x.studyTimer?.sessions) ? x.studyTimer.sessions : [],
    deletedSessionIds: Array.isArray(x.studyTimer?.deletedSessionIds) ? x.studyTimer.deletedSessionIds : []
  };
  x.burndown = {
    targets: {
      english1: typeof x.burndown?.targets?.english1 === 'string' ? x.burndown.targets.english1 : '',
      english2: typeof x.burndown?.targets?.english2 === 'string' ? x.burndown.targets.english2 : '',
      skills: typeof x.burndown?.targets?.skills === 'string' ? x.burndown.targets.skills : '',
      finance: typeof x.burndown?.targets?.finance === 'string' ? x.burndown.targets.finance : '',
      math: typeof x.burndown?.targets?.math === 'string' ? x.burndown.targets.math : ''
    },
    selected: ['english1', 'english2', 'skills', 'finance', 'math'].includes(x.burndown?.selected) ? x.burndown.selected : 'english1'
  };
  x.migrations = (x.migrations && typeof x.migrations === 'object') ? x.migrations : {};
  if (!x.migrations.editableMilestonesV150 && (D.V150_MILESTONES || []).length) {
    for (const c of (D.V150_MILESTONES || [])) {
      if (!x.countdowns.some(item => item.id === c.id || (item.title === c.title && item.date === c.date))) {
        x.countdowns.push({ ...c, createdAt: isoNow() });
      }
    }
    x.migrations.editableMilestonesV150 = true;
  }
  return x;
}

function normAnniv(a) {
  if (!a || typeof a !== 'object') return null;
  const name = String(a.name || '').trim();
  if (!name) return null;
  const repeat = !!a.repeat;
  if (a.calendar === 'lunar') {
    const lunarMonth = Math.max(1, Math.min(12, Number(a.lunarMonth) || 1));
    const lunarDay = Math.max(1, Math.min(30, Number(a.lunarDay) || 1));
    const lunarYear = Number(a.lunarYear) > 0 ? Number(a.lunarYear) : 0;
    const lunarLeap = !!a.lunarLeap;
    const date = dateOk(a.date) ? a.date : todayKey();
    return { id: String(a.id || uuid()), name, calendar: 'lunar', date, repeat, lunarYear, lunarMonth, lunarDay, lunarLeap };
  }
  const date = dateOk(a.date) ? a.date : '';
  if (!date) return null;
  return { id: String(a.id || uuid()), name, date, repeat };
}

let T = rawGet('tasks', {});
let WG = rawGet('weekGoals', {});
let MG = rawGet('monthGoals', {});
let R = rawGet('reflections', {});
let A = rawGet('anniversaries', []).map(normAnniv).filter(Boolean);
let RT = rawGet('recurringTasks', []).map(r => ({
  ...r,
  endDate: r.endDate || '',
  doneDates: r.doneDates || [],
  skipDates: r.skipDates || [],
  delayDates: r.delayDates || [],
  ...(typeof r.allowDelay === 'boolean' ? { allowDelay: r.allowDelay } : {})
}));
let DG = rawGet('deadlineGoals', []);
let SO = rawGet('scheduleOverrides', {});
let SC = rawGet('scheduleConfig', { disabledCourseIds: [] });
if (!SC || typeof SC !== 'object') SC = { disabledCourseIds: [] };
if (!Array.isArray(SC.disabledCourseIds)) SC.disabledCourseIds = [];
let LS = normalizeLS(rawGet('learningState', {}));
rawSet('learningState', LS);

let view = new Date(now.getFullYear(), now.getMonth(), 1);
let sel = new Date(now.getFullYear(), now.getMonth(), now.getDate());
let activeSideTab = 'schedule';
let activeLearningTab = 'today';
let activeSubjectSub = 'english';
let activeReviewType = 'week';
let editingCountdownId = '';
let timerInterval = null;
let pendingRecurring = null;
let pendingEditTask = null;
let pendingDelayTask = null;

/* ===== 私密课表系统 ===== */
function scheduleProfile() {
  const def = D.DEFAULT_SCHEDULE_PROFILE || {};
  const p = SC?.profile;
  if (p && typeof p === 'object') {
    return {
      term: p.term?.start && p.term?.end ? p.term : def.term,
      activityPeriod: p.activityPeriod?.start && p.activityPeriod?.end ? p.activityPeriod : def.activityPeriod,
      breaks: Array.isArray(p.breaks) ? p.breaks : def.breaks,
      autoRules: p.autoRules && typeof p.autoRules === 'object' ? p.autoRules : def.autoRules,
      courses: Array.isArray(p.courses) ? p.courses : []
    };
  }
  return def;
}
const activeCourses = () => scheduleProfile().courses || [];
function schoolWeekNum(d) {
  const term = scheduleProfile().term, day = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const start = parse(term.start), end = parse(term.end);
  if (day < start || day > end) return null;
  const n = Math.floor((startOfWeek(day) - start) / 604800000) + 1;
  return n >= 1 && n <= Number(term.weeks || 25) ? n : null;
}
function dateBetween(d, a, b) { const k = fmt(d); return k >= a && k <= b; }
function isBreak(d) { return (scheduleProfile().breaks || []).some(([a, b]) => dateBetween(d, a, b)) || H[fmt(d)]?.type === 'holiday'; }
function isHolidayEve(d) { if (isBreak(d)) return false; const n = new Date(d); n.setDate(n.getDate() + 1); return isBreak(n); }
function inActivity(d) { const ap = scheduleProfile().activityPeriod; return ap?.start && ap?.end && dateBetween(d, ap.start, ap.end) && !isBreak(d); }
const timeMin = v => { const [h, m] = String(v || '0:0').split(':').map(Number); return h * 60 + m; };
const overlap = (a, b) => Math.max(timeMin(a.start), timeMin(b.start)) < Math.min(timeMin(a.end), timeMin(b.end));
const schedOv = d => { const r = SO[fmt(d)] || {}; return { added: Array.isArray(r.added) ? r.added : [], cancelled: Array.isArray(r.cancelled) ? r.cancelled : [] }; };

function scheduleFor(d) {
  const wk = schoolWeekNum(d), day = d.getDay(), ov = schedOv(d), dis = SC.disabledCourseIds || [];
  const base = wk ? activeCourses().filter(c => Number(c.day) === day && Array.isArray(c.weeks) && c.weeks.includes(wk) && !dis.includes(c.id) && !ov.cancelled.includes(c.id))
    .map(c => ({ ...c, type: 'course', source: 'base', baseId: c.id })) : [];
  const added = ov.added.map(c => ({ ...c, type: 'course', source: 'added', id: c.id || uuid() }));
  const events = [...base, ...added];
  const rules = scheduleProfile().autoRules || {};
  const hasEveClass = events.some(c => overlap(c, { start: '19:00', end: '20:30' }) || (timeMin(c.start) >= 1080 && timeMin(c.start) < 1260));
  if (rules.morningStudy?.enabled && events.some(e => e.start === (rules.morningStudy.triggerStart || '08:20'))) {
    events.push({ id: 'auto-ms', start: rules.morningStudy.start || '07:40', end: rules.morningStudy.end || '08:10', name: rules.morningStudy.name || '早自习', room: rules.morningStudy.room || '', type: 'study', source: 'auto' });
  }
  if (rules.eveningStudy?.enabled && inActivity(d) && (rules.eveningStudy.days || [1, 2, 3, 4]).includes(day) && !hasEveClass && !isHolidayEve(d)) {
    events.push({ id: 'auto-es', start: rules.eveningStudy.start || '19:00', end: rules.eveningStudy.end || '20:30', name: rules.eveningStudy.name || '晚自习', room: rules.eveningStudy.room || '', type: 'study', source: 'auto' });
  }
  if (rules.sundayCommentary?.enabled && inActivity(d) && day === (rules.sundayCommentary.day ?? 0)) {
    events.push({ id: 'auto-sc', start: rules.sundayCommentary.start || '19:30', end: rules.sundayCommentary.end || '19:45', name: rules.sundayCommentary.name || '晚点评', room: rules.sundayCommentary.room || '', type: 'commentary', source: 'auto' });
  }
  return events.sort((a, b) => timeMin(a.start) - timeMin(b.start));
}

function renderSchedule() {
  const box = $('#dailySchedule'), stat = $('#scheduleStat'), note = $('#scheduleRuleNote');
  if (!box) return;
  const events = scheduleFor(sel), wk = schoolWeekNum(sel), hasBase = activeCourses().length > 0;
  box.innerHTML = '';
  stat.textContent = events.length ? `${events.length} 项${wk ? ` · 第${wk}周` : ''}` : (wk ? `第${wk}周` : '');
  note.textContent = '';

  if (!events.length) {
    if (!hasBase) {
      box.innerHTML = `<div class="empty-box">公网源码不含个人课表。<br>点击下方导入「我的私密课表_站内导入用.json」即可恢复。<div class="mt-10"><button class="btn sm primary" id="quickImportSched" type="button">导入私密课表</button></div></div>`;
      $('#quickImportSched').onclick = () => $('#importScheduleFile').click();
      return;
    }
    box.innerHTML = `<div class="empty-box">${wk ? '今天没有课表安排，适合自由专注或休息。' : '当前日期不在本学期课表范围内。'}</div>`;
    return;
  }

  const isTodaySel = fmt(sel) === todayKey();
  const curParts = isTodaySel ? bjParts() : null;
  const curMin = curParts ? Number(curParts.hour) * 60 + Number(curParts.minute) : -1;

  events.forEach(e => {
    const row = document.createElement('div');
    let phaseCls = '';
    if (isTodaySel && curMin >= 0) {
      const sMin = timeMin(e.start), eMin = timeMin(e.end);
      if (curMin >= eMin) phaseCls = ' is-past';
      else if (curMin >= sMin && curMin < eMin) phaseCls = ' is-now';
    }
    row.className = `schedule-item ${e.type}${phaseCls}`;
    const meta = [e.teacher, e.room, e.note, e.source === 'added' ? '临时' : ''].filter(Boolean).join(' · ');
    row.innerHTML = `<div class="schedule-time">${esc(e.start)}–${esc(e.end)}</div><div class="sched-node" aria-hidden="true"></div><div class="schedule-body"><div class="schedule-name">${esc(e.name)}${phaseCls === ' is-now' ? '<span class="now-pill">进行中</span>' : ''}</div>${meta ? `<div class="schedule-meta">${esc(meta)}</div>` : ''}</div>${e.type === 'course' ? `<button class="x" type="button" title="取消/删除" aria-label="取消/删除">${ico('x', 'ico-sm')}</button>` : ''}`;
    const del = row.querySelector('.x');
    if (del) del.onclick = () => {
      const k = fmt(sel), ov = schedOv(sel);
      if (e.source === 'base') {
        if (!confirm(`仅取消 ${k} 的「${e.name}」？`)) return;
        SO[k] = { ...ov, cancelled: [...new Set([...ov.cancelled, e.baseId])] };
      } else {
        if (!confirm(`删除临时课程「${e.name}」？`)) return;
        SO[k] = { ...ov, added: ov.added.filter(x => x.id !== e.id) };
      }
      S.s('scheduleOverrides', SO);
      renderSchedule();
    };
    box.appendChild(row);
  });
}

/* ===== 学习核心辅助 ===== */
const entryDate = v => !v ? '' : (typeof v === 'string' ? v.slice(0, 10) : (v.date || String(v.at || '').slice(0, 10)));
const doneCount = map => Object.keys(map || {}).filter(k => !!map[k]).length;
const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
function nextNum(total, map) { for (let i = 1; i <= total; i++) if (!map?.[String(i)]) return i; return null; }
const enLabel = i => { const x = (D.ENGLISH_VOCAB_LESSONS || [])[Number(i) - 1]; return x ? `Unit ${x.unit} · Lesson ${x.lesson}` : '—'; };
const enDone = map => { let n = 0; const tot = D.ENGLISH_LESSON_TOTAL || 0; for (let i = 1; i <= tot; i++) if (map?.[String(i)]) n++; return n; };
const nextEn1 = () => nextNum(D.ENGLISH_LESSON_TOTAL || 0, LS.english.round1);
const nextEn2 = () => nextNum(D.ENGLISH_LESSON_TOTAL || 0, LS.english.round2);
const en1Complete = () => enDone(LS.english.round1) >= (D.ENGLISH_LESSON_TOTAL || 0);
const skillById = id => (D.ENGLISH_SKILLS || []).find(x => Number(x.id) === Number(id)) || null;
const nextSkillId = () => (D.ENGLISH_SKILL_PLAN_ORDER || []).find(id => !LS.english.skills[String(id)]) || null;
function curSkillBlock() {
  for (const b of (D.ENGLISH_SKILL_DAILY_BLOCKS || [])) {
    const left = b.ids.filter(id => !LS.english.skills[String(id)]);
    if (left.length) return { ...b, left };
  }
  return null;
}
const nextFinDay = () => (D.FINANCE_EXEC_ORDER || []).find(d => !LS.finance.completions[String(d)]) || null;
const nextMathDay = () => (D.MATH_PLAN || []).length ? nextNum((D.MATH_PLAN || []).length, LS.math.completions) : null;
const finItem = d => (D.FINANCE_PLAN || []).find(x => x.originalDay === Number(d));
const mathItem = d => (D.MATH_PLAN || []).find(x => x.day === Number(d));
const mathDur = x => (x?.lectures || []).reduce((s, l) => s + durSec(l.duration), 0);

function completionsOn(k) {
  const out = [];
  (D.FINANCE_EXEC_ORDER || []).forEach(d => { if (entryDate(LS.finance.completions[String(d)]) === k) out.push(`财经 · ${finItem(d)?.title || 'Day ' + d}`); });
  const mathTotal = (D.MATH_PLAN || []).length || 48;
  for (let d = 1; d <= mathTotal; d++) if (entryDate(LS.math.completions[String(d)]) === k) out.push(`高数 · Day ${d}`);
  if (window.SuiwindRPG) {
    window.SuiwindRPG.completionsSummaryOn(k).forEach(lbl => {
      if (!out.includes(lbl)) out.push(lbl);
    });
  }
  return out;
}

function markLearning(map, id, checked) {
  if (checked) map[String(id)] = { date: todayKey(), at: isoNow() };
  else delete map[String(id)];
  S.s('learningState', LS);
  if (window.SuiwindRPG) {
    if (map === LS.finance.completions) window.SuiwindRPG.syncUnitCheck('finance', id, checked);
    else if (map === LS.math.completions) window.SuiwindRPG.syncUnitCheck('math', id, checked);
  }
  renderLearningSummary();
  renderTodayFocus();
  renderCal();
  if ($('#learningModal')?.classList.contains('show')) renderLearningPanel();
}

function countdownsOn(k) { return (LS.countdowns || []).filter(x => k >= x.date && k <= (x.endDate || x.date)); }
function countdownText(date, endDate = '') {
  const n = dayDiff(parse(date), todayDate());
  if (endDate && dateOk(endDate) && todayKey() >= date && todayKey() <= endDate) return '进行中';
  return n > 0 ? `还有 ${n} 天` : n === 0 ? '就是今天' : `已过 ${Math.abs(n)} 天`;
}

/* ===== 专注计时器（极简版） ===== */
const sessionDate = s => String(s?.dateKey || '') || bjDateKey(s?.startAt || s?.endAt || '');
function activeFocusSec() {
  const a = LS.studyTimer.active;
  if (!a) return 0;
  let total = Number(a.focusAccumSec || 0);
  if (a.phase === 'focus') total += Math.max(0, Math.floor((Date.now() - Date.parse(a.phaseStartedAt)) / 1000));
  return total;
}
function curPhaseSec() {
  const a = LS.studyTimer.active;
  return a ? Math.max(0, Math.floor((Date.now() - Date.parse(a.phaseStartedAt)) / 1000)) : 0;
}
function studySecBetween(a, b) {
  return (LS.studyTimer.sessions || []).filter(x => { const k = sessionDate(x); return k >= a && k <= b; })
    .reduce((s, x) => s + Number(x.focusSeconds || 0), 0);
}
function todayStudySec() { const k = todayKey(); return studySecBetween(k, k) + activeFocusSec(); }
function weekStudySec() {
  const a = fmt(startOfWeek(todayDate())), b = fmt(endOfWeek(todayDate()));
  return studySecBetween(a, b) + activeFocusSec();
}

function syncTimerLoop() {
  if (LS.studyTimer.active) {
    if (!timerInterval) timerInterval = setInterval(timerTick, 1000);
  } else if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startStudy(subject, mode, note) {
  if (LS.studyTimer.active) return;
  const nowIso = isoNow();
  LS.studyTimer.active = {
    id: uuid(), subject, energy: mode, note: String(note || '').trim(),
    timeClass: ['英语', '财经', '高数'].includes(subject) ? 'CORE-DEEP' : 'OTHER-ACADEMIC',
    sessionStartedAt: nowIso, phase: 'focus', phaseStartedAt: nowIso,
    focusAccumSec: 0, breakAccumSec: 0, blocksCompleted: 0
  };
  S.s('learningState', LS);
  syncTimerLoop();
  renderLearningPanel();
  renderTodayFocus();
}

function finishStudy() {
  const a = LS.studyTimer.active;
  if (!a) return;
  const focus = Math.max(0, Math.round(activeFocusSec()));
  if (focus >= 30) {
    const sess = {
      id: a.id || uuid(), subject: a.subject, energy: a.energy || 'normal',
      rpgMode: a.rpgMode || 'normal', targetBossId: a.targetBossId || '',
      timeClass: a.timeClass || 'CORE-DEEP', note: a.note || '',
      startAt: a.sessionStartedAt || isoNow(), endAt: isoNow(),
      focusSeconds: focus, breakSeconds: 0, blocks: a.blocksCompleted || 0, recordedAt: isoNow()
    };
    LS.studyTimer.sessions.push(sess);
    if (window.SuiwindRPG) window.SuiwindRPG.recordFocusSessionTx(sess);
    toast(`已保存 ${a.subject} · ${secHuman(focus)}`, true);
  } else {
    toast('不足 30 秒，未计入账本');
  }
  LS.studyTimer.active = null;
  S.s('learningState', LS);
  syncTimerLoop();
  renderLearningSummary();
  renderLearningPanel();
  renderTodayFocus();
  renderCal();
}

function timerTick() {
  const c = $('#liveTimerClock'), ph = $('#liveTimerPhase');
  const a = LS.studyTimer.active;
  if (!a) { syncTimerLoop(); return; }
  const targetMin = a.rpgMode === 'deep' ? 45 : (a.energy === 'low' || a.rpgMode === 'icebreak' ? 25 : 50);
  const elapsed = curPhaseSec();
  if (c) {
    if (a.rpgMode === 'flow') {
      c.textContent = clockStr(activeFocusSec());
    } else {
      const left = targetMin * 60 - elapsed;
      c.textContent = left >= 0 ? clockStr(left) : `+${clockStr(Math.abs(left))}`;
    }
  }
  if (ph) {
    ph.textContent = `${a.subject} · 已专注 ${secHuman(activeFocusSec())}${a.note ? ' · ' + a.note : ''}`;
  }
  if (window.SuiwindRPG) window.SuiwindRPG.onTick();
}

/* ===== 日历、任务、期限、复盘 ===== */
const _lunarLeapMonthCache = new Map();
function lunarYearLeapMonth(lunarYear) {
  const y = Number(lunarYear);
  if (!y) return 0;
  if (_lunarLeapMonthCache.has(y)) return _lunarLeapMonthCache.get(y);
  let found = 0;
  const start = new Date(y, 0, 15, 12);
  const end = new Date(y + 1, 2, 1, 12);
  for (let cur = new Date(start); cur <= end; cur.setDate(cur.getDate() + 14)) {
    const li = lunar(cur);
    if (li.year === y && li.isLeap) { found = li.month; break; }
  }
  _lunarLeapMonthCache.set(y, found);
  return found;
}
function isLunarMonthLastDay(d, li) {
  if (li.day === 30) return true;
  if (li.day !== 29) return false;
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12);
  return lunar(next).day === 1;
}
function matchLunarAnnivOn(a, d) {
  const li = lunar(d);
  if (!li || !li.month || !li.day) return false;
  if (!a.repeat && a.lunarYear && li.year !== a.lunarYear) return false;
  if (li.month !== a.lunarMonth) return false;
  if (a.lunarLeap) {
    if (!a.repeat) {
      if (!li.isLeap) return false;
    } else {
      const hasLeap = lunarYearLeapMonth(li.year) === a.lunarMonth;
      if (hasLeap ? !li.isLeap : li.isLeap) return false;
    }
  } else if (li.isLeap) {
    return false;
  }
  if (li.day === a.lunarDay) return true;
  return a.lunarDay === 30 && li.day === 29 && isLunarMonthLastDay(d, li);
}
function resolveLunarToSolar(lunarYear, lunarMonth, lunarDay, lunarLeap = false) {
  const y = Number(lunarYear);
  if (!y || !lunarMonth || !lunarDay) return null;
  if (lunarLeap && lunarYearLeapMonth(y) !== lunarMonth) return null;
  const start = new Date(y, 0, 15, 12);
  const end = new Date(y + 1, 2, 5, 12);
  const probe = { calendar: 'lunar', repeat: false, lunarYear: y, lunarMonth, lunarDay, lunarLeap: !!lunarLeap };
  for (let cur = new Date(start); cur <= end; cur.setDate(cur.getDate() + 1)) {
    if (matchLunarAnnivOn(probe, cur)) {
      const li = lunar(cur);
      return { dateKey: fmt(cur), adjustedFrom30: lunarDay === 30 && li.day === 29 };
    }
  }
  return null;
}
function nextAnnivDate(a, fromDate = todayDate()) {
  if (!a) return '';
  if (a.calendar === 'lunar') {
    if (!a.repeat) {
      return (a.lunarYear ? resolveLunarToSolar(a.lunarYear, a.lunarMonth, a.lunarDay, a.lunarLeap)?.dateKey : '') || a.date;
    }
    const base = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 12);
    for (let i = 0; i <= 420; i++) {
      const cur = new Date(base);
      cur.setDate(base.getDate() + i);
      if (matchLunarAnnivOn(a, cur)) return fmt(cur);
    }
    return a.date;
  }
  if (!a.repeat) return a.date;
  const q = parse(a.date);
  const base = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 12);
  const m = q.getMonth(), day = q.getDate();
  const clampSolarDay = (yr) => (m === 1 && day === 29 && new Date(yr, 1, 29, 12).getMonth() !== 1) ? 28 : day;
  let cand = new Date(base.getFullYear(), m, clampSolarDay(base.getFullYear()), 12);
  if (cand < base) cand = new Date(base.getFullYear() + 1, m, clampSolarDay(base.getFullYear() + 1), 12);
  return fmt(cand);
}
const annivOn = d => A.filter(a => {
  if (a.calendar === 'lunar') return matchLunarAnnivOn(a, d);
  if (!a.repeat) return a.date === fmt(d);
  const q = parse(a.date);
  const m = q.getMonth(), day = q.getDate();
  if (m === 1 && day === 29 && new Date(d.getFullYear(), 1, 29, 12).getMonth() !== 1) {
    return d.getMonth() === 1 && d.getDate() === 28;
  }
  return m === d.getMonth() && day === d.getDate();
});
const deadlineOn = d => DG.filter(g => g.dueDate === fmt(d));
const deadlineDoneOn = k => DG.some(g => g && g.done && ((g.completedAt ? bjDateKey(g.completedAt) : g.dueDate) === k));
/* ===== 重复任务序号自动递进（支持中文数字/阿拉伯数字/占位符，跳过日顺延不跳号） ===== */
const ZH_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const ZH_CHAR_MAP = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

function zhToInt(raw) {
  const s = String(raw || '').trim();
  if (!s) return NaN;
  if (/^\d+$/.test(s)) return Number(s);
  let total = 0, num = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch in ZH_CHAR_MAP) {
      num = ZH_CHAR_MAP[ch];
    } else if (ch === '百') {
      total += (num || 1) * 100;
      num = 0;
    } else if (ch === '十') {
      total += (num || 1) * 10;
      num = 0;
    } else {
      return NaN;
    }
  }
  total += num;
  return total > 0 ? total : NaN;
}

function intToZh(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v) || v <= 0 || v >= 1000) return String(v);
  if (v < 10) return ZH_DIGITS[v];
  if (v < 20) return '十' + (v % 10 ? ZH_DIGITS[v % 10] : '');
  if (v < 100) return ZH_DIGITS[Math.floor(v / 10)] + '十' + (v % 10 ? ZH_DIGITS[v % 10] : '');
  const h = Math.floor(v / 100), rem = v % 100;
  if (rem === 0) return ZH_DIGITS[h] + '百';
  if (rem < 10) return ZH_DIGITS[h] + '百零' + ZH_DIGITS[rem];
  return ZH_DIGITS[h] + '百' + ZH_DIGITS[Math.floor(rem / 10)] + '十' + (rem % 10 ? ZH_DIGITS[rem % 10] : '');
}

function detectAllSequenceTokens(text) {
  const s = String(text || '');
  if (!s) return [];
  const rawTokens = [];
  const overlaps = (start, len) => rawTokens.some(t => start < t.index + t.length && start + len > t.index);
  let m;

  const phRe = /\{n\}/gi;
  while ((m = phRe.exec(s)) !== null) {
    rawTokens.push({ index: m.index, length: m[0].length, val: 1, style: 'num', pad: 0, priority: 3, label: '{n}' });
  }

  const zhOrdRe = /第(\s*)([一二三四五六七八九十百两〇零]+|\d+)/g;
  while ((m = zhOrdRe.exec(s)) !== null) {
    const rawNum = m[2];
    const numStart = m.index + 1 + m[1].length;
    if (overlaps(numStart, rawNum.length)) continue;
    const isNum = /^\d+$/.test(rawNum);
    const val = isNum ? Number(rawNum) : zhToInt(rawNum);
    if (!Number.isFinite(val) || val < 0) continue;
    const after = s.slice(numStart + rawNum.length, numStart + rawNum.length + 1);
    const suffix = /[套讲章课节页次篇题期]/.test(after) ? after : '';
    rawTokens.push({
      index: numStart,
      length: rawNum.length,
      val: Math.max(1, val),
      style: isNum ? 'num' : 'zh',
      pad: (isNum && rawNum.length > 1 && rawNum.startsWith('0')) ? rawNum.length : 0,
      priority: 2,
      label: `第${m[1]}${rawNum}${suffix}`
    });
  }

  const prefRe = /(Day|Unit|Lesson|Part|Set|Vol|No\.?|#)(\s*)(\d+)/gi;
  while ((m = prefRe.exec(s)) !== null) {
    const rawNum = m[3];
    const numStart = m.index + m[0].length - rawNum.length;
    if (overlaps(numStart, rawNum.length)) continue;
    rawTokens.push({
      index: numStart,
      length: rawNum.length,
      val: Math.max(1, Number(rawNum)),
      style: 'num',
      pad: (rawNum.length > 1 && rawNum.startsWith('0')) ? rawNum.length : 0,
      priority: 2,
      label: `${m[1]}${m[2]}${rawNum}`
    });
  }

  const numRe = /\d+/g;
  while ((m = numRe.exec(s)) !== null) {
    if (m[0].length === 4 && Number(m[0]) >= 1900 && Number(m[0]) <= 2100) continue;
    if (overlaps(m.index, m[0].length)) continue;
    rawTokens.push({
      index: m.index,
      length: m[0].length,
      val: Math.max(1, Number(m[0])),
      style: 'num',
      pad: (m[0].length > 1 && m[0].startsWith('0')) ? m[0].length : 0,
      priority: 1,
      label: ''
    });
  }

  rawTokens.sort((a, b) => a.index - b.index);

  // 为裸数字生成贴近语义且不重叠的简短标签（如 2wps / 6excel / 2级）
  rawTokens.forEach((tok, idx) => {
    if (tok.label) return;
    const prevEnd = idx > 0 ? rawTokens[idx - 1].index + rawTokens[idx - 1].length : 0;
    const nextStart = idx + 1 < rawTokens.length ? rawTokens[idx + 1].index : s.length;
    const afterRaw = s.slice(tok.index + tok.length, Math.min(nextStart, tok.index + tok.length + 6));
    const afterSeg = afterRaw.match(/^[A-Za-z\u4e00-\u9fa5]+/)?.[0] || '';
    const beforeRaw = s.slice(Math.max(prevEnd, tok.index - 5), tok.index);
    const beforeSeg = beforeRaw.match(/[A-Za-z\u4e00-\u9fa5]+$/)?.[0] || '';
    if (afterSeg) tok.label = s.slice(tok.index, tok.index + tok.length) + afterSeg;
    else if (beforeSeg) tok.label = beforeSeg + s.slice(tok.index, tok.index + tok.length);
    else tok.label = s.slice(tok.index, tok.index + tok.length);
  });

  const hasHigh = rawTokens.some(t => t.priority >= 2);
  rawTokens.forEach(t => { t.defaultEnabled = hasHigh ? t.priority >= 2 : true; });
  return rawTokens;
}

function detectSequenceToken(text) {
  const all = detectAllSequenceTokens(text);
  if (!all.length) return null;
  const defaults = all.filter(t => t.defaultEnabled);
  return defaults.length ? defaults[defaults.length - 1] : all[all.length - 1];
}

function formatSeqNum(val, style = 'num', pad = 0) {
  if (style === 'zh') return intToZh(val);
  const str = String(Math.round(val));
  return pad > str.length ? str.padStart(pad, '0') : str;
}

function applySeqToText(rawText, valOrOffset, seqCfg, occIdx = null) {
  const s = String(rawText || '');
  const tokens = detectAllSequenceTokens(s);
  const step = Math.max(1, Number(seqCfg?.step) || 1);

  if (Array.isArray(seqCfg?.items) && tokens.length >= 2) {
    const offset = occIdx != null
      ? Math.max(0, Number(occIdx) || 0)
      : Math.max(0, Math.round(((Number(valOrOffset) || 1) - (Number(seqCfg?.start) || 1)) / step));
    const edits = [];
    tokens.forEach((tok, idx) => {
      const cfgItem = seqCfg.items.find(it => it && Number(it.idx) === idx);
      if (!cfgItem?.enabled) return;
      const baseStart = Math.max(1, Number(cfgItem.start) || tok.val || 1);
      const nextVal = baseStart + offset * step;
      const rendered = formatSeqNum(nextVal, cfgItem.style || tok.style, Number(cfgItem.pad ?? tok.pad ?? 0));
      edits.push({ index: tok.index, length: tok.length, text: rendered });
    });
    if (!edits.length) {
      const baseVal = Math.max(1, Number(seqCfg?.start) || 1) + offset * step;
      const rendered = formatSeqNum(baseVal, seqCfg?.style || 'num', Number(seqCfg?.pad) || 0);
      return (seqCfg?.style === 'zh') ? `${s} 第${rendered}次` : `${s} #${rendered}`;
    }
    edits.sort((a, b) => b.index - a.index);
    let out = s;
    edits.forEach(ed => { out = out.slice(0, ed.index) + ed.text + out.slice(ed.index + ed.length); });
    return out;
  }

  const tok = detectSequenceToken(s);
  const val = occIdx != null
    ? (Math.max(1, Number(seqCfg?.start) || tok?.val || 1) + Math.max(0, Number(occIdx) || 0) * step)
    : Number(valOrOffset);
  const style = seqCfg?.style || tok?.style || 'num';
  const pad = Number(seqCfg?.pad ?? tok?.pad ?? 0);
  const rendered = formatSeqNum(val, style, pad);
  if (tok) return s.slice(0, tok.index) + rendered + s.slice(tok.index + tok.length);
  return style === 'zh' ? `${s} 第${rendered}次` : `${s} #${rendered}`;
}

function buildSeqConfig(text, enabled, startRaw, stepRaw, maxRaw, enabledIndices = null) {
  if (!enabled) return { seq: null };
  const tokens = detectAllSequenceTokens(text);
  const step = Math.max(1, Math.round(Number(stepRaw) || 1));
  const maxStr = String(maxRaw ?? '').trim();
  const max = maxStr ? Math.round(Number(maxStr)) : 0;

  if (tokens.length >= 2) {
    const enabledSet = Array.isArray(enabledIndices)
      ? new Set(enabledIndices.map(Number).filter(i => i >= 0 && i < tokens.length))
      : new Set(tokens.map((t, i) => t.defaultEnabled ? i : -1).filter(i => i >= 0));
    if (enabledSet.size === 0) return { error: '请至少勾选 1 个需要递进的编号' };
    const singleIdx = enabledSet.size === 1 ? [...enabledSet][0] : -1;
    const overrideStart = Math.max(1, Math.round(Number(startRaw) || (singleIdx >= 0 ? tokens[singleIdx].val : 1)));
    const items = tokens.map((t, i) => ({
      idx: i,
      enabled: enabledSet.has(i),
      start: i === singleIdx ? overrideStart : t.val,
      style: t.style,
      pad: t.pad
    }));
    const firstOn = items.find(it => it.enabled);
    const primaryStart = firstOn ? firstOn.start : 1;
    if (maxStr && (!Number.isFinite(max) || max < primaryStart)) {
      return { error: '截止编号不能小于起始编号' };
    }
    return {
      seq: {
        enabled: true,
        start: primaryStart,
        step,
        max: max > 0 ? max : 0,
        style: firstOn?.style || 'num',
        pad: firstOn?.pad || 0,
        items
      }
    };
  }

  const tok = tokens[0] || null;
  const start = Math.max(1, Math.round(Number(startRaw) || tok?.val || 1));
  if (maxStr && (!Number.isFinite(max) || max < start)) {
    return { error: '截止编号不能小于起始编号' };
  }
  return {
    seq: {
      enabled: true,
      start,
      step,
      max: max > 0 ? max : 0,
      style: tok?.style || 'num',
      pad: tok?.pad || 0
    }
  };
}

function renderSeqPreviewText(rawText, startRaw, stepRaw, maxRaw, enabledIndices = null) {
  const text = String(rawText || '').trim();
  if (!text) return '输入任务名称（如「做 WPS 第三套」或「2wps6excel」）即可自动识别编号并预览递进效果';
  const built = buildSeqConfig(text, true, startRaw, stepRaw, maxRaw, enabledIndices);
  if (built.error) return built.error;
  const cfg = built.seq;
  const start = cfg.start, step = cfg.step, max = cfg.max;
  const samples = [];
  for (let i = 0; i < 3; i++) {
    const v = start + i * step;
    if (max > 0 && v > max) break;
    samples.push(applySeqToText(text, v, cfg, i));
  }
  if (max > 0) {
    const total = Math.floor((max - start) / step) + 1;
    const lastIdx = total - 1;
    if (total > 3) {
      return `预览：${samples[0]} → ${samples[1]} → … → ${applySeqToText(text, start + lastIdx * step, cfg, lastIdx)}（共 ${total} 次后自动停止）`;
    }
    return `预览：${samples.join(' → ')}（共 ${total} 次后自动停止）`;
  }
  return `预览：${samples.join(' → ')} → …`;
}

function occursDateOnly(rule, d) {
  const st = parse(rule.startDate), cur = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), k = fmt(cur);
  if (cur < st || (rule.endDate && cur > parse(rule.endDate)) || (rule.skipDates || []).includes(k) || (rule.delayDates || []).includes(k)) return false;
  if (rule.repeat === 'daily') return true;
  if (rule.repeat === 'weekly') return cur.getDay() === st.getDay();
  if (rule.repeat === 'monthly') return cur.getDate() === st.getDate();
  return k === rule.startDate;
}

function recurringOccurrenceIndex(rule, d) {
  const st = parse(rule.startDate), cur = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), k = fmt(cur);
  const skips = [...new Set([...(rule.skipDates || []), ...(rule.delayDates || [])])];
  if (rule.repeat === 'daily') {
    const raw = dayDiff(cur, st);
    const skipped = skips.filter(sk => dateOk(sk) && sk >= rule.startDate && sk < k).length;
    return Math.max(0, raw - skipped);
  }
  if (rule.repeat === 'weekly') {
    const raw = Math.floor(dayDiff(cur, st) / 7);
    const wdSt = st.getDay();
    const skipped = skips.filter(sk => dateOk(sk) && sk >= rule.startDate && sk < k && parse(sk).getDay() === wdSt).length;
    return Math.max(0, raw - skipped);
  }
  if (rule.repeat === 'monthly') {
    const skipSet = new Set(skips);
    const targetDay = st.getDate();
    let idx = 0;
    let y = st.getFullYear(), m = st.getMonth();
    const cy = cur.getFullYear(), cm = cur.getMonth();
    while (y < cy || (y === cy && m < cm)) {
      const cand = new Date(y, m, targetDay, 12);
      if (cand.getMonth() === m && !skipSet.has(fmt(cand))) idx++;
      m++;
      if (m > 11) { m = 0; y++; }
    }
    return idx;
  }
  return 0;
}

const isDelayEligible = r => !!(r && (r.allowDelay === true || (r.allowDelay !== false && r.seq?.enabled)));

function shiftRuleEndDate(rule, dir) {
  if (!rule?.endDate || !dateOk(rule.endDate)) return;
  const d = parse(rule.endDate);
  if (rule.repeat === 'weekly') d.setDate(d.getDate() + dir * 7);
  else if (rule.repeat === 'monthly') d.setMonth(d.getMonth() + dir);
  else d.setDate(d.getDate() + dir);
  rule.endDate = fmt(d);
}

function findLatestMissedOccurrence(rule, beforeDateObj) {
  if (!isDelayEligible(rule) || !dateOk(rule.startDate)) return null;
  const st = parse(rule.startDate);
  const cur = new Date(beforeDateObj.getFullYear(), beforeDateObj.getMonth(), beforeDateObj.getDate(), 12);
  cur.setDate(cur.getDate() - 1);
  const doneSet = new Set(rule.doneDates || []);
  for (let i = 0; i < 366 && cur >= st; i++) {
    const k = fmt(cur);
    if (occurs(rule, cur) && !doneSet.has(k)) return k;
    cur.setDate(cur.getDate() - 1);
  }
  return null;
}

function applyTaskDelay(ruleId, targetDateKey) {
  const r = RT.find(x => x.id === ruleId);
  if (!r || !isDelayEligible(r) || !dateOk(targetDateKey)) return false;
  r.delayDates = Array.isArray(r.delayDates) ? r.delayDates : [];
  if (r.delayDates.includes(targetDateKey)) return false;
  r.delayDates = [...new Set([...r.delayDates, targetDateKey])].sort();
  if (Array.isArray(r.doneDates)) r.doneDates = r.doneDates.filter(x => x !== targetDateKey);
  shiftRuleEndDate(r, 1);
  S.s('recurringTasks', RT);
  renderCal();
  renderTasks();
  if (pendingDelayTask?.id === ruleId) renderTaskDelayModal();
  return true;
}

function undoTaskDelay(ruleId, targetDateKey) {
  const r = RT.find(x => x.id === ruleId);
  if (!r || !Array.isArray(r.delayDates) || !r.delayDates.includes(targetDateKey)) return false;
  r.delayDates = r.delayDates.filter(x => x !== targetDateKey);
  shiftRuleEndDate(r, -1);
  S.s('recurringTasks', RT);
  renderCal();
  renderTasks();
  if (pendingDelayTask?.id === ruleId) renderTaskDelayModal();
  return true;
}

function seqValueFor(rule, d) {
  if (!rule?.seq?.enabled) return null;
  const occIdx = recurringOccurrenceIndex(rule, d);
  const step = Math.max(1, Number(rule.seq.step) || 1);
  if (Array.isArray(rule.seq.items)) {
    const firstOn = rule.seq.items.find(it => it && it.enabled);
    const start = Math.max(1, Number(firstOn?.start ?? rule.seq.start) || 1);
    return start + occIdx * step;
  }
  const start = Math.max(1, Number(rule.seq.start) || 1);
  return start + occIdx * step;
}

function occurs(rule, d) {
  if (!occursDateOnly(rule, d)) return false;
  if (rule.seq?.enabled && Number(rule.seq.max) > 0) {
    const val = seqValueFor(rule, d);
    if (val > Number(rule.seq.max)) return false;
  }
  return true;
}

function resolveRecurringText(rule, d) {
  if (!rule?.seq?.enabled) return rule.text;
  const occIdx = recurringOccurrenceIndex(rule, d);
  const val = seqValueFor(rule, d);
  return val == null ? rule.text : applySeqToText(rule.text, val, rule.seq, occIdx);
}

const allTasksFor = d => [
  ...(T[fmt(d)] || []).map(x => ({ ...x, recurring: false })),
  ...RT.filter(r => occurs(r, d)).map(r => ({ ...r, text: resolveRecurringText(r, d), rawText: r.text, recurring: true, done: (r.doneDates || []).includes(fmt(d)) }))
];

function setTaskDone(task, d, done) {
  if (task.recurring) {
    const r = RT.find(x => x.id === task.id); if (!r) return;
    r.doneDates = r.doneDates || [];
    const k = fmt(d);
    if (done && !r.doneDates.includes(k)) r.doneDates.push(k);
    if (!done) r.doneDates = r.doneDates.filter(x => x !== k);
    S.s('recurringTasks', RT);
  } else {
    const r = (T[fmt(d)] || []).find(x => x.id === task.id);
    if (r) r.done = done;
    S.s('tasks', T);
  }
}

function syncYearSelect() {
  const el = $('#yearSelect'); if (!el) return;
  const y = view.getFullYear(), st = Math.min(now.getFullYear() - 3, y - 1), ed = Math.max(now.getFullYear() + 6, y + 1);
  el.innerHTML = '';
  for (let yr = st; yr <= ed; yr++) {
    const op = document.createElement('option');
    op.value = String(yr); op.textContent = `${yr}年`;
    if (yr === y) op.selected = true;
    el.appendChild(op);
  }
}

function renderCal(animate = false) {
  syncYearSelect();
  $('#monthTitle').innerHTML = `${view.getMonth() + 1}<small>月</small>`;
  const g = $('#calendar');
  g.innerHTML = '';
  if (animate) {
    g.classList.remove('grid-anim');
    void g.offsetWidth;
    g.classList.add('grid-anim');
  }
  const y = view.getFullYear(), m = view.getMonth();
  const td = todayDate();
  const f = new Date(y, m, 1, 12), off = (f.getDay() + 6) % 7, start = new Date(y, m, 1 - off, 12);

  let monthTotal = 0, monthDone = 0;
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = fmt(d), li = lunar(d), h = H[k], an = annivOn(d), ddl = deadlineOn(d), cds = countdownsOn(d);
    const arr = allTasksFor(d), done = arr.filter(x => x.done).length;
    const learned = completionsOn(k).length > 0;
    const reflected = reflectHas(R[k]);
    if (d.getMonth() === m) { monthTotal += arr.length; monthDone += done; }

    // 极简规则：每格最多展示 1 个高优先级文字标签，保持呼吸感
    let badgeHtml = '';
    if (cds.length) badgeHtml = `<div class="day-badge exam" title="${esc(cds[0].title)}"><span>${esc(cds[0].title)}</span></div>`;
    else if (h) badgeHtml = `<div class="day-badge ${h.type}" title="${esc(h.name)}"><span>${h.type === 'holiday' ? '休 · ' : '班 · '}${esc(h.name.replace('假期', ''))}</span></div>`;
    else if (an.length) badgeHtml = `<div class="day-badge holiday" title="${esc(an[0].name)}">${ico('heart', 'ico-sm')}<span>${esc(an[0].name)}</span></div>`;
    else if (ddl.length) badgeHtml = `<div class="day-badge deadline" title="截止 · ${esc(ddl[0].text)}">${ico('bell', 'ico-sm')}<span>截止 · ${esc(ddl[0].text)}</span></div>`;
    else if (d.getDay() === 1 && schoolWeekNum(d)) badgeHtml = `<div class="day-badge weeknum">第${schoolWeekNum(d)}周</div>`;

    const dots = arr.filter(x => !x.done).slice(0, 3).map(x => `<i class="dot ${x.priority || 'medium'}"></i>`).join('')
      + (learned ? '<i class="dot learn"></i>' : '');

    const subText = li.term || li.fest[0] || li.text;
    const rel = dayDiff(d, td);
    const isOther = d.getMonth() !== m;
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const hasFootprint = rel < 0 && !isOther && (learned || reflected || done > 0 || deadlineDoneOn(k));
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.date = k;
    b.className = 'day'
      + (isOther ? ' other' : '')
      + (rel === 0 ? ' today' : rel < 0 ? ' past' : ' future')
      + (isWeekend ? ' weekend' : '')
      + (hasFootprint ? ' has-footprint' : '')
      + (same(d, sel) ? ' selected' : '');
    b.innerHTML = `
      <span class="num">${d.getDate()}</span>
      <span class="lunar ${li.term ? 'is-term' : ''}">${esc(subText)}</span>
      ${badgeHtml}
      <span class="dots">${dots}</span>
      <span class="done-mark">${arr.length ? `${done}/${arr.length}` : ''}</span>`;
    b.onclick = () => { sel = new Date(d); renderCal(); renderSide(); };
    g.appendChild(b);
  }
  $('#monthProgressText').textContent = monthTotal ? `本月任务 ${monthDone} / ${monthTotal}（${Math.round(monthDone / monthTotal * 100)}%）` : '本月暂无任务';
}

function renderTodayFocus() {
  const box = $('#todayFocusBox'); if (!box) return;
  // 此间纪元主功能当前暂搁，主页右侧保持纯粹，不渲染 RPG 焦点卡干扰课表视图
  box.innerHTML = '';
}

const REPEAT_LABELS = { daily: '每天重复', weekly: '每周重复', monthly: '每月重复' };
const SEQ_REPEAT_LABELS = { daily: '每天递进', weekly: '每周递进', monthly: '每月递进' };

function readEnabledSeqIndices(containerEl) {
  if (!containerEl || containerEl.hidden) return null;
  const inputs = [...containerEl.querySelectorAll('input[data-seq-idx]')];
  if (!inputs.length) return null;
  return inputs.filter(el => el.checked).map(el => Number(el.dataset.seqIdx));
}

function renderSeqItemCheckboxes(containerEl, text, forceEnabledSet, onChange) {
  if (!containerEl) return [];
  const tokens = detectAllSequenceTokens(text);
  if (tokens.length < 2) {
    containerEl.hidden = true;
    containerEl.innerHTML = '';
    containerEl.dataset.tokenCount = '0';
    return [];
  }
  const prevCount = Number(containerEl.dataset.tokenCount || 0);
  const existingInputs = [...containerEl.querySelectorAll('input[data-seq-idx]')];
  let enabledSet;
  if (forceEnabledSet instanceof Set) {
    enabledSet = forceEnabledSet;
  } else if (prevCount === tokens.length && existingInputs.length === tokens.length) {
    enabledSet = new Set(existingInputs.filter(el => el.checked).map(el => Number(el.dataset.seqIdx)));
  } else {
    enabledSet = new Set(tokens.map((t, i) => t.defaultEnabled ? i : -1).filter(i => i >= 0));
  }
  containerEl.hidden = false;
  containerEl.dataset.tokenCount = String(tokens.length);
  containerEl.innerHTML = `<span class="small repeat-seq-items-label">选择递进项：</span>` + tokens.map((tok, idx) =>
    `<label class="seq-item-chip"><input type="checkbox" data-seq-idx="${idx}" ${enabledSet.has(idx) ? 'checked' : ''}><span>${esc(tok.label)}</span></label>`
  ).join('');
  containerEl.querySelectorAll('input[data-seq-idx]').forEach(el => {
    el.onchange = () => onChange?.();
  });
  return [...enabledSet];
}

function syncStartInputForMulti(stEl, text, enabledIndices, autoDetectStart) {
  if (!stEl) return;
  const tokens = detectAllSequenceTokens(text);
  const isMultiOn = tokens.length >= 2 && Array.isArray(enabledIndices) && enabledIndices.length >= 2;
  stEl.disabled = isMultiOn;
  if (isMultiOn) {
    stEl.placeholder = '按各项起点';
    stEl.title = '已勾选多项，各自按标题里的当前数字独立递进';
  } else {
    stEl.placeholder = '';
    stEl.title = '';
    if (autoDetectStart && stEl.dataset.userEdited !== '1') {
      const targetTok = (tokens.length >= 2 && enabledIndices?.length === 1) ? tokens[enabledIndices[0]] : detectSequenceToken(text);
      if (targetTok) stEl.value = String(targetTok.val);
    }
  }
}

function syncComposerSeqUI(autoDetectStart = false, forceEnabledSet = null) {
  const chk = $('#repeatAutoSeq'), fields = $('#repeatSeqFields'), stEl = $('#repeatSeqStart');
  const itemsEl = $('#repeatSeqItems');
  const stepEl = $('#repeatSeqStep'), maxEl = $('#repeatSeqMax'), pvEl = $('#repeatSeqPreview');
  if (!chk || !fields || !stEl || !pvEl) return;
  const on = !!chk.checked;
  fields.hidden = !on;
  if (!on) return;
  const text = $('#taskInput')?.value || '';
  const enabledIndices = renderSeqItemCheckboxes(itemsEl, text, forceEnabledSet, () => syncComposerSeqUI(true));
  const tokens = detectAllSequenceTokens(text);
  const activeIndices = tokens.length >= 2 ? enabledIndices : null;
  syncStartInputForMulti(stEl, text, activeIndices, autoDetectStart);
  pvEl.textContent = renderSeqPreviewText(text, stEl.value, stepEl?.value, maxEl?.value, activeIndices);
}

function syncEditTaskSeqUI(autoDetectStart = false, forceEnabledSet = null) {
  const chk = $('#editTaskAutoSeq'), fields = $('#editTaskSeqFields'), stEl = $('#editTaskSeqStart');
  const itemsEl = $('#editTaskSeqItems');
  const stepEl = $('#editTaskSeqStep'), maxEl = $('#editTaskSeqMax'), pvEl = $('#editTaskSeqPreview');
  if (!chk || !fields || !stEl || !pvEl) return;
  const on = !!chk.checked;
  fields.hidden = !on;
  if (!on) return;
  const text = $('#editTaskText')?.value || '';
  const enabledIndices = renderSeqItemCheckboxes(itemsEl, text, forceEnabledSet, () => syncEditTaskSeqUI(true));
  const tokens = detectAllSequenceTokens(text);
  const activeIndices = tokens.length >= 2 ? enabledIndices : null;
  syncStartInputForMulti(stEl, text, activeIndices, autoDetectStart);
  pvEl.textContent = renderSeqPreviewText(text, stEl.value, stepEl?.value, maxEl?.value, activeIndices);
}

function syncTaskEditRepeatUI() {
  const repEl = $('#editTaskRepeat');
  const rangeWrap = $('#editTaskDateRangeWrap');
  const seqWrap = $('#editTaskSeqWrap');
  const delayWrap = $('#editTaskDelayWrap');
  const hintEl = $('#editTaskHistoryHint');
  if (!repEl || !rangeWrap || !hintEl || !pendingEditTask) return;
  const rep = repEl.value;
  const isRec = !!pendingEditTask.recurring;
  const noneOpt = repEl.querySelector('option[value="none"]');
  if (noneOpt) noneOpt.disabled = isRec;
  rangeWrap.hidden = rep === 'none';
  if (seqWrap) seqWrap.hidden = rep === 'none';
  if (delayWrap) delayWrap.hidden = rep === 'none';
  syncEditTaskSeqUI(false);
  if (isRec) {
    const rule = RT.find(x => x.id === pendingEditTask.id);
    const doneN = (rule?.doneDates || []).length;
    hintEl.textContent = doneN
      ? `将完整保留已有的 ${doneN} 天历史完成记录与日历足迹；把开始日期往前调即可补齐之前的日子。如需停止重复，请点删除图标选「从这一天起结束重复」。`
      : '把开始日期往前调即可补齐之前的日子；如需停止重复，请点删除图标选「从这一天起结束重复」。';
  } else if (rep !== 'none') {
    if ($('#editTaskStart') && !$('#editTaskStart').value) $('#editTaskStart').value = pendingEditTask.dateKey;
    hintEl.textContent = '将升级为重复任务，并保留该任务在当天的完成状态。';
  } else {
    hintEl.textContent = `单次任务（${pendingEditTask.dateKey}）；如需改为每天/每周重复，可直接切换上方「重复方式」。`;
  }
}

function openTaskEditModal(task, dateObj) {
  const dk = fmt(dateObj);
  const src = task.recurring ? RT.find(x => x.id === task.id) : (T[dk] || []).find(x => x.id === task.id);
  if (!src) return;
  pendingEditTask = { id: src.id, recurring: !!task.recurring, dateKey: dk };
  $('#editTaskText').value = src.text || '';
  $('#editTaskPriority').value = src.priority || 'medium';
  $('#editTaskReminder').value = src.reminder || '';
  $('#editTaskRepeat').value = task.recurring ? (src.repeat || 'daily') : 'none';
  $('#editTaskStart').value = task.recurring ? (src.startDate || dk) : dk;
  $('#editTaskEnd').value = task.recurring ? (src.endDate || '') : '';
  const hasSeq = !!(task.recurring && src.seq?.enabled);
  const tok = detectSequenceToken(src.text || '');
  if ($('#editTaskAutoSeq')) $('#editTaskAutoSeq').checked = hasSeq;
  if ($('#editTaskAllowDelay')) {
    $('#editTaskAllowDelay').checked = task.recurring ? isDelayEligible(src) : false;
    $('#editTaskAllowDelay').dataset.userEdited = task.recurring ? '1' : '0';
  }
  if ($('#editTaskSeqStart')) {
    $('#editTaskSeqStart').value = String(hasSeq ? (src.seq.start || 1) : (tok?.val || 1));
    $('#editTaskSeqStart').dataset.userEdited = hasSeq ? '1' : '0';
  }
  if ($('#editTaskSeqStep')) $('#editTaskSeqStep').value = String(hasSeq ? (src.seq.step || 1) : 1);
  if ($('#editTaskSeqMax')) $('#editTaskSeqMax').value = (hasSeq && Number(src.seq.max) > 0) ? String(src.seq.max) : '';
  const presetEnabled = (hasSeq && Array.isArray(src.seq?.items))
    ? new Set(src.seq.items.filter(it => it && it.enabled).map(it => Number(it.idx)))
    : null;
  $('#taskEditSubtitle').textContent = task.recurring
    ? `重复任务 · 当前起点 ${src.startDate || dk}${src.endDate ? ` ～ ${src.endDate}` : ' · 长期'}`
    : `单次任务 · ${dk}`;
  syncTaskEditRepeatUI();
  if (hasSeq) syncEditTaskSeqUI(false, presetEnabled);
  $('#taskEditModal').classList.add('show');
  setTimeout(() => $('#editTaskText')?.focus(), 40);
}

function renderTaskDelayModal() {
  if (!pendingDelayTask) return;
  const r = RT.find(x => x.id === pendingDelayTask.id);
  if (!r || !isDelayEligible(r)) {
    pendingDelayTask = null;
    $('#taskDelayModal')?.classList.remove('show');
    return;
  }
  const refDate = parse(pendingDelayTask.dateKey);
  const refKey = pendingDelayTask.dateKey;
  const delays = [...new Set(r.delayDates || [])].sort();
  const occursToday = occurs(r, refDate);
  const doneToday = (r.doneDates || []).includes(refKey);
  const curTitle = occursToday ? resolveRecurringText(r, refDate) : r.text;
  const missedKey = findLatestMissedOccurrence(r, refDate);
  const stepUnit = r.repeat === 'weekly' ? '一周' : r.repeat === 'monthly' ? '一月' : '一天';

  $('#taskDelaySubtitle').textContent = `${curTitle} · ${refKey}`;
  const banner = $('#taskDelayBanner');
  if (banner) {
    if (missedKey) {
      const missedTitle = resolveRecurringText(r, parse(missedKey));
      const dayLabel = missedKey === addDaysKey(refKey, -1) ? '昨天' : missedKey.slice(5);
      banner.textContent = `${dayLabel}（${missedKey}）的「${missedTitle}」还没顾上做。随时可以整条顺延${stepUnit}，没有惩罚，按自己的节奏来就好。`;
    } else if (delays.includes(refKey)) {
      banner.textContent = `这一天（${refKey}）已经温和顺延，任务进度已自动往后挪了${stepUnit}，没有惩罚。如需恢复，点下方撤销即可。`;
    } else {
      banner.textContent = `如果今天没精力推进「${curTitle}」，可以把整条递进进度顺延${stepUnit}，零惩罚、不跳号。`;
    }
  }

  const actBox = $('#taskDelayActions');
  if (actBox) {
    actBox.innerHTML = '';
    if (missedKey) {
      const simRule = { ...r, delayDates: [...delays, missedKey] };
      const afterTitle = resolveRecurringText(simRule, refDate);
      const dayTag = missedKey === addDaysKey(refKey, -1) ? `昨日 ${missedKey.slice(5)}` : missedKey;
      const btnPrev = document.createElement('button');
      btnPrev.type = 'button';
      btnPrev.className = 'btn primary';
      btnPrev.textContent = afterTitle !== curTitle
        ? `把 ${dayTag} 延后${stepUnit} · 当日改做「${afterTitle}」`
        : `把 ${dayTag} 延后${stepUnit} · 记入延期并顺延计划`;
      btnPrev.onclick = () => {
        if (applyTaskDelay(r.id, missedKey)) {
          toast(`已整条顺延${stepUnit}，当日调整为「${afterTitle}」`, true);
        }
      };
      actBox.appendChild(btnPrev);
    }
    if (occursToday && !doneToday && !delays.includes(refKey)) {
      const btnNow = document.createElement('button');
      btnNow.type = 'button';
      btnNow.className = missedKey ? 'btn' : 'btn primary';
      btnNow.textContent = missedKey
        ? `今天（${refKey.slice(5)}）也先延后${stepUnit} · 改至下次继续`
        : `将此任务整体延后${stepUnit} · 「${curTitle}」顺延至下次`;
      btnNow.onclick = () => {
        if (applyTaskDelay(r.id, refKey)) {
          toast(`已将「${curTitle}」整体顺延${stepUnit}，安心休息`, true);
        }
      };
      actBox.appendChild(btnNow);
    }
  }

  const cntEl = $('#taskDelayCount');
  if (cntEl) cntEl.textContent = `累计延期 ${delays.length} 天`;
  const listEl = $('#taskDelayList');
  if (listEl) {
    if (!delays.length) {
      listEl.innerHTML = '<div class="small delay-log-empty">目前还没有延期记录。</div>';
    } else {
      listEl.innerHTML = [...delays].reverse().map(dk => {
        const dt = parse(dk);
        return `<div class="delay-log-row"><div><b>${esc(dk)}</b> <span class="small">周${wd(dt)} · 整体顺延${stepUnit}</span></div><button class="btn sm ghost" type="button" data-undo-delay="${esc(dk)}">撤销</button></div>`;
      }).join('');
      listEl.querySelectorAll('[data-undo-delay]').forEach(b => {
        b.onclick = () => {
          const dk = b.dataset.undoDelay;
          if (undoTaskDelay(r.id, dk)) toast(`已撤销 ${dk} 的延期`, true);
        };
      });
    }
  }
}

function openTaskDelayModal(ruleId, dateObj) {
  const r = RT.find(x => x.id === ruleId);
  if (!r || !isDelayEligible(r)) return;
  pendingDelayTask = { id: r.id, dateKey: fmt(dateObj) };
  renderTaskDelayModal();
  $('#taskDelayModal')?.classList.add('show');
}

function renderTasks() {
  const e = $('#tasks'), arr = allTasksFor(sel);
  const k = fmt(sel);
  const delayedHere = RT.filter(r => isDelayEligible(r) && (r.delayDates || []).includes(k));
  e.innerHTML = '';
  const pending = arr.filter(x => !x.done).length;
  $('#taskStat').textContent = arr.length ? `${arr.length - pending}/${arr.length}` : '';
  $('#sideTaskBadge').textContent = pending ? String(pending) : '';
  if (!arr.length && !delayedHere.length) { e.innerHTML = '<div class="empty-box">这一天还没有任务。</div>'; return; }

  const pOrd = { high: 0, medium: 1, low: 2 };
  arr.sort((a, b) => (a.done - b.done) || ((pOrd[a.priority] ?? 1) - (pOrd[b.priority] ?? 1)));
  arr.forEach(t => {
    const row = document.createElement('div');
    row.className = 'task' + (t.done ? ' done' : '');
    const pTxt = t.priority === 'high' ? '高' : t.priority === 'low' ? '低' : '中';
    const rule = t.recurring ? RT.find(x => x.id === t.id) : null;
    const isSeq = !!(rule && rule.seq?.enabled);
    const canDelay = isDelayEligible(rule);
    const delayN = canDelay ? (rule.delayDates || []).length : 0;
    const missedKey = (canDelay && !t.done) ? findLatestMissedOccurrence(rule, sel) : null;
    const showMissedHint = !!(missedKey && dayDiff(sel, parse(missedKey)) <= 7);
    const missedLabel = showMissedHint
      ? (missedKey === addDaysKey(k, -1) ? '昨未做 · 延后1天' : `${missedKey.slice(5)}未做 · 延后1天`)
      : '';
    const repLabel = t.recurring ? (isSeq ? (SEQ_REPEAT_LABELS[t.repeat] || '自动递进') : (REPEAT_LABELS[t.repeat] || '重复')) : '';
    row.innerHTML = `<input type="checkbox" ${t.done ? 'checked' : ''}><div class="txt"><div>${esc(t.text)}</div><div class="meta"><span class="meta-tag ${t.priority || 'medium'}">${pTxt}优先</span>${t.reminder ? `<span class="meta-tag info">${ico('clock', 'ico-sm')}${esc(t.reminder)}</span>` : ''}${t.recurring ? `<span class="meta-tag ${isSeq ? 'seq' : 'info'}">${ico('rotate-cw', 'ico-sm')}${repLabel}</span>` : ''}${delayN > 0 ? `<button class="meta-tag delay-pill" type="button" title="点击查看延期详情">已延期 ${delayN} 天</button>` : ''}${showMissedHint ? `<button class="meta-tag delay-hint-pill" type="button" title="无痛将此任务整体顺延一天">${esc(missedLabel)}</button>` : ''}</div></div><div class="task-actions">${canDelay ? `<button class="task-delay-btn${showMissedHint ? ' has-missed' : ''}" type="button" title="顺延一天 / 延期详情" aria-label="顺延一天或查看延期详情">${ico('delay', 'ico-sm')}</button>` : ''}<button class="task-edit-btn" type="button" title="编辑任务" aria-label="编辑任务">${ico('edit', 'ico-sm')}</button><button class="x" type="button" title="删除任务" aria-label="删除">${ico('x', 'ico-sm')}</button></div>`;
    row.querySelector('input').onchange = ev => { setTaskDone(t, sel, ev.target.checked); nativeHaptic(ev.target.checked ? 'confirm' : 'tick'); renderCal(); renderTasks(); };
    row.querySelector('.task-delay-btn')?.addEventListener('click', () => openTaskDelayModal(t.id, sel));
    row.querySelector('.delay-pill')?.addEventListener('click', () => openTaskDelayModal(t.id, sel));
    row.querySelector('.delay-hint-pill')?.addEventListener('click', () => openTaskDelayModal(t.id, sel));
    row.querySelector('.task-edit-btn').onclick = () => openTaskEditModal(t, sel);
    row.querySelector('.x').onclick = () => {
      if (t.recurring) {
        const doneN = (rule?.doneDates || []).length;
        pendingRecurring = { task: t, date: new Date(sel) };
        $('#repeatActionDesc').textContent = `${t.text} · ${fmt(sel)}`;
        if ($('#repeatActionMeta')) {
          const rangeTxt = rule ? `起点 ${rule.startDate}${rule.endDate ? ` ～ ${rule.endDate}` : ' · 长期重复'}` : '';
          $('#repeatActionMeta').textContent = `${rangeTxt}${rangeTxt ? ' · ' : ''}已累计 ${doneN} 天历史完成足迹。若仅想以后不再重复，建议选第二项以保留历史。`;
        }
        $('#repeatActionModal').classList.add('show');
      } else {
        T[fmt(sel)] = (T[fmt(sel)] || []).filter(x => x.id !== t.id);
        S.s('tasks', T); renderCal(); renderTasks();
      }
    };
    e.appendChild(row);
  });

  delayedHere.forEach(r => {
    const note = document.createElement('div');
    note.className = 'task-delayed-note';
    const cnt = (r.delayDates || []).length;
    note.innerHTML = `<div class="task-delayed-txt"><span>已顺延：<b>${esc(r.text)}</b></span><small>累计延期 ${cnt} 天 · 无惩罚</small></div><button class="btn sm ghost" type="button">详情 / 撤销</button>`;
    note.querySelector('button').onclick = () => openTaskDelayModal(r.id, sel);
    e.appendChild(note);
  });
}

function renderDeadlines() {
  const e = $('#deadlineGoals'); if (!e) return;
  const arr = [...DG].sort((a, b) => (!!a.done - !!b.done) || String(a.dueDate).localeCompare(String(b.dueDate)));
  const pend = arr.filter(x => !x.done).length;
  const statEl = $('#deadlineStat');
  if (statEl) {
    statEl.textContent = `· ${arr.length} 项`;
    statEl.title = pend ? `${pend} 项未完成` : '暂无待办';
  }
  e.innerHTML = '';
  if (!arr.length) { e.innerHTML = '<div class="empty-box">暂无期限事项（比赛、作品集等可记在这里）。</div>'; return; }

  arr.forEach(g => {
    const n = dayDiff(parse(g.dueDate), todayDate());
    const stText = g.done ? '已完成' : n > 0 ? `剩 ${n} 天` : n === 0 ? '今日截止' : `逾期 ${Math.abs(n)} 天`;
    const stCls = g.done ? 'low' : n <= 0 ? 'high' : n <= 7 ? 'medium' : 'info';
    const row = document.createElement('div');
    row.className = 'task' + (g.done ? ' done' : '');
    row.innerHTML = `<input type="checkbox" ${g.done ? 'checked' : ''}><div class="txt"><div>${esc(g.text)}</div><div class="meta"><span class="meta-tag">${esc(g.dueDate)}</span><span class="meta-tag ${stCls}">${stText}</span></div></div><button class="x" type="button" aria-label="删除">${ico('x', 'ico-sm')}</button>`;
    row.querySelector('input').onchange = ev => { g.done = ev.target.checked; g.completedAt = g.done ? isoNow() : ''; S.s('deadlineGoals', DG); renderDeadlines(); renderCal(); };
    row.querySelector('.x').onclick = () => { if (confirm(`删除「${g.text}」？`)) { DG = DG.filter(x => x.id !== g.id); S.s('deadlineGoals', DG); renderDeadlines(); renderCal(); } };
    e.appendChild(row);
  });
}

function renderGoals() {
  const wk = weekKey(sel), mk = monthKey(sel);
  $('#weekLabel').textContent = `本周 (${wk})`;
  $('#monthLabel').textContent = `本月 (${mk})`;
  const wArr = WG[wk] || [], mArr = MG[mk] || [];
  $('#goalCollapseStat').textContent = `${wArr.length + mArr.length} 项`;
  const draw = (el, obj, key, sk) => {
    const box = $(el), list = obj[key] || [];
    box.innerHTML = list.length ? '' : '<div class="small py-4">暂无目标</div>';
    list.forEach((g, i) => {
      const r = document.createElement('div'); r.className = 'task' + (g.done ? ' done' : '');
      r.innerHTML = `<input type="checkbox" ${g.done ? 'checked' : ''}><div class="txt">${esc(g.text)}</div><button class="x" type="button" aria-label="删除">${ico('x', 'ico-sm')}</button>`;
      r.querySelector('input').onchange = ev => { g.done = ev.target.checked; S.s(sk, obj); renderGoals(); };
      r.querySelector('.x').onclick = () => { list.splice(i, 1); obj[key] = list; S.s(sk, obj); renderGoals(); };
      box.appendChild(r);
    });
  };
  draw('#weekGoals', WG, wk, 'weekGoals');
  draw('#monthGoals', MG, mk, 'monthGoals');
}

function nativeHaptic(kind = 'tick') {
  try { window.SuiwindNative?.haptic?.(String(kind)); } catch {}
}

function getEveningGuardCfg() {
  return rawGet('eveningGuard', { enabled: true, time: '22:30' });
}

function pushCalendarWidgetSnapshot() {
  if (!window.SuiwindNative?.updateWidgetSnapshot) return;
  try {
    const td = todayDate(), tk = fmt(td), li = lunar(td);
    const todayTasks = allTasksFor(td);
    const pending = todayTasks.filter(x => !x.done);
    const sched = scheduleFor(td);
    const bp = bjParts(new Date());
    const nowHHMM = bp ? `${bp.hour}:${bp.minute}` : '00:00';
    const nextCourse = sched.find(c => (c.end || '23:59') > nowHHMM) || null;
    // Count reflection streak
    let streak = 0;
    const d = new Date(td.getFullYear(), td.getMonth(), td.getDate(), 12);
    if (!(R[fmt(d)] && reflectHas(R[fmt(d)]))) d.setDate(d.getDate() - 1);
    while (R[fmt(d)] && reflectHas(R[fmt(d)])) { streak++; d.setDate(d.getDate() - 1); }
    // Nearest upcoming deadline or anniversary
    let nextEvent = '';
    const upEvents = [];
    (DG || []).filter(g => !g.done && dateOk(g.dueDate)).forEach(g => {
      const diff = dayDiff(parse(g.dueDate), td);
      if (diff >= 0 && diff <= 30) upEvents.push({ diff, label: `${g.text} · ${diff === 0 ? '今天截止' : '剩' + diff + '天'}` });
    });
    (A || []).forEach(a => {
      const target = nextAnnivDate(a);
      if (target) {
        const diff = dayDiff(parse(target), td);
        if (diff >= 0 && diff <= 30) upEvents.push({ diff, label: `${a.name} · ${diff === 0 ? '就是今天' : diff + '天后'}` });
      }
    });
    upEvents.sort((x, y) => x.diff - y.diff);
    if (upEvents.length) nextEvent = upEvents[0].label;

    const snap = {
      dateLabel: `${td.getMonth() + 1}月${td.getDate()}日 周${wd(td)}`,
      lunarText: `农历${li.fullText}${li.term ? ' · ' + li.term : ''}`,
      streakDays: streak,
      reflectedToday: !!(R[tk] && reflectHas(R[tk])),
      nextClass: nextCourse ? `${nextCourse.start} ${nextCourse.name}${nextCourse.room ? ' · ' + nextCourse.room : ''}` : '',
      pendingCount: pending.length,
      totalCount: todayTasks.length,
      pendingTasks: pending.slice(0, 4).map(t => ({ text: t.text, priority: t.priority || 'medium', reminder: t.reminder || '' })),
      nextEvent,
      updatedAt: isoNow()
    };
    window.SuiwindNative.updateWidgetSnapshot(JSON.stringify(snap));
  } catch {}
}

function syncNativeReminders() {
  if (!window.SuiwindNative?.syncReminders) return;
  try {
    const td = todayDate();
    const nowMs = Date.now();
    const alarms = [];
    for (let offset = 0; offset <= 1; offset++) {
      const d = new Date(td.getFullYear(), td.getMonth(), td.getDate() + offset, 12);
      const dk = fmt(d);
      const tasks = allTasksFor(d);
      tasks.forEach(t => {
        if (t.done || !t.reminder || !/^\d{2}:\d{2}$/.test(t.reminder)) return;
        const ts = Date.parse(`${dk}T${t.reminder}:00+08:00`);
        if (Number.isFinite(ts) && ts > nowMs + 10000) {
          alarms.push({
            id: `task_${dk}_${t.id}`,
            title: '苏伊温德日历 · 待办提醒',
            body: `${t.reminder}  ${t.text}`,
            triggerAtMillis: ts,
            target: 'add_task'
          });
        }
      });
    }
    const guard = getEveningGuardCfg();
    if (guard.enabled && /^\d{2}:\d{2}$/.test(guard.time || '')) {
      const tk = fmt(td);
      const todayDone = !!(R[tk] && reflectHas(R[tk]));
      const startOff = todayDone ? 1 : 0;
      for (let off = startOff; off <= 1; off++) {
        const d = new Date(td.getFullYear(), td.getMonth(), td.getDate() + off, 12);
        const dk = fmt(d);
        const ts = Date.parse(`${dk}T${guard.time}:00+08:00`);
        if (Number.isFinite(ts) && ts > nowMs + 10000) {
          alarms.push({
            id: `reflect_guard_${dk}`,
            title: '晚间复盘守护 · 续上连续天数',
            body: '花 2 分钟写下今日三问，温柔收尾这一天。',
            triggerAtMillis: ts,
            target: 'reflect'
          });
        }
      }
    }
    window.SuiwindNative.syncReminders(JSON.stringify(alarms));
  } catch {}
}

function renderYesterdayRelay() {
  const box = $('#yesterdayRelayBox');
  if (!box) return;
  if (!same(sel, todayDate())) { box.hidden = true; box.innerHTML = ''; return; }
  const yKey = addDaysKey(todayKey(), -1);
  const yRef = R[yKey];
  const q3 = (yRef?.q3 || '').trim();
  if (!q3) { box.hidden = true; box.innerHTML = ''; return; }
  const done = !!yRef.q3Done;
  box.hidden = false;
  box.className = 'relay-card' + (done ? ' is-done' : '');
  box.innerHTML = `
    <div class="relay-head">
      <span class="relay-tag">${ico('sparkles', 'ico-sm')}<span>昨晚留给今天的小改进</span></span>
      <span class="small">${yKey.slice(5)} Q3</span>
    </div>
    <p class="relay-text">${esc(q3)}</p>
    <div class="relay-actions">
      <button type="button" class="btn sm ${done ? 'ghost' : 'primary'}" id="relayDoneBtn">${done ? '已完成（点此撤销）' : '✓ 今天做到了'}</button>
      ${!done ? '<button type="button" class="btn sm soft" id="relayToTaskBtn">转成今日待办</button>' : ''}
    </div>`;
  $('#relayDoneBtn').onclick = () => {
    R[yKey] = { ...(R[yKey] || {}), q3Done: !done, updatedAt: isoNow() };
    S.s('reflections', R);
    nativeHaptic(!done ? 'confirm' : 'tick');
    renderYesterdayRelay();
    toast(!done ? '太棒了，昨晚定下的小改进今天兑现啦！' : '已撤销完成状态', !done);
  };
  const toTaskBtn = $('#relayToTaskBtn');
  if (toTaskBtn) {
    toTaskBtn.onclick = () => {
      const tk = todayKey();
      T[tk] = T[tk] || [];
      if (!T[tk].some(x => x.text === q3)) {
        T[tk].push({ id: uuid(), text: q3, priority: 'high', reminder: '', repeat: 'none', done: false });
        S.s('tasks', T);
        nativeHaptic('confirm');
        renderCal();
        renderTasks();
        toast('已加入今日高优待办', true);
      } else {
        toast('今日待办里已经有这条啦');
      }
    };
  }
}

function renderReflectEnergyUI(energyVal = '') {
  document.querySelectorAll('#reflectEnergyBar .energy-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.energy === energyVal);
  });
}

const reflectHas = r => [r?.q1, r?.q2, r?.q3].some(x => (x || '').trim());
const reflectDone = r => reflectHas(r) && !r.confirmRequired;
function renderReflectState(r = R[fmt(sel)] || {}) {
  const has = reflectHas(r), done = reflectDone(r);
  $('#saved').innerHTML = done ? `${ico('check', 'ico-sm')} 已完成` : has ? '草稿' : '';
  $('#completeReflection').innerHTML = done ? `${ico('check', 'ico-sm')} 今日复盘已完成` : '完成今日复盘';
  $('#reflectionFeedback').textContent = done ? '已保存，计入连续复盘' : '输入时自动保存草稿';
  $('#sideReflectBadge').innerHTML = done ? ico('check', 'ico-sm') : (has ? '•' : '');
  renderReflectEnergyUI(r.energy || '');
}
let reflectTimer = null;
function saveDraftR() {
  const k = fmt(sel);
  clearTimeout(reflectTimer);
  $('#saved').textContent = '保存中…';
  reflectTimer = setTimeout(() => {
    R[k] = { ...(R[k] || {}), q1: $('#q1').value, q2: $('#q2').value, q3: $('#q3').value, updatedAt: isoNow(), confirmRequired: true };
    S.s('reflections', R, { typing: true }); renderStreak(); renderCal(); pushCalendarWidgetSnapshot(); syncNativeReminders(); if (fmt(sel) === k) renderReflectState(R[k]);
  }, 280);
}
function finishR() {
  clearTimeout(reflectTimer);
  const k = fmt(sel), q1 = $('#q1').value, q2 = $('#q2').value, q3 = $('#q3').value;
  if (![q1, q2, q3].some(x => x.trim())) { toast('先写一点再完成吧'); return; }
  const st = isoNow();
  R[k] = { ...(R[k] || {}), q1, q2, q3, updatedAt: st, completedAt: st, confirmRequired: false };
  S.s('reflections', R); nativeHaptic('confirm'); renderReflectState(R[k]); renderStreak(); renderCal(); pushCalendarWidgetSnapshot(); syncNativeReminders(); toast('今日复盘已完成', true);
}

function renderStreak() {
  let n = 0;
  const td = todayDate(), d = new Date(td.getFullYear(), td.getMonth(), td.getDate(), 12);
  const todayDone = !!(R[fmt(d)] && reflectHas(R[fmt(d)]));
  if (!todayDone) d.setDate(d.getDate() - 1);
  while (true) {
    const r = R[fmt(d)];
    if (r && reflectHas(r)) { n++; d.setDate(d.getDate() - 1); } else break;
  }
  const pill = $('#streakPill');
  if (!pill) return;
  pill.textContent = `连续复盘 ${n} 天`;
  pill.title = (!todayDone && n > 0)
    ? `截至昨日已连续复盘 ${n} 天，今晚复盘后将记为 ${n + 1} 天`
    : (todayDone ? `今日已完成复盘，当前连续 ${n} 天` : '开始记录每日复盘，累计连续天数');
}

function renderNextTerm() {
  const td = todayDate(), t = nextSolarTerm(td);
  if (!t) return;
  const n = dayDiff(t.date, td);
  $('#nextTermPill').textContent = n === 0 ? `今日 · ${t.name}` : `${t.name} · ${n}天后`;
}

function renderSide() {
  const k = fmt(sel), li = lunar(sel), h = H[k], r = R[k] || {}, wk = schoolWeekNum(sel), diff = dayDiff(sel, todayDate());
  $('#dateTitle').innerHTML = `<span class="hero-day">${sel.getDate()}</span><span class="hero-meta">${sel.getMonth() + 1}月 · 周${wd(sel)}</span>`;
  const dist = $('#dateDistance');
  dist.textContent = diff === 0 ? '今天' : diff > 0 ? `${diff} 天后` : `${Math.abs(diff)} 天前`;
  dist.className = `date-distance ${diff === 0 ? 'today' : diff > 0 ? 'future' : 'past'}`;
  $('#dateSub').textContent = [`农历${li.fullText}`, wk ? `校历第${wk}周` : '', li.term, ...li.fest, h?.name].filter(Boolean).join(' · ');

  const evEl = $('#dateEventsLine');
  if (evEl) {
    const tags = [];
    annivOn(sel).forEach(a => {
      const tip = a.calendar === 'lunar' ? ` title="农历${esc(lunarLabel(a.lunarMonth, a.lunarDay, a.lunarLeap, a.repeat ? 0 : a.lunarYear))}"` : '';
      tags.push(`<span class="hero-event-tag seal"${tip}>${ico('heart', 'ico-sm')}${esc(a.name)}</span>`);
    });
    deadlineOn(sel).forEach(g => tags.push(`<span class="hero-event-tag ochre">${ico('bell', 'ico-sm')}截止 · ${esc(g.text)}</span>`));
    countdownsOn(sel).forEach(c => tags.push(`<span class="hero-event-tag accent">${ico('calendar', 'ico-sm')}${esc(c.title)}</span>`));
    evEl.innerHTML = tags.join('');
  }
  if (!$('#deadlineInput').value.trim()) $('#deadlineDate').value = k;
  if ($('#repeatStart') && ($('#repeatEndWrap')?.hidden || !$('#repeatStart').value)) $('#repeatStart').value = k;

  renderTodayFocus();
  renderYesterdayRelay();
  renderSchedule();
  renderTasks();
  renderDeadlines();
  renderGoals();
  ['q1', 'q2', 'q3'].forEach(id => { $('#' + id).value = r[id] || ''; });
  renderReflectState(r);
  pushCalendarWidgetSnapshot();
  syncNativeReminders();
}

function setSideTab(tab) {
  activeSideTab = tab;
  document.querySelectorAll('[data-side-tab]').forEach(b => {
    const on = b.dataset.sideTab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $('#sidePaneSchedule').classList.toggle('active', tab === 'schedule');
  $('#sidePaneTasks').classList.toggle('active', tab === 'tasks');
  $('#sidePaneReflect').classList.toggle('active', tab === 'reflect');
}

/* ===== 此间纪元极简列表模式 4 标签渲染（与此间纪元共享底层数据） ===== */
function renderLearningSummary() {
  if (!$('#learnEnglishMetric')) return;
  const derived = window.SuiwindRPG ? window.SuiwindRPG.getDerived() : { enMinutesTotal: 0, enMinutesToday: 0, bestCet4Converted: 0 };
  $('#learnEnglishMetric').innerHTML = `${derived.enMinutesTotal}<small>分钟</small>`;
  $('#learnEnglishBar').style.width = `${pct(derived.enMinutesTotal, 2400)}%`;
  $('#learnEnglishNote').textContent = `今日 ${derived.enMinutesToday} 分钟${derived.bestCet4Converted ? ` · 折算 ${derived.bestCet4Converted} 分` : ''}`;

  const finTotal = (D.FINANCE_EXEC_ORDER || []).length;
  const mathTotal = (D.MATH_PLAN || []).length;
  const f = doneCount(LS.finance.completions), m = doneCount(LS.math.completions);
  $('#learnFinanceMetric').innerHTML = `${f}<small>/${finTotal}</small>`;
  $('#learnFinanceBar').style.width = `${pct(f, finTotal)}%`;
  $('#learnFinanceNote').textContent = finTotal ? (nextFinDay() ? `下一项：原 Day ${nextFinDay()}` : '已全部完成') : '导入专属档案后解锁';

  $('#learnMathMetric').innerHTML = `${m}<small>/${mathTotal}</small>`;
  $('#learnMathBar').style.width = `${pct(m, mathTotal)}%`;
  $('#learnMathNote').textContent = mathTotal ? (nextMathDay() ? `下一项：Day ${nextMathDay()}` : '已全部完成') : '导入专属档案后解锁';
}

function openLearning(tab = 'today') {
  if (!$('#learningModal')) return;
  if (['today', 'timer', 'subjects', 'exams'].includes(tab)) activeLearningTab = tab;
  $('#learningModal')?.classList.add('show');
  renderLearningSummary();
  renderLearningPanel();
  if (window.SuiwindRPG) window.SuiwindRPG.openModal(tab);
}

function renderLearningPanel() {
  document.querySelectorAll('[data-learning-tab]').forEach(b => b.classList.toggle('active', b.dataset.learningTab === activeLearningTab));
  if (activeLearningTab === 'today') renderLearnToday();
  else if (activeLearningTab === 'timer') renderLearnTimer();
  else if (activeLearningTab === 'subjects') renderLearnSubjects();
  else renderLearnExams();
}

function renderLearnToday() {
  const k = todayKey(), busy = !!LS.busyDates[k];
  const fd = nextFinDay(), md = nextMathDay();
  const doneList = completionsOn(k);
  const rpg = window.SuiwindRPG;
  const sat = rpg ? rpg.isSaturday() : (todayDate().getDay() === 6);
  const dm = rpg ? rpg.getTodayDailyMonster() : null;

  const items = [];
  if (sat) {
    items.push({ title: '🌿 周六休整结界 · 法定全休日', meta: '周六绝不刷日常英语小怪，安心放空休息（主动记录照常发奖）', act: 'en20', btn: '+记20分英语' });
  } else if (dm && !dm.slain) {
    items.push({ title: `每日英语小怪 · ${dm.name}`, meta: '背词/听力/阅读后一键斩杀领经验与喵币', act: 'daily_en', btn: '斩杀' });
  } else {
    items.push({ title: '英语自由时长累加', meta: '按分钟累计语感敏捷，不再使用固定 0/40 死板清单', act: 'en20', btn: '+20分钟' });
  }
  if (!busy && fd) items.push({ title: `财经综合 · 原 Day ${fd} · ${finItem(fd)?.title || ''}`, meta: `${finItem(fd)?.subject || ''} · ${finItem(fd)?.target || ''}`, act: 'fin', btn: '完成' });
  if (!busy && md) items.push({ title: `高等数学 · Day ${md}`, meta: `${mathItem(md)?.lectures?.length || 0} 节视频 · 约 ${secHuman(mathDur(mathItem(md)))}`, act: 'math', btn: '完成' });

  $('#learningPanel').innerHTML = `
    <div class="card-box">
      <div class="row-spread">
        <div>
          <h4>今日推进队列 · ${k}</h4>
          <div class="small">${busy ? '今日已开启缓冲模式，不强推财经与高数新进度。' : '与此间纪元实时共享同一套进度与防重复发奖流水。'}</div>
        </div>
        <button class="btn sm ${busy ? 'soft' : 'danger'}" id="toggleBusyBtn" type="button">${busy ? '恢复正常' : '今天很忙（缓冲）'}</button>
      </div>
      ${items.length ? items.map(it => `
        <div class="queue-item">
          <div><b>${esc(it.title)}</b><small>${esc(it.meta)}</small></div>
          <button class="btn sm primary" type="button" data-qact="${it.act}">${esc(it.btn || '完成')}</button>
        </div>`).join('') : '<div class="empty-box mt-10">今天的核心队列已全部推进完成。</div>'}
    </div>
    <div class="card-box">
      <div class="row-spread">
        <h4>今日已完成记录</h4>
        <span class="small">今日专注 ${secHuman(todayStudySec())}</span>
      </div>
      ${doneList.length ? doneList.map(x => `<div class="small py-5">${ico('check', 'ico-sm')} ${esc(x)}</div>`).join('') : '<div class="small mt-6">今天尚未记录学习项。</div>'}
    </div>`;

  $('#toggleBusyBtn').onclick = () => {
    if (LS.busyDates[k]) delete LS.busyDates[k];
    else LS.busyDates[k] = { reason: '今日缓冲', createdAt: isoNow() };
    S.s('learningState', LS); renderLearnToday(); renderTodayFocus(); renderCal();
  };
  document.querySelectorAll('[data-qact]').forEach(b => {
    b.onclick = () => {
      const a = b.dataset.qact;
      if (a === 'daily_en' && rpg) { rpg.slayDailyMonster(); renderLearningSummary(); renderLearnToday(); renderTodayFocus(); renderCal(); return; }
      if (a === 'en20' && rpg) { rpg.logEnglishMinutes(20, '极简模式快捷累计'); renderLearnToday(); return; }
      if (a === 'fin' && fd) markLearning(LS.finance.completions, fd, true);
      else if (a === 'math' && md) markLearning(LS.math.completions, md, true);
      toast('已标记完成', true);
    };
  });
}

function renderLearnTimer() {
  const a = LS.studyTimer.active;
  const recent = [...(LS.studyTimer.sessions || [])].sort((x, y) => String(y.recordedAt || y.endAt || '').localeCompare(String(x.recordedAt || x.endAt || ''))).slice(0, 12);

  $('#learningPanel').innerHTML = `
    <div class="timer-box">
      <div class="small">今日累计 ${secHuman(todayStudySec())} · 本周累计 ${secHuman(weekStudySec())}</div>
      <div class="timer-clock" id="liveTimerClock">${a ? clockStr(Math.max(0, (a.energy === 'low' ? 25 : 50) * 60 - curPhaseSec())) : '50:00'}</div>
      <div class="small" id="liveTimerPhase">${a ? `${esc(a.subject)} · 专注中` : '选择科目后开始，默认 50 分钟标准 / 25 分钟轻负荷'}</div>
      ${a ? `<div class="timer-controls"><button class="btn danger" id="finishStudyBtn" type="button">结束并保存</button></div>`
      : `<div class="timer-grid">
          <select id="studySubject">${(D.STUDY_SUBJECTS || ['综合']).map(s => `<option>${s}</option>`).join('')}</select>
          <select id="studyMode"><option value="normal">标准 · 50分</option><option value="low">轻负荷 · 25分</option></select>
          <input id="studyNote" type="text" placeholder="本轮专注内容（可选）">
          <button class="btn primary" id="startStudyBtn" type="button">开始专注</button>
        </div>`}
    </div>
    <div class="card-box">
      <h4>漏记补录</h4>
      <div class="timer-grid">
        <select id="manSubject">${(D.STUDY_SUBJECTS || ['综合']).map(s => `<option>${s}</option>`).join('')}</select>
        <input id="manDate" type="date" value="${todayKey()}">
        <input id="manMin" type="number" min="1" max="600" placeholder="分钟数">
        <button class="btn sm soft" id="manAddBtn" type="button">补记</button>
      </div>
    </div>
    <div class="card-box">
      <h4>最近专注记录</h4>
      ${recent.length ? recent.map(x => `
        <div class="log-row">
          <b>${esc(x.subject)}</b>
          <span>${secHuman(x.focusSeconds)}</span>
          <span class="small">${x.manual ? esc(sessionDate(x)) + ' 补记' : bjDateTime(x.startAt)}${x.note ? ' · ' + esc(x.note) : ''}</span>
          <button class="x" type="button" data-del-sess="${x.id}" aria-label="删除">${ico('x', 'ico-sm')}</button>
        </div>`).join('') : '<div class="small">暂无专注记录。</div>'}
    </div>`;

  if ($('#startStudyBtn')) $('#startStudyBtn').onclick = () => startStudy($('#studySubject').value, $('#studyMode').value, $('#studyNote').value);
  if ($('#finishStudyBtn')) $('#finishStudyBtn').onclick = finishStudy;
  $('#manAddBtn').onclick = () => {
    const min = Math.round(Number($('#manMin').value));
    const dk = $('#manDate').value;
    if (!dateOk(dk) || !min || min <= 0 || min > 600) { alert('请填写有效的日期与分钟数（1-600）。'); return; }
    const sub = $('#manSubject').value;
    const sess = {
      id: 'manual-' + uuid(), manual: true, dateKey: dk, subject: sub, energy: 'normal',
      timeClass: ['英语', '财经', '高数'].includes(sub) ? 'CORE-DEEP' : 'OTHER-ACADEMIC',
      startAt: isoNow(), endAt: isoNow(), focusSeconds: min * 60, breakSeconds: 0, recordedAt: isoNow()
    };
    LS.studyTimer.sessions.push(sess);
    if (window.SuiwindRPG) window.SuiwindRPG.recordFocusSessionTx(sess);
    S.s('learningState', LS); toast(`已补记 ${sub} ${min} 分钟`, true); renderLearningSummary(); renderLearnTimer(); renderTodayFocus(); renderCal();
  };
  document.querySelectorAll('[data-del-sess]').forEach(b => {
    b.onclick = () => {
      if (!confirm('删除这条专注记录？（关联的 RPG 经验与货币将同步回滚）')) return;
      const id = b.dataset.delSess;
      LS.studyTimer.sessions = LS.studyTimer.sessions.filter(x => x.id !== id);
      LS.studyTimer.deletedSessionIds = [...new Set([...(LS.studyTimer.deletedSessionIds || []), id])];
      if (window.SuiwindRPG) window.SuiwindRPG.revokeFocusSessionTx(id);
      S.s('learningState', LS); renderLearningSummary(); renderLearnTimer(); renderTodayFocus(); renderCal();
    };
  });
  timerTick();
}

function renderBurndownSvg(total, map, startStr, targetStr) {
  const today = todayKey();
  const dates = Object.values(map || {}).map(entryDate).filter(dateOk).sort();
  const start = startStr || dates[0] || today;
  const end = (targetStr && targetStr > today) ? targetStr : addDaysKey(today, 14);
  const span = Math.max(7, Math.min(365, dayDiff(parse(end), parse(start))));
  const counts = {};
  dates.forEach(k => { if (k >= start && k <= today) counts[k] = (counts[k] || 0) + 1; });
  let rem = total;
  const pts = [{ d: start, r: total }];
  Object.keys(counts).sort().forEach(k => { rem = Math.max(0, rem - counts[k]); pts.push({ d: k, r: rem }); });
  if (pts[pts.length - 1].d !== today) pts.push({ d: today, r: Math.max(0, total - dates.length) });

  const W = 680, Hh = 200, L = 40, Rr = 22, Tt = 18, B = 28, pw = W - L - Rr, ph = Hh - Tt - B;
  const x = k => L + Math.max(0, Math.min(span, dayDiff(parse(k), parse(start)))) / span * pw;
  const y = v => Tt + (1 - Math.max(0, Math.min(total, v)) / Math.max(1, total)) * ph;
  const coords = pts.map(p => ({ px: x(p.d), py: y(p.r), r: p.r }));
  const poly = coords.map(c => `${c.px.toFixed(1)},${c.py.toFixed(1)}`).join(' ');
  const firstC = coords[0], lastC = coords[coords.length - 1];
  const baseY = (Hh - B).toFixed(1);
  const areaD = `M ${firstC.px.toFixed(1)},${firstC.py.toFixed(1)} ` + coords.slice(1).map(c => `L ${c.px.toFixed(1)},${c.py.toFixed(1)}`).join(' ') + ` L ${lastC.px.toFixed(1)},${baseY} L ${firstC.px.toFixed(1)},${baseY} Z`;

  const gridYs = [0.25, 0.5, 0.75, 1].map(ratio => {
    const val = Math.round(total * ratio);
    const yy = y(val).toFixed(1);
    return `<line x1="${L}" y1="${yy}" x2="${W - Rr}" y2="${yy}"/><text x="${L - 7}" y="${Number(yy) + 3.5}" text-anchor="end">${val}</text>`;
  }).join('');

  const idealLine = (targetStr && targetStr > start) ? `<line class="ideal" x1="${x(start).toFixed(1)}" y1="${y(total).toFixed(1)}" x2="${x(targetStr).toFixed(1)}" y2="${baseY}"/>` : '';
  const tx = x(today).toFixed(1);
  const labelAnchor = lastC.px > W - 96 ? 'end' : 'start';
  const labelX = lastC.px > W - 96 ? (lastC.px - 8).toFixed(1) : (lastC.px + 8).toFixed(1);

  return `<svg class="burndown-svg burn" viewBox="0 0 ${W} ${Hh}">
    <defs>
      <linearGradient id="burnFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <g class="grid">${gridYs}</g>
    <line class="axis" x1="${L}" y1="${baseY}" x2="${W - Rr}" y2="${baseY}"/>
    <line class="today-line" x1="${tx}" y1="${Tt}" x2="${tx}" y2="${baseY}"/>
    ${idealLine}
    <path class="area" d="${areaD}"/>
    <polyline class="actual" pathLength="1" points="${poly}"/>
    <circle class="end-dot" cx="${lastC.px.toFixed(1)}" cy="${lastC.py.toFixed(1)}" r="3.5"/>
    <text class="end-label" x="${labelX}" y="${(lastC.py - 8).toFixed(1)}" text-anchor="${labelAnchor}">剩余 ${lastC.r}</text>
    <text x="${L - 7}" y="${Number(baseY) + 3}" text-anchor="end">0</text>
    <text x="${L}" y="${Hh - 8}">${start.slice(5)}</text>
    <text class="today-label" x="${tx}" y="${Hh - 8}" text-anchor="middle">今日</text>
    <text x="${W - Rr}" y="${Hh - 8}" text-anchor="end">${end.slice(5)}</text>
  </svg>`;
}

function renderLearnSubjects() {
  let content = '';
  if (activeSubjectSub === 'english') {
    const rpg = window.SuiwindRPG;
    const derived = rpg ? rpg.getDerived() : { enMinutesTotal: 0, enMinutesToday: 0, bestCet4Raw: 0, bestCet4Converted: 0 };
    const rpgSt = rpg ? rpg.getState() : { cet4Scores: {} };
    const slots = [
      { id: '2027-06', label: '首战 2027.06' },
      { id: '2027-12', label: '二刷 2027.12' },
      { id: '2028-06', label: '三刷 2028.06' },
      { id: '2028-12', label: '收官 2028.12' }
    ];
    content = `
      <div class="card-box">
        <div class="row-spread">
          <h4>英语时长自由累计（共 ${derived.enMinutesTotal} 分钟 · 约 ${(derived.enMinutesTotal / 60).toFixed(1)} 小时）</h4>
          <span class="small">今日已累计 ${derived.enMinutesToday} 分钟</span>
        </div>
        <div class="small mt-4">已移除旧版 0/40 固定死板清单，改为自由累计分钟数 + 每日英语怪 + CET-4 刷分折算。</div>
        <div class="composer-row mt-10">
          <input id="classicEnMinInput" type="number" min="1" max="600" placeholder="输入本次英语学习分钟数（如 25）">
          <input id="classicEnNoteInput" type="text" placeholder="内容备注（如：阅读训练 / 单词复盘）">
          <button class="btn sm primary" id="classicAddEnBtn" type="button">计入时长</button>
        </div>
      </div>
      <div class="card-box">
        <div class="row-spread">
          <h4>阶段测验刷分记录</h4>
          <span class="small">历史最高：<b>${derived.bestCet4Raw || '—'}</b> 分 → 折算 <b>${derived.bestCet4Converted || '—'}</b> / 120 分</span>
        </div>
        <div class="grid-2 mt-10">
          ${slots.map(s => {
            const val = rpgSt.cet4Scores?.[s.id] ?? '';
            const conv = val !== '' && Number(val) > 0 ? +(Math.min(710, Number(val)) * 0.17).toFixed(1) : '—';
            return `<div class="card-box mb-0">
              <label class="small"><b>${s.label}</b> · 折算 ${conv} 分</label>
              <input class="mt-4" type="number" min="0" max="710" placeholder="输入原始分 (0-710)" value="${esc(val)}" data-classic-cet4="${s.id}">
            </div>`;
          }).join('')}
        </div>
      </div>`;
  } else if (activeSubjectSub === 'finance') {
    const finOrder = D.FINANCE_EXEC_ORDER || [];
    const f = doneCount(LS.finance.completions);
    const rows = finOrder.map((d, idx) => {
      const x = finItem(d), v = LS.finance.completions[String(d)], done = !!v;
      return `<label class="check-row ${done ? 'done' : ''}"><input type="checkbox" data-m="fin" data-id="${d}" ${done ? 'checked' : ''}><div><div class="check-title">${idx + 1}. ${esc(x?.subject || '')} · ${esc(x?.title || 'Day ' + d)}</div><div class="check-meta">原 Day ${d} · ${esc(x?.target || '')}</div></div><span class="small">${done ? entryDate(v) : ''}</span></label>`;
    }).join('');
    content = finOrder.length ? `
      <div class="card-box">
        <div class="row-spread"><h4>财经综合燃尽图（${f}/${finOrder.length}）</h4><span class="small">按序闭环推进</span></div>
        ${renderBurndownSvg(finOrder.length, LS.finance.completions, D.LEARNING_CONFIG?.resumeDate || '', LS.burndown.targets.finance || '')}
      </div>
      <div class="card-box"><h4>${finOrder.length} 天执行队列</h4><div class="check-list">${rows}</div></div>`
      : '<div class="card-box"><div class="small">尚未载入个人课程大纲，导入专属档案后自动解锁。</div></div>';
  } else {
    const mathPlan = D.MATH_PLAN || [];
    const m = doneCount(LS.math.completions);
    const rows = mathPlan.map(item => {
      const v = LS.math.completions[String(item.day)], done = !!v;
      const first = item.lectures[0]?.title.replace(/^第\d+讲-/, '') || '课程';
      return `<label class="check-row ${done ? 'done' : ''}"><input type="checkbox" data-m="math" data-id="${item.day}" ${done ? 'checked' : ''}><div><div class="check-title">Day ${item.day} · ${esc(first)}</div><div class="check-meta">${item.lectures.length} 节视频 · 约 ${secHuman(mathDur(item))}</div></div><span class="small">${done ? entryDate(v) : ''}</span></label>`;
    }).join('');
    content = mathPlan.length ? `
      <div class="card-box">
        <div class="row-spread"><h4>高等数学燃尽图（${m}/${mathPlan.length}）</h4><span class="small">剩余 ${Math.max(0, mathPlan.length - m)} 天</span></div>
        ${renderBurndownSvg(mathPlan.length, LS.math.completions, D.LEARNING_CONFIG?.resumeDate || '', LS.burndown.targets.math || '')}
      </div>
      <div class="card-box"><h4>${mathPlan.length} 天基础队列</h4><div class="check-list">${rows}</div></div>`
      : '<div class="card-box"><div class="small">尚未载入个人课程大纲，导入专属档案后自动解锁。</div></div>';
  }

  $('#learningPanel').innerHTML = `
    <div class="sub-tabs">
      <button class="btn sm ${activeSubjectSub === 'english' ? 'active' : ''}" data-sub="english" type="button">英语（时长+CET4）</button>
      <button class="btn sm ${activeSubjectSub === 'finance' ? 'active' : ''}" data-sub="finance" type="button">财经综合</button>
      <button class="btn sm ${activeSubjectSub === 'math' ? 'active' : ''}" data-sub="math" type="button">高等数学</button>
    </div>${content}`;

  document.querySelectorAll('[data-sub]').forEach(b => { b.onclick = () => { activeSubjectSub = b.dataset.sub; renderLearnSubjects(); }; });
  if ($('#classicAddEnBtn')) {
    $('#classicAddEnBtn').onclick = () => {
      const m = Math.round(Number($('#classicEnMinInput').value));
      const note = $('#classicEnNoteInput').value.trim();
      if (!m || m <= 0 || m > 600) { alert('请输入 1–600 之间的有效分钟数'); return; }
      window.SuiwindRPG?.logEnglishMinutes(m, note || '极简列表录入');
      renderLearningSummary();
      renderLearnSubjects();
    };
  }
  document.querySelectorAll('[data-classic-cet4]').forEach(inp => {
    inp.onchange = () => {
      window.SuiwindRPG?.setCet4Score(inp.dataset.classicCet4, inp.value.trim());
      renderLearningSummary();
      renderLearnSubjects();
    };
  });
  document.querySelectorAll('[data-m]').forEach(el => {
    el.onchange = ev => {
      const map = el.dataset.m === 'fin' ? LS.finance.completions : LS.math.completions;
      markLearning(map, el.dataset.id, ev.target.checked);
    };
  });
}

function renderLearnExams() {
  const list = [...(LS.countdowns || [])].sort((a, b) => a.date.localeCompare(b.date));
  const edit = editingCountdownId ? list.find(x => x.id === editingCountdownId) : null;
  const themeYears = Object.keys(D.ROADMAP_THEMES || {}).map(Number).filter(Boolean);
  const cdYears = list.map(x => Number(String(x.date || '').slice(0, 4))).filter(Boolean);
  const curYr = new Date().getFullYear();
  const years = [...new Set([...themeYears, ...cdYears])].sort((a, b) => a - b);
  const displayYears = years.length ? years : [curYr, curYr + 1];
  const roadmapHtml = displayYears.map(yr => {
    const theme = (D.ROADMAP_THEMES || {})[yr] || ['阶段规划', '添加该年度重要目标与倒数日'];
    const evs = list.filter(x => Number(x.date.slice(0, 4)) === yr);
    return `
      <div class="roadmap-row">
        <div class="roadmap-yr">${yr}</div>
        <div class="card-box mb-0">
          <h4>${esc(theme[0])}</h4>
          <div class="small">${esc(theme[1])}</div>
          ${evs.map(x => `<div class="queue-item"><div><b>${esc(x.title)}</b><small>${esc(x.date)}${x.endDate ? ' — ' + esc(x.endDate) : ''}${x.note ? ' · ' + esc(x.note) : ''}</small></div><div class="flex-center-xs"><span class="pill info">${countdownText(x.date, x.endDate)}</span><button class="btn sm ghost" data-cedit="${x.id}" type="button">改</button><button class="x" data-cdel="${x.id}" type="button" aria-label="删除">${ico('x', 'ico-sm')}</button></div></div>`).join('')}
        </div>
      </div>`;
  }).join('');

  $('#learningPanel').innerHTML = `
    <div class="card-box">
      <div class="row-spread">
        <h4>${edit ? '编辑考试 / 考证节点' : '添加考试 / 考证倒数日'}</h4>
        ${edit ? '<button class="btn sm ghost" id="cancelCdEdit" type="button">取消编辑</button>' : ''}
      </div>
      <div class="countdown-form">
        <input id="cdTitle" type="text" placeholder="考试名称" value="${edit ? esc(edit.title) : ''}">
        <input id="cdDate" type="date" value="${edit?.date || todayKey()}">
        <input id="cdEnd" type="date" value="${edit?.endDate || ''}" title="结束日期（可选）">
        <select id="cdKind">${['考试', '考证', '升学考试', '报名', '其他'].map(k => `<option ${edit?.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
        <input id="cdNote" type="text" placeholder="备注（可选）" value="${edit ? esc(edit.note) : ''}">
        <button class="btn sm primary" id="cdSave" type="button">${edit ? '保存' : '添加'}</button>
      </div>
    </div>
    ${roadmapHtml}`;

  if ($('#cancelCdEdit')) $('#cancelCdEdit').onclick = () => { editingCountdownId = ''; renderLearnExams(); };
  $('#cdSave').onclick = () => {
    const title = $('#cdTitle').value.trim(), date = $('#cdDate').value, endDate = $('#cdEnd').value, kind = $('#cdKind').value, note = $('#cdNote').value.trim();
    if (!title || !dateOk(date)) { alert('请填写名称和有效日期。'); return; }
    if (edit) {
      const idx = LS.countdowns.findIndex(x => x.id === edit.id);
      if (idx >= 0) LS.countdowns[idx] = { ...LS.countdowns[idx], title, date, endDate: endDate >= date ? endDate : '', kind, note };
      editingCountdownId = '';
    } else {
      LS.countdowns.push({ id: uuid(), title, date, endDate: endDate >= date ? endDate : '', kind, note, createdAt: isoNow() });
    }
    S.s('learningState', LS); renderCal(); renderLearnExams(); toast('考试节点已保存', true);
  };
  document.querySelectorAll('[data-cedit]').forEach(b => { b.onclick = () => { editingCountdownId = b.dataset.cedit; renderLearnExams(); }; });
  document.querySelectorAll('[data-cdel]').forEach(b => {
    b.onclick = () => {
      if (!confirm('删除这个考试节点？')) return;
      LS.countdowns = LS.countdowns.filter(x => x.id !== b.dataset.cdel);
      S.s('learningState', LS); renderCal(); renderLearnExams();
    };
  });
}

/* ===== 周 / 月复盘中心（去假 AI，换一键复制纯文本） ===== */
function collectPeriod(a, b) {
  const days = eachDate(a, b);
  let total = 0, done = 0, hiTotal = 0, hiDone = 0, refDays = 0;
  const wrong = [], right = [], better = [];
  days.forEach(d => {
    const arr = allTasksFor(d);
    total += arr.length; done += arr.filter(x => x.done).length;
    const hi = arr.filter(x => x.priority === 'high');
    hiTotal += hi.length; hiDone += hi.filter(x => x.done).length;
    const r = R[fmt(d)] || {};
    if (reflectHas(r)) refDays++;
    if ((r.q1 || '').trim()) wrong.push({ date: d, text: r.q1.trim() });
    if ((r.q2 || '').trim()) right.push({ date: d, text: r.q2.trim() });
    if ((r.q3 || '').trim()) better.push({ date: d, text: r.q3.trim() });
  });
  return { days, total, done, hiTotal, hiDone, refDays, wrong, right, better };
}

/* ===== 苏伊温德番茄钟 · 月度复盘联动解析与存储 (SUYIWENDE_POMODORO_REVIEW_V1) ===== */
const POMO_LINK_MARKER = 'SUYIWENDE_POMODORO_REVIEW_V1';

function formatPomoDur(totalSeconds) {
  const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const totalMins = Math.floor(safe / 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (totalMins === 0 && safe > 0) return `${safe}秒`;
  if (h === 0) return `${m}分钟`;
  if (m === 0) return `${h}小时`;
  return `${h}小时${m}分`;
}

function getPomodoroReviewsMap() {
  const m = S.g('pomodoroReviews', {});
  return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
}

function getPomodoroReview(mKey) {
  return getPomodoroReviewsMap()[mKey] || null;
}

function savePomodoroReview(mKey, item) {
  const all = { ...getPomodoroReviewsMap() };
  if (item) all[mKey] = item;
  else delete all[mKey];
  S.s('pomodoroReviews', all);
}

function parsePomodoroReviewInput(rawText, fallbackMonthKey) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) throw new Error('粘贴或导入的内容为空');

  let payload = null;
  let mdFallback = '';

  // 1) 纯 JSON 文件（番茄钟「导出文件」）
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed);
      if (obj && typeof obj === 'object' && (obj.protocol === POMO_LINK_MARKER || Array.isArray(obj.categories) || typeof obj.totalSeconds === 'number')) {
        payload = obj;
      }
    } catch {}
  }

  // 2) 番茄钟「复制发给日历」的 Markdown + 协议注释块
  if (!payload) {
    const startTag = `<!-- ${POMO_LINK_MARKER} `;
    const idx = trimmed.indexOf(startTag);
    if (idx >= 0) {
      const endIdx = trimmed.indexOf('-->', idx + startTag.length);
      if (endIdx > idx) {
        const jsonStr = trimmed.slice(idx + startTag.length, endIdx).trim();
        mdFallback = trimmed.slice(0, idx).trim();
        try {
          payload = JSON.parse(jsonStr);
        } catch {}
      }
    }
  }

  // 3) 结构化标准化，或纯文本 Markdown 兜底导入
  if (payload && typeof payload === 'object') {
    const mk = /^\d{4}-\d{2}$/.test(String(payload.monthKey || '')) ? String(payload.monthKey) : fallbackMonthKey;
    return {
      protocol: POMO_LINK_MARKER,
      monthKey: mk,
      importedAt: isoNow(),
      totalSeconds: Number(payload.totalSeconds) || 0,
      sessionCount: Number(payload.sessionCount) || 0,
      activeDays: Number(payload.activeDays) || 0,
      dailyAverageSeconds: Number(payload.dailyAverageSeconds) || 0,
      prevMonthTotalSeconds: Number(payload.prevMonthTotalSeconds) || 0,
      deltaSeconds: Number(payload.deltaSeconds) || 0,
      deltaPercent: (payload.deltaPercent === null || payload.deltaPercent === undefined) ? null : Number(payload.deltaPercent),
      longestStreakDays: Number(payload.longestStreakDays) || 0,
      peakDayKey: String(payload.peakDayKey || ''),
      peakDaySeconds: Number(payload.peakDaySeconds) || 0,
      goldenWindowLabel: String(payload.goldenWindowLabel || ''),
      goldenWindowPercent: Number(payload.goldenWindowPercent) || 0,
      timeSlots: Array.isArray(payload.timeSlots) ? payload.timeSlots : [],
      categories: Array.isArray(payload.categories) ? payload.categories : [],
      weeklyBreakdown: Array.isArray(payload.weeklyBreakdown) ? payload.weeklyBreakdown : [],
      dailyBreakdown: Array.isArray(payload.dailyBreakdown) ? payload.dailyBreakdown : [],
      userReflection: String(payload.userReflection || '').trim(),
      aiSummary: String(payload.aiSummary || '').trim(),
      markdownReport: String(payload.markdownReport || mdFallback || '').trim()
    };
  }

  // 纯文本兜底
  return {
    protocol: 'PLAIN_TEXT',
    monthKey: fallbackMonthKey,
    importedAt: isoNow(),
    totalSeconds: 0,
    sessionCount: 0,
    activeDays: 0,
    dailyAverageSeconds: 0,
    prevMonthTotalSeconds: 0,
    deltaSeconds: 0,
    deltaPercent: null,
    longestStreakDays: 0,
    peakDayKey: '',
    peakDaySeconds: 0,
    categories: [],
    weeklyBreakdown: [],
    dailyBreakdown: [],
    userReflection: '',
    aiSummary: '',
    markdownReport: trimmed
  };
}

function buildPomodoroMarkdownBlock(pomo) {
  if (!pomo) return '';
  if (pomo.markdownReport) return pomo.markdownReport;
  const out = [];
  out.push(`- 番茄钟本月总专注：${formatPomoDur(pomo.totalSeconds)}（${pomo.sessionCount}次，打卡 ${pomo.activeDays} 天，最长连签 ${pomo.longestStreakDays} 天）`);
  if (pomo.prevMonthTotalSeconds > 0) {
    const sign = pomo.deltaSeconds >= 0 ? '+' : '-';
    out.push(`- 较上月变化：${sign}${formatPomoDur(Math.abs(pomo.deltaSeconds))}（${pomo.deltaPercent ?? 0}%）`);
  }
  if (pomo.goldenWindowLabel) {
    out.push(`- 黄金心流时段：${pomo.goldenWindowLabel}（占全月专注 ${pomo.goldenWindowPercent || 0}%）`);
  }
  if (pomo.categories?.length) {
    out.push('', '### 分类分布与上月趋势');
    pomo.categories.forEach((c, i) => {
      const pct = ((Number(c.percentage) || 0) * 100).toFixed(1);
      const dStr = c.prevMonthSeconds === 0 && c.deltaSeconds > 0
        ? '本月新增'
        : c.deltaSeconds > 0
          ? `较上月 +${formatPomoDur(c.deltaSeconds)}`
          : c.deltaSeconds < 0
            ? `较上月 -${formatPomoDur(Math.abs(c.deltaSeconds))}`
            : '与上月持平';
      out.push(`${i + 1}. **${c.name}**：${formatPomoDur(c.totalSeconds)}（${pct}%，${dStr}）`);
    });
  }
  if (pomo.weeklyBreakdown?.length) {
    out.push('', '### 每周节奏拆解');
    pomo.weeklyBreakdown.forEach(w => {
      out.push(`- ${w.weekLabel}：${formatPomoDur(w.totalSeconds)}（打卡 ${w.activeDays} 天，主攻 ${w.topCategory || '无'}）`);
    });
  }
  if (pomo.dailyBreakdown?.length) {
    out.push('', '### 每日专注明细');
    pomo.dailyBreakdown.forEach(d => {
      const hl = d.highlights?.length ? `｜${d.highlights.join('；')}` : '';
      out.push(`- ${d.dateKey} (${d.dayOfWeekLabel || ''})：${formatPomoDur(d.totalSeconds)} · ${d.topCategory || ''}${hl}`);
    });
  }
  if (pomo.userReflection) out.push('', '### 番茄钟手写感想', pomo.userReflection);
  if (pomo.aiSummary) out.push('', '### 番茄钟 AI 专注总结', pomo.aiSummary);
  return out.join('\n');
}

function buildReviewMd(type) {
  const isW = type === 'week';
  const a = isW ? startOfWeek(sel) : new Date(sel.getFullYear(), sel.getMonth(), 1, 12);
  const b = isW ? endOfWeek(sel) : new Date(sel.getFullYear(), sel.getMonth() + 1, 0, 12);
  const data = collectPeriod(a, b);
  const title = isW ? `${fmt(a)} ~ ${fmt(b)} 周复盘` : `${sel.getFullYear()}年${sel.getMonth() + 1}月 综合月复盘`;
  const mKey = isW ? `week:${weekKey(sel)}` : `month:${monthKey(sel)}`;
  const manual = (S.g('reviewNotes', {})[mKey] || '').trim();
  const pomo = !isW ? getPomodoroReview(mKey) : null;
  const calStudySec = studySecBetween(fmt(a), fmt(b));
  const focusLabel = (pomo && pomo.totalSeconds > 0)
    ? `${formatPomoDur(pomo.totalSeconds)}（来自苏伊温德番茄钟联动）`
    : secHuman(calStudySec);

  const lines = [
    `# ${title}`, '',
    `- 任务完成：${data.done} / ${data.total}（${data.total ? Math.round(data.done / data.total * 100) : 0}%）`,
    `- 高优先级：${data.hiDone} / ${data.hiTotal}`,
    `- 复盘天数：${data.refDays} 天`,
    `- 专注时长：${focusLabel}`, ''
  ];
  if (pomo) {
    lines.push('## 番茄钟月度专注联动（时间分布 · 每周/每日拆解 · 专注总结）', '', buildPomodoroMarkdownBlock(pomo), '');
  }
  const sec = (h, arr) => {
    lines.push(`## ${h}`, '');
    if (!arr.length) lines.push('暂无记录。', '');
    else arr.forEach(x => lines.push(`- **${fmt(x.date)}**：${x.text}`));
    lines.push('');
  };
  sec('可以做得更好的地方', data.wrong);
  sec('做对了的事 / 值得记住的小事', data.right);
  sec('具体改进计划', data.better);
  lines.push('## 我的总结', '', manual || '暂无。');
  return { name: `${title.replace(/[~:/\\*?"<>|]/g, '-')}.md`, text: lines.join('\n') };
}

function renderPomodoroLinkageHtml(pomo, currentYm) {
  if (!pomo) {
    return `
      <div class="card-box pomo-link-card">
        <div class="pomo-link-head">
          <div>
            <h4>苏伊温德番茄钟 · 月度专注联动</h4>
            <p class="small">在手机「苏伊温德番茄钟 → 统计 → 月度复盘」点「复制发给日历」或「导出文件」，导入此处即可融入本月综合月复盘与 AI 分析。</p>
          </div>
        </div>
        <div class="pomo-link-actions">
          <button class="btn sm primary" id="pomoPasteBtn" type="button">一键粘贴导入</button>
          <button class="btn sm soft" id="pomoToggleBoxBtn" type="button">手动粘贴文本框</button>
          <button class="btn sm" id="pomoFileBtn" type="button">导入文件 (.json/.md)</button>
          <input type="file" id="pomoFileInput" hidden accept=".json,.md,.txt,application/json,text/plain">
        </div>
        <div id="pomoManualBox" class="pomo-manual-box" style="display:none">
          <textarea id="pomoManualTextarea" placeholder="把从苏伊温德番茄钟复制的月度复盘文本粘贴到这里…"></textarea>
          <div class="sync-actions sync-actions-end">
            <button class="btn sm primary" id="pomoManualConfirmBtn" type="button">确认解析并导入</button>
          </div>
        </div>
      </div>`;
  }

  const deltaBadge = pomo.prevMonthTotalSeconds > 0
    ? (pomo.deltaSeconds >= 0
      ? `较上月 +${formatPomoDur(pomo.deltaSeconds)} (+${pomo.deltaPercent ?? 0}%)`
      : `较上月 -${formatPomoDur(Math.abs(pomo.deltaSeconds))} (${pomo.deltaPercent ?? 0}%)`)
    : (pomo.totalSeconds > 0 ? '上月无记录 · 全新启航' : '纯文本复盘已关联');

  const catsHtml = (pomo.categories || []).slice(0, 8).map(c => {
    const pct = ((Number(c.percentage) || 0) * 100).toFixed(1);
    const delta = c.prevMonthSeconds === 0 && c.deltaSeconds > 0
      ? '新增'
      : c.deltaSeconds > 0
        ? `+${formatPomoDur(c.deltaSeconds)}`
        : c.deltaSeconds < 0
          ? `-${formatPomoDur(Math.abs(c.deltaSeconds))}`
          : '持平';
    return `<span class="pomo-cat-pill"><b>${esc(c.name)}</b> ${formatPomoDur(c.totalSeconds)} <em>${pct}% · ${delta}</em></span>`;
  }).join('');

  const weeksHtml = (pomo.weeklyBreakdown || []).map(w => `
    <div class="pomo-week-row">
      <span>${esc(w.weekLabel)}</span>
      <span><b>${formatPomoDur(w.totalSeconds)}</b> · ${w.activeDays}天 · 主攻 ${esc(w.topCategory || '无')}</span>
    </div>`).join('');

  const daysHtml = (pomo.dailyBreakdown || []).map(d => `
    <div class="pomo-day-row">
      <b>${esc(d.dateKey)} (${esc(d.dayOfWeekLabel || '')})</b>
      <span>${formatPomoDur(d.totalSeconds)} · ${esc(d.topCategory || '')}${d.highlights?.length ? '｜' + esc(d.highlights.join('；')) : ''}</span>
    </div>`).join('');

  return `
    <div class="card-box pomo-link-card is-linked">
      <div class="pomo-link-head">
        <div>
          <h4>苏伊温德番茄钟 · ${esc(pomo.monthKey || currentYm)} 专注复盘已联动</h4>
          <p class="small">${pomo.totalSeconds > 0 ? `总专注 ${formatPomoDur(pomo.totalSeconds)} · ${pomo.sessionCount}次 · 打卡 ${pomo.activeDays}天 · 最长连签 ${pomo.longestStreakDays}天 · ${deltaBadge}` : '已关联自定义番茄钟文本总结，已融入综合月复盘'}</p>
        </div>
        <div class="pomo-link-mini-ops">
          <button class="btn sm soft" id="pomoPasteBtn" type="button">重新粘贴</button>
          <button class="btn sm" id="pomoFileBtn" type="button">换文件</button>
          <button class="btn sm ghost" id="pomoClearBtn" type="button">移除</button>
          <input type="file" id="pomoFileInput" hidden accept=".json,.md,.txt,application/json,text/plain">
        </div>
      </div>
      ${pomo.goldenWindowLabel ? `<div class="pomo-golden-bar"><span>✨ 黄金心流时段：<b>${esc(pomo.goldenWindowLabel)}</b>（占全月 ${pomo.goldenWindowPercent || 0}%）</span></div>` : ''}
      ${catsHtml ? `<div class="pomo-cat-wrap">${catsHtml}</div>` : ''}
      ${weeksHtml ? `<div class="pomo-week-list"><div class="pomo-sub-title">每周节奏拆解</div>${weeksHtml}</div>` : ''}
      ${pomo.aiSummary ? `<div class="pomo-ai-quote"><div class="pomo-sub-title">番茄钟 AI 专注总结</div><p>${esc(pomo.aiSummary)}</p></div>` : ''}
      ${pomo.userReflection ? `<div class="pomo-note-quote"><div class="pomo-sub-title">番茄钟本月感想</div><p>${esc(pomo.userReflection)}</p></div>` : ''}
      ${daysHtml ? `<details class="pomo-days-details"><summary>展开查看每日专注详细拆解 (${pomo.dailyBreakdown.length} 天)</summary><div class="pomo-day-list">${daysHtml}</div></details>` : ''}
      ${(!catsHtml && !weeksHtml && pomo.markdownReport) ? `<details class="pomo-days-details" open><summary>已导入的复盘原文</summary><pre class="pomo-raw-pre">${esc(pomo.markdownReport)}</pre></details>` : ''}
    </div>`;
}

let activeReviewYear = new Date().getFullYear();

function renderYearlyReview(yr) {
  const year = Number(yr) || todayDate().getFullYear();
  activeReviewYear = year;
  const jan1 = new Date(year, 0, 1, 12);
  const dec31 = new Date(year, 11, 31, 12);
  const days = eachDate(jan1, dec31);
  const tdKey = todayKey();

  let doneTasks = 0, totalTasks = 0, refDays = 0, maxStreak = 0, curStreak = 0, delayCount = 0;
  const energyCnt = { high: 0, steady: 0, low: 0 };

  const cellData = days.map(d => {
    const k = fmt(d);
    const arr = allTasksFor(d);
    const dn = arr.filter(x => x.done).length;
    const isPastOrToday = k <= tdKey;
    if (isPastOrToday) {
      totalTasks += arr.length;
      doneTasks += dn;
    }
    const ref = R[k];
    const hasR = !!(ref && reflectHas(ref));
    if (hasR) {
      refDays++;
      curStreak++;
      if (curStreak > maxStreak) maxStreak = curStreak;
      if (ref.energy && energyCnt[ref.energy] != null) energyCnt[ref.energy]++;
    } else {
      curStreak = 0;
    }
    const ddlDn = deadlineDoneOn(k);
    let score = 0;
    if (isPastOrToday) {
      if (dn > 0) score += dn >= arr.length && arr.length >= 2 ? 2 : 1;
      if (hasR) score += 2;
      if (ddlDn) score += 1;
    }
    const lv = Math.min(4, score);
    return { date: d, key: k, dn, total: arr.length, hasR, energy: ref?.energy || '', lv };
  });

  (RT || []).forEach(r => {
    (r.delayDates || []).forEach(dk => { if (String(dk).startsWith(`${year}-`)) delayCount++; });
  });

  // Sum Pomodoro focus seconds across all months of `year`
  const pomoMap = S.g('pomodoroReviews', {});
  let pomoYearSec = 0;
  Object.entries(pomoMap).forEach(([mk, val]) => {
    if (mk.startsWith(`month:${year}-`) && val && Number(val.totalSeconds) > 0) pomoYearSec += Number(val.totalSeconds);
  });
  const focusLabel = pomoYearSec > 0 ? `${Math.round(pomoYearSec / 3600)}<small> 小时</small>` : secHuman(studySecBetween(`${year}-01-01`, `${year}-12-31`));

  // Build 53-week Monday-first heatmap grid
  const firstOffset = (jan1.getDay() + 6) % 7;
  const pads = Array.from({ length: firstOffset }, () => '<span class="hm-cell is-pad" aria-hidden="true"></span>');
  const monthMarks = new Array(53).fill('');
  const cellsHtml = cellData.map((c, idx) => {
    const col = Math.floor((firstOffset + idx) / 7);
    if (c.date.getDate() === 1 && col < 53) monthMarks[col] = `${c.date.getMonth() + 1}月`;
    const eLabel = c.energy === 'high' ? ' · 充沛' : c.energy === 'steady' ? ' · 平稳' : c.energy === 'low' ? ' · 低耗' : '';
    const tip = `${c.key} · 任务 ${c.dn}/${c.total}${c.hasR ? ' · 已复盘' : ''}${eLabel}`;
    return `<button type="button" class="hm-cell lv-${c.lv}" data-hm-date="${c.key}" title="${esc(tip)}" aria-label="${esc(tip)}"></button>`;
  });
  const monthsRow = monthMarks.map(m => `<span>${m}</span>`).join('');
  const energyTotal = energyCnt.high + energyCnt.steady + energyCnt.low;
  const energyHtml = energyTotal > 0
    ? `<div class="card-box">
        <h4>年度精力分布（${energyTotal} 天已标）</h4>
        <div class="energy-dist-bar">
          <div class="energy-dist-seg high" style="width:${(energyCnt.high / energyTotal * 100).toFixed(1)}%"></div>
          <div class="energy-dist-seg steady" style="width:${(energyCnt.steady / energyTotal * 100).toFixed(1)}%"></div>
          <div class="energy-dist-seg low" style="width:${(energyCnt.low / energyTotal * 100).toFixed(1)}%"></div>
        </div>
        <div class="small">充沛 ${energyCnt.high} 天 · 平稳 ${energyCnt.steady} 天 · 低耗 ${energyCnt.low} 天${delayCount ? ` · 温和顺延 ${delayCount} 次` : ''}</div>
      </div>`
    : (delayCount ? `<div class="card-box"><h4>顺延记录</h4><div class="small">${year} 年共使用无痛顺延 ${delayCount} 次，稳步推进不内耗。</div></div>` : '');

  $('#reviewBody').innerHTML = `
    <div class="yearly-nav">
      <button type="button" class="btn sm ghost" id="yearPrevBtn">‹ ${year - 1}年</button>
      <div class="yearly-nav-title">${year} 年度翡翠足迹墙</div>
      <button type="button" class="btn sm ghost" id="yearNextBtn">${year + 1}年 ›</button>
    </div>
    <div class="review-metrics">
      <div class="review-metric"><small>年度完成任务</small><strong>${doneTasks}<small>/${totalTasks}</small></strong></div>
      <div class="review-metric"><small>年度复盘天数</small><strong>${refDays}<small> 天</small></strong></div>
      <div class="review-metric"><small>最长连续复盘</small><strong>${maxStreak}<small> 天</small></strong></div>
      <div class="review-metric"><small>年度专注累计</small><strong>${focusLabel}</strong></div>
    </div>
    <div class="card-box">
      <div class="row-spread mb-4">
        <h4>365 天行动热力图</h4>
        <span class="small" id="hmHoverInfo">点击任意日期格子直达当天</span>
      </div>
      <div class="yearly-heatmap-scroll">
        <div class="yearly-months-row">${monthsRow}</div>
        <div class="yearly-heatmap-grid">${pads.join('')}${cellsHtml.join('')}</div>
      </div>
      <div class="hm-legend-row">
        <span>翡翠到流金：任务完成度 + 每日三问深度综合染色</span>
        <span class="hm-legend-scale"><span>少</span><i class="hm-cell lv-0"></i><i class="hm-cell lv-1"></i><i class="hm-cell lv-2"></i><i class="hm-cell lv-3"></i><i class="hm-cell lv-4"></i><span>满格</span></span>
      </div>
    </div>
    ${energyHtml}`;

  $('#yearPrevBtn').onclick = () => renderYearlyReview(year - 1);
  $('#yearNextBtn').onclick = () => renderYearlyReview(year + 1);
  $('#reviewBody').querySelectorAll('[data-hm-date]').forEach(btn => {
    btn.onmouseenter = () => { if ($('#hmHoverInfo')) $('#hmHoverInfo').textContent = btn.title; };
    btn.onclick = () => {
      const target = parse(btn.dataset.hmDate);
      sel = target;
      view = new Date(target.getFullYear(), target.getMonth(), 1, 12);
      $('#reviewModal').classList.remove('show');
      renderCal(true);
      renderSide();
      nativeHaptic('tick');
    };
  });
}

function renderReviewModal() {
  const isW = activeReviewType === 'week';
  const isY = activeReviewType === 'year';
  $('#weeklyTab').classList.toggle('active', isW);
  $('#monthlyTab').classList.toggle('active', activeReviewType === 'month');
  $('#yearlyTab')?.classList.toggle('active', isY);
  if (isY) { renderYearlyReview(sel.getFullYear()); return; }
  const a = isW ? startOfWeek(sel) : new Date(sel.getFullYear(), sel.getMonth(), 1, 12);
  const b = isW ? endOfWeek(sel) : new Date(sel.getFullYear(), sel.getMonth() + 1, 0, 12);
  const data = collectPeriod(a, b);
  const rate = data.total ? Math.round(data.done / data.total * 100) : 0;
  const currentYm = monthKey(sel);
  const mKey = isW ? `week:${weekKey(sel)}` : `month:${currentYm}`;
  const manual = S.g('reviewNotes', {})[mKey] || '';
  const pomo = !isW ? getPomodoroReview(mKey) : null;
  const focusMetricVal = (pomo && pomo.totalSeconds > 0)
    ? `${formatPomoDur(pomo.totalSeconds)}<small> 番茄钟</small>`
    : secHuman(studySecBetween(fmt(a), fmt(b)));

  const groups = isW
    ? data.days.map(d => { const arr = allTasksFor(d); return { label: wd(d), done: arr.filter(x => x.done).length, total: arr.length }; })
    : [1, 2, 3, 4, 5].map(w => {
        const sub = data.days.slice((w - 1) * 7, w * 7);
        const arr = sub.flatMap(d => allTasksFor(d));
        return { label: `W${w}`, done: arr.filter(x => x.done).length, total: arr.length };
      });
  const maxBar = Math.max(1, ...groups.map(g => g.total));
  const maxDone = Math.max(0, ...groups.map(g => g.done));
  const trendHtml = groups.map(g => {
    const isEmpty = g.done === 0;
    const h = isEmpty ? 2 : Math.max(10, Math.round((g.done / maxBar) * 84));
    const barCls = isEmpty ? 'bar is-empty' : (g.done === maxDone && maxDone > 0 ? 'bar is-max' : 'bar');
    return `<div class="barwrap"><div class="${barCls}" data-v="${isEmpty ? '' : g.done}" style="height:${h}px" title="${g.done}/${g.total}"></div><div class="barlabel">${g.label}</div></div>`;
  }).join('');

  const listHtml = arr => arr.length
    ? arr.map(x => `<div class="review-entry"><b>${x.date.getMonth() + 1}月${x.date.getDate()}日</b><p>${esc(x.text)}</p></div>`).join('')
    : '<div class="small">这一段暂无记录。</div>';

  $('#reviewBody').innerHTML = `
    <div class="review-metrics">
      <div class="review-metric"><small>任务完成</small><strong>${data.done}<small>/${data.total}</small></strong></div>
      <div class="review-metric"><small>完成率</small><strong>${rate}<small>%</small></strong></div>
      <div class="review-metric"><small>复盘天数</small><strong>${data.refDays}<small> 天</small></strong></div>
      <div class="review-metric"><small>专注累计</small><strong>${focusMetricVal}</strong></div>
    </div>
    <div class="card-box"><h4>完成趋势</h4><div class="trend">${trendHtml}</div></div>
    ${!isW ? renderPomodoroLinkageHtml(pomo, currentYm) : ''}
    <div class="review-grid">
      <div class="card-box reflect-col"><h4>可以做得更好</h4>${listHtml(data.wrong)}</div>
      <div class="card-box reflect-col good"><h4>做对了 / 值得记住</h4>${listHtml(data.right)}</div>
    </div>
    <div class="card-box reflect-col"><h4>具体改进计划</h4>${listHtml(data.better)}</div>
    <div class="card-box">
      <h4>我的${isW ? '本周' : '本月综合'}总结</h4>
      <textarea id="revManualInput" placeholder="写下这一阶段最重要的感受与下一阶段重点…">${esc(manual)}</textarea>
      <div class="sync-actions sync-actions-end">
        <button class="btn sm primary" id="aiAnalyzeReviewBtn" type="button">${ico('sparkles', 'ico-sm')} ${(!isW && pomo) ? '生成综合月复盘 (AI)' : '一键 AI 深度分析'}</button>
        <button class="btn sm soft" id="copyReviewBtn" type="button">复制纯文本</button>
        <button class="btn sm" id="exportReviewBtn" type="button">导出 Markdown</button>
      </div>
      <div id="aiReviewOutput" class="ai-analysis-box" style="${S.g('aiSummaries', {})[mKey] ? '' : 'display:none'}">${esc(S.g('aiSummaries', {})[mKey]?.text || '')}</div>
    </div>`;

  // 绑定番茄钟月复盘联动导入事件
  if (!isW) {
    const applyImportedText = (rawText) => {
      try {
        const parsed = parsePomodoroReviewInput(rawText, currentYm);
        const targetKey = `month:${parsed.monthKey || currentYm}`;
        savePomodoroReview(targetKey, parsed);
        toast(`已联动导入 ${parsed.monthKey || currentYm} 番茄钟月复盘！`, true);
        renderReviewModal();
      } catch (err) {
        toast(`导入失败：${err.message}`);
      }
    };
    const pasteBtn = $('#pomoPasteBtn');
    if (pasteBtn) {
      pasteBtn.onclick = async () => {
        try {
          if (!navigator.clipboard?.readText) throw new Error('clipboard_unavailable');
          const txt = await navigator.clipboard.readText();
          if (!txt || !txt.trim()) {
            toast('剪贴板为空，请先在番茄钟点击「复制发给日历」');
            return;
          }
          applyImportedText(txt);
        } catch {
          const box = $('#pomoManualBox');
          if (box) {
            box.style.display = 'block';
            $('#pomoManualTextarea')?.focus();
            toast('当前浏览器限制直读剪贴板，请直接 Ctrl+V 粘贴到下方文本框');
          } else {
            const manualTxt = prompt('请粘贴从苏伊温德番茄钟复制的月复盘内容：');
            if (manualTxt) applyImportedText(manualTxt);
          }
        }
      };
    }
    const toggleBoxBtn = $('#pomoToggleBoxBtn');
    if (toggleBoxBtn) {
      toggleBoxBtn.onclick = () => {
        const box = $('#pomoManualBox');
        if (box) {
          box.style.display = box.style.display === 'none' ? 'block' : 'none';
          if (box.style.display === 'block') $('#pomoManualTextarea')?.focus();
        }
      };
    }
    const manualConfirmBtn = $('#pomoManualConfirmBtn');
    if (manualConfirmBtn) {
      manualConfirmBtn.onclick = () => applyImportedText($('#pomoManualTextarea')?.value || '');
    }
    const fileBtn = $('#pomoFileBtn');
    const fileInput = $('#pomoFileInput');
    if (fileBtn && fileInput) {
      fileBtn.onclick = () => fileInput.click();
      fileInput.onchange = async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const text = await file.text();
        fileInput.value = '';
        applyImportedText(text);
      };
    }
    const clearBtn = $('#pomoClearBtn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        savePomodoroReview(mKey, null);
        toast('已移除本月番茄钟联动数据');
        renderReviewModal();
      };
    }
  }

  $('#revManualInput').oninput = () => {
    const notes = S.g('reviewNotes', {});
    notes[mKey] = $('#revManualInput').value;
    S.s('reviewNotes', notes, { typing: true });
  };
  $('#copyReviewBtn').onclick = () => copyText(buildReviewMd(activeReviewType).text);
  $('#exportReviewBtn').onclick = () => { const md = buildReviewMd(activeReviewType); downloadText(md.name, md.text); };
  $('#aiAnalyzeReviewBtn').onclick = () => runAiReviewAnalysis(activeReviewType, mKey);
}

/* ===== 云同步与本地快照（100% 兼容 V2.0） ===== */
function mergeNcreState(base, incoming) {
  const maps = ['tasks', 'customTasks', 'mcq', 'customMcq', 'sets', 'customSets', 'rubricChecks', 'mistakes', 'mocks'];
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const ts = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const mergeObj = (a, b, defs) => {
    const sa = { ...defs, ...(isObj(a) ? a : {}) };
    const sb = isObj(b) ? b : {};
    const tA = ts(sa.updatedAt), tB = ts(sb.updatedAt);
    return (tB >= tA && tB > 0) ? { ...sa, ...sb, updatedAt: tB } : { ...defs, ...sb, ...sa, updatedAt: Math.max(tA, tB) };
  };
  const mergeMap = (a, b) => {
    const out = {};
    const ma = isObj(a) ? a : {}, mb = isObj(b) ? b : {};
    for (const k of new Set([...Object.keys(ma), ...Object.keys(mb)])) {
      const ea = isObj(ma[k]) ? ma[k] : null, eb = isObj(mb[k]) ? mb[k] : null;
      if (ea && !eb) out[k] = { ...ea };
      else if (!ea && eb) out[k] = { ...eb };
      else if (ea && eb) {
        const tA = ts(ea.updatedAt), tB = ts(eb.updatedAt);
        if (tB >= tA) out[k] = eb.deleted ? { deleted: true, updatedAt: tB } : { ...ea, ...eb };
        else out[k] = ea.deleted ? { deleted: true, updatedAt: tA } : { ...eb, ...ea };
      }
    }
    return out;
  };
  const sa = isObj(base) ? base : {}, sb = isObj(incoming) ? incoming : {};
  const merged = {
    version: 2,
    updatedAt: Math.max(ts(sa.updatedAt), ts(sb.updatedAt), Date.now()),
    meta: mergeObj(sa.meta, sb.meta, { registered: false, admitCardPrinted: false, targetScore: 85, updatedAt: 0 }),
    settings: mergeObj(sa.settings, sb.settings, { theme: 'light', soundOn: true, updatedAt: 0 }),
  };
  for (const m of maps) merged[m] = mergeMap(sa[m], sb[m]);
  return merged;
}
function snapshotData() {
  return {
    version: 31, savedAt: isoNow(), tasks: T, recurringTasks: RT, weekGoals: WG, monthGoals: MG,
    deadlineGoals: DG, scheduleOverrides: SO, scheduleConfig: SC, reflections: R, anniversaries: A,
    reviewNotes: S.g('reviewNotes', {}), aiSummaries: S.g('aiSummaries', {}),
    pomodoroReviews: S.g('pomodoroReviews', {}), learningState: LS,
    rpgState: window.SuiwindRPG ? window.SuiwindRPG.getState() : rawGet('rpgState', null),
    ...(rawGet('privateProfile', null) ? { privateProfile: rawGet('privateProfile', null) } : {}),
    ...(rawGet('wealthLedger', null) ? { wealthLedger: rawGet('wealthLedger', null) } : {}),
    ...(rawGet('ncre2Wps', null) ? { ncre2Wps: rawGet('ncre2Wps', null) } : {})
  };
}
function applyPrivateProfileRuntime(profile, opts = {}) {
  const hasProfile = !!(profile && typeof profile === 'object');
  if (hasProfile) {
    D.applyPrivateProfile?.(profile.learning);
    window.SUIWIND_RPG_DATA?.applyPrivateProfile?.(profile.rpg);
    window.SuzhangCore?.setPrivateAliases?.(profile.wealth || null);
  } else {
    D.resetPrivateProfile?.();
    window.SUIWIND_RPG_DATA?.resetPrivateProfile?.();
    window.SuzhangCore?.setPrivateAliases?.(null);
  }
  if (!opts.skipRpgReload && window.SuiwindRPG?.reloadData) {
    window.SuiwindRPG.reloadData(LS);
  }
  if ($('#privateProfileStatus')) {
    $('#privateProfileStatus').textContent = hasProfile ? '已载入（随云同步）' : '未载入';
  }
  updateProfileImportBar();
  window.dispatchEvent(new Event('suiwind:profile'));
  if (!opts.skipRender) {
    renderCal(); renderSide(); renderLearningSummary();
  }
}
function applySnapshot(data, fromCloud = false) {
  if (!data || typeof data !== 'object') throw new Error('invalid');
  // 旧版快照没有锦账字段：保留现有账本，不作清空。云端恢复须本机明确启用。
  const restoreWealth = !!data.wealthLedger && (!fromCloud || wealthCloudEnabled());
  const normalizedWealth = (restoreWealth && window.SuzhangCore)
    ? window.SuzhangCore.validate(window.SuzhangCore.normalize(data.wealthLedger, { strictImport: true }))
    : (restoreWealth ? data.wealthLedger : null);
  syncSuppressed = true;
  try {
    if (data.privateProfile && typeof data.privateProfile === 'object') {
      rawSet('privateProfile', data.privateProfile);
      applyPrivateProfileRuntime(data.privateProfile, { skipRpgReload: true, skipRender: true });
    }
    T = data.tasks || {};
    RT = (data.recurringTasks || []).map(r => ({
      ...r,
      endDate: r.endDate || '',
      doneDates: r.doneDates || [],
      skipDates: r.skipDates || [],
      delayDates: r.delayDates || [],
      ...(typeof r.allowDelay === 'boolean' ? { allowDelay: r.allowDelay } : {})
    }));
    WG = data.weekGoals || {}; MG = data.monthGoals || {};
    DG = (data.deadlineGoals || []).map(g => ({ ...g, id: g.id || uuid(), priority: g.priority || 'medium', done: !!g.done, completedAt: g.completedAt || '' }));
    SO = data.scheduleOverrides || {};
    SC = data.scheduleConfig || { disabledCourseIds: [] };
    if (!Array.isArray(SC.disabledCourseIds)) SC.disabledCourseIds = [];
    R = data.reflections || {};
    A = (data.anniversaries || []).map(normAnniv).filter(Boolean);
    LS = normalizeLS(data.learningState || {});
    rawSet('tasks', T); rawSet('recurringTasks', RT); rawSet('weekGoals', WG); rawSet('monthGoals', MG);
    rawSet('deadlineGoals', DG); rawSet('scheduleOverrides', SO); rawSet('scheduleConfig', SC);
    rawSet('reflections', R); rawSet('anniversaries', A); rawSet('reviewNotes', data.reviewNotes || {});
    if (data.pomodoroReviews && typeof data.pomodoroReviews === 'object') {
      rawSet('pomodoroReviews', data.pomodoroReviews);
    }
    rawSet('learningState', LS);
    if (window.SuiwindRPG) {
      window.SuiwindRPG.loadSnapshotState(data.rpgState || null, LS);
      rawSet('rpgState', window.SuiwindRPG.getState());
    } else if (data.rpgState) {
      rawSet('rpgState', data.rpgState);
    }
    if (restoreWealth && normalizedWealth) rawSet('wealthLedger', normalizedWealth);
    if (data.ncre2Wps && typeof data.ncre2Wps === 'object') {
      const nextNcre = fromCloud ? mergeNcreState(rawGet('ncre2Wps', null), data.ncre2Wps) : mergeNcreState(null, data.ncre2Wps);
      rawSet('ncre2Wps', nextNcre);
    }
  } finally { syncSuppressed = false; }
  syncTimerLoop(); renderCal(); renderSide(); renderStreak(); renderLearningSummary();
  if (restoreWealth) window.dispatchEvent(new Event('suzhang:change'));
  if (data.ncre2Wps) window.dispatchEvent(new Event('ncre2:cloud'));
}

function getBackups() { try { const a = JSON.parse(localStorage.getItem(BACKUP_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } }
function createBackup(reason = '手动快照', quiet = false) {
  const arr = getBackups();
  arr.unshift({ id: uuid(), reason, dateKey: todayKey(), createdAt: isoNow(), data: snapshotData() });
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify(arr.slice(0, 7))); } catch {}
  renderBackups();
  if (!quiet) toast('已创建内部快照', true);
}
function renderBackups() {
  const el = $('#backupHistoryList'); if (!el) return;
  const arr = getBackups();
  if (!arr.length) { el.innerHTML = '<div class="small">暂无内部快照。</div>'; return; }
  el.innerHTML = arr.map(x => `
    <div class="log-row log-row-3col">
      <span class="small"><b>${esc(x.reason)}</b> · ${bjDateTime(x.createdAt)}</span>
      <button class="btn sm ghost" data-brestore="${x.id}" type="button">恢复</button>
      <button class="x" data-bdel="${x.id}" type="button" aria-label="删除">${ico('x', 'ico-sm')}</button>
    </div>`).join('');
  document.querySelectorAll('[data-brestore]').forEach(b => {
    b.onclick = () => {
      const item = getBackups().find(x => x.id === b.dataset.brestore);
      if (!item || !confirm(`恢复「${item.reason}」快照？`)) return;
      createBackup('恢复前自动留档', true);
      applySnapshot(item.data);
      toast('快照已恢复', true);
    };
  });
  document.querySelectorAll('[data-bdel]').forEach(b => {
    b.onclick = () => {
      localStorage.setItem(BACKUP_KEY, JSON.stringify(getBackups().filter(x => x.id !== b.dataset.bdel)));
      renderBackups();
    };
  });
}

let sb = null, sbUser = null;
let syncInFlight = 'idle'; // 'idle' | 'upload' | 'pull'
let pendingUpload = false, pendingPull = false;
let syncRetryTimer = null, syncRetryCount = 0;
let pollTimer = null, realtimeSub = null, realtimeConnected = false;
let sessionSyncedOnce = false, sessionBackedUpOnce = false;
let lastKnownRemoteWealth = undefined;
let lastKnownRemoteSideFields = {};
let deferredRemotePayload = null;
let lastWakeAt = 0;
let profileBarDismissed = false;
const SYNC_RETRY_DELAYS = [3000, 8000, 20000, 45000];
const syncDeviceId = (() => {
  try {
    let id = localStorage.getItem('zx_syncDeviceId');
    if (!id) { id = uuid(); localStorage.setItem('zx_syncDeviceId', id); }
    return id;
  } catch { return uuid(); }
})();
const wealthCloudEnabled = () => !!sbUser && rawGet('wealthSyncEnabled', false) && rawGet('wealthSyncOwner', '') === sbUser.id;
const cloudCfg = () => S.g('cloudConfig', { url: '', key: '' });
const syncMeta = () => S.g('syncMeta', { localUpdatedAt: '', lastSyncedAt: '', lastSyncedCloudAt: '', lastSyncedCalendarAt: '', cloudUpdatedAt: '', conflict: false, dirty: false });
function saveSyncMeta(p) { const n = { ...syncMeta(), ...p }; rawSet('syncMeta', n); renderSyncMeta(); return n; }
function bjDateTimeSec(v) { const p = bjParts(v); return p ? `${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}` : '—'; }
function bjHHMM(v) { const p = bjParts(v); return p ? `${p.hour}:${p.minute}` : ''; }
function setCloudStatus(st, txt) {
  const dot = $('#cloudDot');
  if (dot) {
    const cls = st === 'on' ? 'on' : st === 'busy' ? 'busy' : st === 'warn' ? 'warn' : st === 'err' ? 'err' : 'off';
    dot.className = 'cloud-dot ' + cls;
  }
  if ($('#cloudText')) $('#cloudText').textContent = txt;
}
function updateTransportUI() {
  const badge = $('#syncTransportBadge');
  if (!badge) return;
  if (!sbUser) { badge.className = 'sync-transport-pill off'; badge.textContent = '离线'; }
  else if (realtimeConnected) { badge.className = 'sync-transport-pill'; badge.textContent = '实时推送已连'; }
  else { badge.className = 'sync-transport-pill warn'; badge.textContent = '自动轮询中'; }
}
function updateProfileImportBar() {
  const bar = $('#profileImportBar');
  if (!bar) return;
  const hasProfile = !!rawGet('privateProfile', null);
  const show = !document.body.classList.contains('auth-locked') && !!sbUser && !hasProfile && !profileBarDismissed;
  bar.classList.toggle('show', show);
}
function renderSyncMeta() {
  const m = syncMeta();
  if ($('#localUpdatedLabel')) $('#localUpdatedLabel').textContent = bjDateTimeSec(m.localUpdatedAt);
  if ($('#cloudUpdatedLabel')) $('#cloudUpdatedLabel').textContent = bjDateTimeSec(m.cloudUpdatedAt);
  if ($('#syncStateLabel')) {
    $('#syncStateLabel').textContent = m.conflict ? '发现冲突' : (cloudDirty || m.dirty ? '待上传' : (sbUser ? '已连接' : '仅本地'));
  }
  if ($('#syncConflictBox')) $('#syncConflictBox').classList.toggle('show', !!m.conflict);
}
function updateCloudUI() {
  if ($('#accountTitle')) $('#accountTitle').textContent = sbUser ? `已登录 · ${sbUser.email || ''}` : '未登录';
  if ($('#accountInfo')) $('#accountInfo').textContent = sbUser ? '本设备已开启毫秒级自动上传与实时同步。' : '当前数据仅保存在本浏览器。';
  if ($('#privateProfileStatus')) $('#privateProfileStatus').textContent = rawGet('privateProfile', null) ? '已载入（随云同步）' : '未载入';
  if ($('#signOutBtn')) $('#signOutBtn').disabled = !sbUser;
  if ($('#smartSyncBtn')) $('#smartSyncBtn').disabled = !sbUser;
  if ($('#uploadCloud')) $('#uploadCloud').disabled = !sbUser;
  if ($('#downloadCloud')) $('#downloadCloud').disabled = !sbUser;
  updateTransportUI();
  updateProfileImportBar();
  renderSyncMeta();
}
function isLocalEffectivelyEmpty() {
  const hasTasks = Object.keys(T || {}).some(k => (T[k] || []).length > 0);
  const hasRef = Object.keys(R || {}).some(k => reflectHas(R[k]));
  const hasWealth = !!(rawGet('wealthLedger', null)?.entries?.length);
  const hasRpgTx = Object.keys(rawGet('rpgState', null)?.txLedger || {}).length > 0;
  return !hasTasks && !(RT || []).length && !(DG || []).length && !hasRef && !(A || []).length && !hasWealth && !hasRpgTx;
}
function isEditableFocused() {
  const ae = document.activeElement;
  if (!ae || ae.closest('#authGateOverlay')) return false;
  const tag = ae.tagName;
  return (tag === 'TEXTAREA' || (tag === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'file'].includes(ae.type))) && !ae.readOnly && !ae.disabled;
}
function stopRealtimeAndPolling() {
  clearInterval(pollTimer); pollTimer = null;
  if (realtimeSub) { try { realtimeSub.close(); } catch {} realtimeSub = null; }
  realtimeConnected = false;
  updateTransportUI();
}
function restartPolling() {
  clearInterval(pollTimer); pollTimer = null;
  if (!sb || !sbUser || document.hidden) return;
  const interval = realtimeConnected ? 25000 : 8000;
  pollTimer = setInterval(() => {
    if (!document.hidden && sb && sbUser && syncInFlight === 'idle' && !cloudDirty && !syncMeta().conflict) {
      pullCloudIfNewer({ auto: true, reason: 'poll' });
    }
  }, interval);
}
function startRealtimeAndPolling() {
  stopRealtimeAndPolling();
  if (!sb || !sbUser) return;
  if (sb.realtime?.subscribe) {
    realtimeSub = sb.realtime.subscribe('suiwind-sync-' + sbUser.id, (ev, pl) => {
      if (ev === 'sync_ping' && pl?.device_id !== syncDeviceId) {
        if (!document.hidden) pullCloudIfNewer({ auto: true, reason: 'realtime' });
      }
    }, (st) => {
      realtimeConnected = st === 'connected';
      updateTransportUI();
      restartPolling();
    });
  }
  restartPolling();
}
function initSupabase() {
  const c = cloudCfg();
  stopRealtimeAndPolling();
  if (!c.url || !c.key || !window.supabase) {
    sb = null; sbUser = null; setCloudStatus('off', '仅本地'); updateCloudUI(); return;
  }
  try {
    sb = window.supabase.createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true } });
    sb.auth.getSession().then(({ data }) => {
      sbUser = data?.session?.user || null;
      if (sbUser) {
        setCloudStatus('busy', '同步中…');
        updateCloudUI();
        startRealtimeAndPolling();
        if (cloudDirty || syncMeta().dirty) uploadCloud({ silent: true });
        else pullCloudIfNewer({ auto: true, reason: 'startup' });
      } else {
        setCloudStatus('off', '未登录');
        updateCloudUI();
        lockToAuthGate();
      }
    });
  } catch { sb = null; sbUser = null; setCloudStatus('err', '配置错误'); updateCloudUI(); }
}
function cacheRemoteSideFields(remotePayload) {
  if (!remotePayload || typeof remotePayload !== 'object') return;
  ['wealthLedger', 'wealthUpdatedAt', 'ncre2Wps', 'rpgState', 'privateProfile'].forEach(k => {
    if (remotePayload[k] !== undefined) lastKnownRemoteSideFields[k] = remotePayload[k];
  });
  if (remotePayload.wealthLedger !== undefined) lastKnownRemoteWealth = remotePayload.wealthLedger;
}
function buildUploadPayload(remotePayload, stamp) {
  const payload = snapshotData();
  const src = (remotePayload && typeof remotePayload === 'object') ? remotePayload : lastKnownRemoteSideFields;
  ['wealthLedger', 'wealthUpdatedAt', 'ncre2Wps', 'rpgState', 'privateProfile'].forEach(k => {
    if (src[k] !== undefined) payload[k] = src[k];
  });
  payload.calendarUpdatedAt = stamp || isoNow();
  return { payload, localLedger: payload.wealthLedger, enabled: false, diverged: false };
}
function scheduleRetryUpload() {
  clearTimeout(syncRetryTimer);
  const delay = SYNC_RETRY_DELAYS[Math.min(syncRetryCount++, SYNC_RETRY_DELAYS.length - 1)];
  syncRetryTimer = setTimeout(() => {
    if (sb && sbUser && cloudDirty && !syncMeta().conflict) uploadCloud({ silent: true });
  }, delay);
}
async function uploadCloud(opts = false) {
  const o = typeof opts === 'boolean' ? { silent: opts } : (opts || {});
  const silent = !!o.silent, force = !!o.force, keepalive = !!o.keepalive;
  if (!sb || !sbUser) { if (!silent) alert('请先登录云端账号。'); return; }
  if (syncInFlight !== 'idle') { pendingUpload = true; return; }
  syncInFlight = 'upload';
  clearTimeout(syncRetryTimer);
  setCloudStatus('busy', '同步中…');
  try {
    const userId = sbUser.id;
    const m = syncMeta();
    const remote = await sb.from('calendar_state').select('payload,updated_at').eq('user_id', userId).maybeSingle();
    if (remote.error || sbUser?.id !== userId) {
      setCloudStatus('warn', '待重试'); if (!silent) alert(remote.error?.message || '登录状态已改变'); scheduleRetryUpload(); return;
    }
    const remoteData = remote.data;
    if (remoteData?.payload) cacheRemoteSideFields(remoteData.payload);
    const baseCalAt = m.lastSyncedCalendarAt || m.lastSyncedCloudAt || '';
    const remoteCalAt = remoteData?.payload?.calendarUpdatedAt || remoteData?.updated_at || '';
    const calDiverged = !force && !!remoteCalAt && !!baseCalAt && remoteCalAt > baseCalAt;
    if (calDiverged) {
      createBackup('冲突前自动留档', true);
      saveSyncMeta({ cloudUpdatedAt: remoteData.updated_at, conflict: true, dirty: true });
      setCloudStatus('err', '有冲突');
      if (!silent) toast('云端日历有更新内容，请点击云同步状态确认合并方式');
      return;
    }
    const stamp = isoNow();
    const { payload, localLedger, enabled, diverged } = buildUploadPayload(remoteData?.payload, stamp);
    const { error } = await sb.from('calendar_state').upsert({ user_id: userId, payload, updated_at: stamp }, { onConflict: 'user_id', keepalive }).select('updated_at').single();
    if (error) {
      setCloudStatus('warn', '待重试');
      if (!silent) alert(error.message);
      scheduleRetryUpload();
      return;
    }
    saveSyncMeta({ lastSyncedCloudAt: stamp, lastSyncedCalendarAt: stamp, cloudUpdatedAt: stamp, lastSyncedAt: stamp, localUpdatedAt: stamp, conflict: false, dirty: false });
    if (enabled && localLedger && !diverged) {
      lastKnownRemoteWealth = localLedger;
      rawSet('wealthCloudBase', { ...rawGet('wealthCloudBase', {}), [userId]: localLedger.revision });
    }
    cloudDirty = false;
    sessionSyncedOnce = true;
    syncRetryCount = 0;
    setCloudStatus('on', '已同步 · ' + bjHHMM(stamp));
    realtimeSub?.send('sync_ping', { updated_at: stamp, device_id: syncDeviceId });
    window.dispatchEvent(new Event('suzhang:cloud'));
    window.dispatchEvent(new Event('ncre2:cloud'));
    if (!silent) toast(diverged ? '日历已上传，锦账存在版本冲突，未覆盖' : '已上传到云端', true);
  } finally {
    syncInFlight = 'idle';
    if (pendingUpload) { pendingUpload = false; scheduleCloudSync({ immediate: true }); }
    else if (pendingPull) { pendingPull = false; pullCloudIfNewer({ auto: true, reason: 'queued' }); }
  }
}
function flushUploadOnHide() {
  clearTimeout(syncTimer); clearTimeout(syncMaxWaitTimer);
  if (!cloudDirty || !sb || !sbUser || syncMeta().conflict) return;
  uploadCloud({ silent: true, keepalive: true });
}
async function pullCloudIfNewer(opts = {}) {
  const auto = opts.auto !== false, force = !!opts.force, reason = opts.reason || 'manual';
  if (!sb || !sbUser) { if (!auto) alert('请先登录云端账号。'); return; }
  if (syncInFlight !== 'idle') { pendingPull = true; return; }
  syncInFlight = 'pull';
  if (force || reason === 'login' || reason === 'manual') setCloudStatus('busy', '拉取中…');
  try {
    const userId = sbUser.id;
    const m = syncMeta();
    if (auto && !force && sessionSyncedOnce && m.lastSyncedCloudAt) {
      const probe = await sb.from('calendar_state').select('updated_at').eq('user_id', userId).maybeSingle();
      if (probe.error) { setCloudStatus('warn', '同步受阻'); return; }
      if (!probe.data?.updated_at || probe.data.updated_at === m.lastSyncedCloudAt) {
        setCloudStatus('on', '已同步 · ' + bjHHMM(m.lastSyncedCloudAt));
        return;
      }
    }
    const { data, error } = await sb.from('calendar_state').select('payload,updated_at').eq('user_id', userId).maybeSingle();
    if (error) { setCloudStatus('warn', '拉取失败'); if (!auto) alert(error.message); return; }
    if (!data?.payload) {
      sessionSyncedOnce = true;
      if (!auto) alert('云端暂无数据。');
      else if (cloudDirty || m.dirty || !isLocalEffectivelyEmpty()) { cloudDirty = true; uploadCloud({ silent: true }); }
      else setCloudStatus('on', '已连接');
      return;
    }
    cacheRemoteSideFields(data.payload);
    const remoteCalAt = data.payload.calendarUpdatedAt || data.updated_at || '';
    const baseCalAt = m.lastSyncedCalendarAt || m.lastSyncedCloudAt || '';
    if (!force && auto && data.payload.calendarUpdatedAt && baseCalAt && remoteCalAt === baseCalAt) {
      sessionSyncedOnce = true;
      saveSyncMeta({ lastSyncedCloudAt: data.updated_at, cloudUpdatedAt: data.updated_at });
      setCloudStatus('on', '已同步 · ' + bjHHMM(data.updated_at));
      return;
    }
    if (force) {
      createBackup('下载云端前', true);
      if (!confirm('将使用云端数据覆盖当前本机数据（本机已自动备份快照），继续吗？')) {
        setCloudStatus('on', '已同步'); return;
      }
    } else if (auto) {
      if (data.updated_at && data.updated_at === m.lastSyncedCloudAt && !cloudDirty) {
        sessionSyncedOnce = true;
        setCloudStatus('on', '已同步 · ' + bjHHMM(data.updated_at));
        return;
      }
      if ((cloudDirty || m.dirty) && data.updated_at !== m.lastSyncedCloudAt) {
        if (reason === 'login' && isLocalEffectivelyEmpty()) {
          // 首次登录且本机为空，直接无冲突恢复云端
        } else {
          createBackup('冲突前自动留档', true);
          saveSyncMeta({ cloudUpdatedAt: data.updated_at, conflict: true, dirty: true });
          setCloudStatus('err', '有冲突');
          toast('检测到双端均有修改，已暂停覆盖，请点云同步状态确认');
          return;
        }
      }
      if (isEditableFocused()) {
        deferredRemotePayload = data;
        document.addEventListener('focusout', () => {
          setTimeout(() => {
            if (deferredRemotePayload && !isEditableFocused()) {
              const d = deferredRemotePayload; deferredRemotePayload = null;
              applyRemoteData(d, userId, true);
            }
          }, 120);
        }, { once: true });
        return;
      }
    }
    applyRemoteData(data, userId, auto && !force);
    if (!auto || force) toast('云端数据已恢复', true);
    else if (reason !== 'startup' || !m.lastSyncedCloudAt) toast('已自动同步云端最新数据', true);
  } finally {
    syncInFlight = 'idle';
    if (pendingUpload) { pendingUpload = false; uploadCloud({ silent: true }); }
    else if (pendingPull) { pendingPull = false; pullCloudIfNewer({ auto: true, reason: 'queued' }); }
  }
}
function applyRemoteData(data, userId, quietBackup = false) {
  if (!sessionBackedUpOnce) {
    createBackup('云端同步前留档', true);
    sessionBackedUpOnce = true;
  } else if (!quietBackup) {
    createBackup('下载云端前', true);
  }
  applySnapshot(data.payload, true);
  if (wealthCloudEnabled() && data.payload.wealthLedger) {
    rawSet('wealthCloudBase', { ...rawGet('wealthCloudBase', {}), [userId]: data.payload.wealthLedger.revision });
    rawSet('wealthCloudNotice', ''); window.dispatchEvent(new Event('suzhang:cloud'));
  }
  cloudDirty = false;
  sessionSyncedOnce = true;
  syncRetryCount = 0;
  const calStamp = data.payload.calendarUpdatedAt || data.updated_at;
  saveSyncMeta({ lastSyncedCloudAt: data.updated_at, lastSyncedCalendarAt: calStamp, cloudUpdatedAt: data.updated_at, lastSyncedAt: isoNow(), localUpdatedAt: data.updated_at, conflict: false, dirty: false });
  setCloudStatus('on', '已同步 · ' + bjHHMM(data.updated_at));
}
async function downloadCloud() { return pullCloudIfNewer({ auto: false, force: true, reason: 'manual' }); }
async function smartSyncNow() {
  if (!sb || !sbUser) { alert('请先登录云端账号。'); return; }
  if (cloudDirty || syncMeta().dirty) await uploadCloud({ silent: false });
  else await pullCloudIfNewer({ auto: true, reason: 'manual_smart' });
}
function markCloudDirty() { cloudDirty = true; }
function scheduleCloudSync(opts = {}) {
  clearTimeout(syncTimer);
  if (opts?.immediate) {
    clearTimeout(syncMaxWaitTimer); syncMaxWaitTimer = null;
    if (sb && sbUser && !syncMeta().conflict) uploadCloud({ silent: true });
    return;
  }
  if (sb && sbUser && !syncMeta().conflict) setCloudStatus('warn', '待上传');
  const delay = opts?.typing ? 1200 : 600;
  syncTimer = setTimeout(() => {
    clearTimeout(syncMaxWaitTimer); syncMaxWaitTimer = null;
    if (sb && sbUser && !syncMeta().conflict) uploadCloud({ silent: true });
  }, delay);
  if (opts?.typing && !syncMaxWaitTimer) {
    syncMaxWaitTimer = setTimeout(() => {
      syncMaxWaitTimer = null; clearTimeout(syncTimer);
      if (sb && sbUser && !syncMeta().conflict) uploadCloud({ silent: true });
    }, 4000);
  }
}

/* ===== 私人空间登录门禁 ===== */
function lockToAuthGate(msg = '') {
  document.body.classList.add('auth-locked');
  const ov = $('#authGateOverlay');
  if (!ov) return;
  ov.classList.add('show');
  const c = cloudCfg();
  if ($('#gateSbUrl')) $('#gateSbUrl').value = c.url || '';
  if ($('#gateSbKey')) $('#gateSbKey').value = c.key || '';
  if ($('#gateConfigDetails')) $('#gateConfigDetails').open = !(c.url && c.key);
  if ($('#gateStatus')) { $('#gateStatus').textContent = msg; $('#gateStatus').className = 'auth-gate-status'; }
  updateProfileImportBar();
}
function unlockAuthGate() {
  document.body.classList.remove('auth-locked');
  $('#authGateOverlay')?.classList.remove('show');
  updateProfileImportBar();
}
function initAuthGate() {
  const c = cloudCfg();
  const hasSession = !!(c.url && c.key && sb?.auth?.getSessionSync?.()?.access_token || c.url && c.key && sb?.auth?.getSessionSync?.()?.refresh_token);
  if (hasSession) {
    unlockAuthGate();
  } else {
    lockToAuthGate();
  }
  const form = $('#authGateForm');
  if (form && !form._bound) {
    form._bound = true;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const url = ($('#gateSbUrl')?.value || '').trim();
      const key = ($('#gateSbKey')?.value || '').trim();
      const email = ($('#gateEmail')?.value || '').trim();
      const password = $('#gatePassword')?.value || '';
      const st = $('#gateStatus');
      if (!url || !key) {
        if ($('#gateConfigDetails')) $('#gateConfigDetails').open = true;
        if (st) { st.textContent = '请先填写 Supabase Project URL 和 anon key。'; st.className = 'auth-gate-status err'; }
        return;
      }
      if (st) { st.textContent = '正在验证并解锁…'; st.className = 'auth-gate-status'; }
      rawSet('cloudConfig', { url, key });
      if ($('#sbUrl')) $('#sbUrl').value = url;
      if ($('#sbKey')) $('#sbKey').value = key;
      try {
        sb = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          if (st) { st.textContent = error.message || '登录失败'; st.className = 'auth-gate-status err'; }
          return;
        }
        sbUser = data?.user || data?.session?.user || null;
        unlockAuthGate();
        setCloudStatus('busy', '拉取中…');
        updateCloudUI();
        startRealtimeAndPolling();
        await pullCloudIfNewer({ auto: true, reason: 'login' });
        toast('欢迎回来，日历已解锁', true);
      } catch (err) {
        if (st) { st.textContent = err?.message || '连接配置无效'; st.className = 'auth-gate-status err'; }
      }
    });
  }
}

/* ===== 主题、双风格切换、纪念日、通知、SW ===== */
function getStyle() {
  try {
    const v = localStorage.getItem('zx_style');
    if (v === 'emerald' || v === 'emerald-soft' || v === 'ink') return v;
  } catch {}
  return 'emerald';
}
function getGrain() {
  try {
    return localStorage.getItem('zx_grain') === 'off' ? 'off' : 'on';
  } catch {}
  return 'on';
}
function updateMetaThemeColor() {
  const st = document.documentElement.getAttribute('data-style') || 'emerald';
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', st === 'ink' ? (dark ? '#121412' : '#F3F0E8') : (dark ? '#091B14' : '#0D2D21'));
}
function syncStyleControls() {
  const st = document.documentElement.getAttribute('data-style') || 'emerald';
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const grain = document.documentElement.getAttribute('data-grain') === 'off' ? 'off' : 'on';
  const shortLabel = st === 'ink' ? (dark ? '墨本暗' : '墨本原版') : dark ? '午夜绿' : st === 'emerald-soft' ? '柔光绿' : '祖母绿';
  if ($('#styleSwitchLabel')) $('#styleSwitchLabel').textContent = shortLabel;
  if ($('#szStyleLabel')) $('#szStyleLabel').textContent = shortLabel;
  const activeId = st === 'ink' ? (dark ? 'ink-dark' : 'ink-light') : dark ? 'emerald-dark' : st;
  const pop = $('#styleMenuPopover');
  if (pop) {
    pop.querySelectorAll('[data-style-preset]').forEach(el => {
      const on = el.dataset.stylePreset === activeId;
      el.setAttribute('aria-checked', String(on));
      const chk = el.querySelector('.sm-chk');
      if (chk) chk.textContent = on ? '✓' : '';
    });
    const gBadge = pop.querySelector('[data-grain-badge]');
    if (gBadge) gBadge.textContent = grain === 'off' ? '已关闭' : '已开启';
  }
}
function applyStyle(styleName) {
  const next = styleName === 'emerald-soft' || styleName === 'ink' ? styleName : 'emerald';
  document.documentElement.setAttribute('data-style', next);
  try {
    localStorage.setItem('zx_style', next);
    if (next !== 'ink') localStorage.setItem('zx_last_emerald_style', next);
  } catch {}
  updateMetaThemeColor();
  syncStyleControls();
}
function applyGrain(grainMode) {
  const g = grainMode === 'off' ? 'off' : 'on';
  document.documentElement.setAttribute('data-grain', g);
  try { localStorage.setItem('zx_grain', g); } catch {}
  syncStyleControls();
}
function applyTheme(t) {
  const dark = t === 'dark';
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  try { localStorage.setItem('zx_theme', dark ? 'dark' : 'light'); } catch {}
  updateMetaThemeColor();
  if ($('#themeToggleIcon')) $('#themeToggleIcon').innerHTML = ico(dark ? 'sun' : 'moon');
  if ($('#xlrThemeIcon')) $('#xlrThemeIcon').innerHTML = ico(dark ? 'sun' : 'moon');
  syncStyleControls();
}
function closeStyleMenu() {
  const pop = $('#styleMenuPopover');
  if (pop) pop.hidden = true;
  if ($('#styleSwitchBtn')) $('#styleSwitchBtn').setAttribute('aria-expanded', 'false');
  if ($('#szStyleBtn')) $('#szStyleBtn').setAttribute('aria-expanded', 'false');
}
function ensureStyleMenu() {
  let pop = $('#styleMenuPopover');
  if (pop) return pop;
  pop = document.createElement('div');
  pop.id = 'styleMenuPopover';
  pop.className = 'style-menu-popover';
  pop.setAttribute('role', 'menu');
  pop.hidden = true;
  const presets = [
    { id: 'emerald', label: '祖母绿 · 日间宣纸', style: 'emerald', theme: 'light', swatch: 'linear-gradient(135deg,#143F2F 54%,#EAECE3 54%)' },
    { id: 'emerald-soft', label: '祖母绿 · 傍晚柔光', style: 'emerald-soft', theme: 'light', swatch: 'linear-gradient(135deg,#143F2F 54%,#DFE4D8 54%)' },
    { id: 'emerald-dark', label: '午夜祖母绿 · 深色', style: 'emerald', theme: 'dark', swatch: 'linear-gradient(135deg,#091B14 54%,#D6B87A 54%)' },
    { id: 'ink-light', label: '时令墨本 · 原版浅色', style: 'ink', theme: 'light', swatch: 'linear-gradient(135deg,#2F4A3E 54%,#F3F0E8 54%)' },
    { id: 'ink-dark', label: '时令墨本 · 原版暗色', style: 'ink', theme: 'dark', swatch: 'linear-gradient(135deg,#121412 54%,#A3C4AE 54%)' }
  ];
  pop.innerHTML = `<div class="sm-head">视觉风格切换</div>${presets.map(p => `<button type="button" class="sm-item" role="menuitemradio" aria-checked="false" data-style-preset="${p.id}" data-s="${p.style}" data-t="${p.theme}"><span class="sm-left"><i class="sm-swatch" style="background:${p.swatch}"></i><span>${p.label}</span></span><span class="sm-chk"></span></button>`).join('')}<div class="sm-sep"></div><button type="button" class="sm-item" role="menuitem" data-style-action="grain"><span class="sm-left"><span>棉纸微粒纹理</span></span><span class="sm-badge" data-grain-badge>已开启</span></button><div class="sm-hint"><span>原版 ⇄ 祖母绿快切</span><span>Alt+Shift+G</span></div>`;
  pop.addEventListener('click', e => {
    const item = e.target.closest('[data-style-preset]');
    if (item) {
      applyStyle(item.dataset.s);
      applyTheme(item.dataset.t);
      closeStyleMenu();
      return;
    }
    if (e.target.closest('[data-style-action="grain"]')) {
      applyGrain(getGrain() === 'off' ? 'on' : 'off');
    }
  });
  document.body.appendChild(pop);
  return pop;
}
function toggleStyleMenu(anchorBtn) {
  const pop = ensureStyleMenu();
  const wasOpen = !pop.hidden && pop._anchor === anchorBtn;
  closeStyleMenu();
  if (wasOpen || !anchorBtn) return;
  setMoreMenuOpen(false);
  syncStyleControls();
  pop._anchor = anchorBtn;
  pop.hidden = false;
  anchorBtn.setAttribute('aria-expanded', 'true');
  const r = anchorBtn.getBoundingClientRect();
  const pw = pop.offsetWidth || 226;
  const left = Math.min(Math.max(10, r.right - pw), Math.max(10, window.innerWidth - pw - 10));
  pop.style.left = Math.round(left) + 'px';
  pop.style.top = Math.round(r.bottom + 8) + 'px';
}
function quickToggleStyle() {
  const cur = document.documentElement.getAttribute('data-style') || 'emerald';
  if (cur === 'ink') {
    let lastEm = 'emerald';
    try {
      const saved = localStorage.getItem('zx_last_emerald_style');
      if (saved === 'emerald-soft' || saved === 'emerald') lastEm = saved;
    } catch {}
    applyStyle(lastEm);
    toast('已切换：祖母绿高定', true);
  } else {
    applyStyle('ink');
    toast('已切换：时令墨本（原版）', true);
  }
}

function renderAnnivManage() {
  const el = $('#annivManage');
  el.innerHTML = A.length ? A.map(a => {
    const targetDate = nextAnnivDate(a) || a.date;
    let sub = `${a.date}${a.repeat ? ' · 每年重复' : ''}`;
    if (a.calendar === 'lunar') {
      const lText = lunarLabel(a.lunarMonth, a.lunarDay, a.lunarLeap, a.repeat ? 0 : a.lunarYear);
      sub = a.repeat
        ? `农历${lText} · 每年重复${targetDate ? ` · 下次 ${targetDate}` : ''}`
        : `农历${lText}${targetDate ? ` · 公历 ${targetDate}` : ''}`;
    }
    const badge = a.calendar === 'lunar' ? '<span class="anniv-tag-lunar">农历</span>' : '';
    return `
    <div class="log-row log-row-3col">
      <div><b>${ico('heart', 'ico-sm ico-seal')} ${esc(a.name)} ${badge}</b><div class="small">${esc(sub)}</div></div>
      <span class="pill info">${targetDate ? countdownText(targetDate) : '—'}</span>
      <button class="x" data-adel="${a.id}" type="button" aria-label="删除">${ico('x', 'ico-sm')}</button>
    </div>`;
  }).join('') : '<div class="small">暂无纪念日。</div>';
  document.querySelectorAll('[data-adel]').forEach(b => {
    b.onclick = () => { A = A.filter(x => x.id !== b.dataset.adel); S.s('anniversaries', A); renderAnnivManage(); renderCal(); renderSide(); };
  });
}

function updateNotifyUI() {
  const lb = $('#notifyBtn')?.querySelector('.notify-label');
  if (!lb || !('Notification' in window)) return;
  lb.textContent = Notification.permission === 'granted' ? '提醒已开启' : '开启提醒';
}

function setupSW() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  let waiting = null;
  $('#swUpdateApplyBtn').onclick = () => { if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' }); else location.reload(); };
  $('#swUpdateDismissBtn').onclick = () => $('#swUpdateBar').classList.remove('show');
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
  navigator.serviceWorker.register('./sw.js').then(reg => {
    if (reg.waiting) { waiting = reg.waiting; $('#swUpdateBar').classList.add('show'); }
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      if (nw) nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) { waiting = nw; $('#swUpdateBar').classList.add('show'); } });
    });
  }).catch(() => {});
}

/* ===== 事件绑定 ===== */
function setMoreMenuOpen(open) {
  const dd = $('#moreMenuDropdown'), btn = $('#moreMenuBtn');
  if (!dd) return;
  if (open) closeStyleMenu();
  dd.classList.toggle('open', open);
  if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function bindEvents() {
  document.addEventListener('click', e => {
    if (!e.target.closest('.more-menu-wrap')) setMoreMenuOpen(false);
    if (!e.target.closest('#styleMenuPopover') && !e.target.closest('#styleSwitchBtn') && !e.target.closest('#szStyleBtn')) closeStyleMenu();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented) {
      closeStyleMenu();
      setMoreMenuOpen(false);
      ['learningModal', 'reviewModal', 'cloudModal', 'scheduleModal', 'repeatActionModal', 'taskEditModal', 'taskDelayModal', 'modal', 'aiModal', 'searchModal', 'eveningGuardModal'].forEach(id => $('#' + id)?.classList.remove('show'));
      pendingDelayTask = null;
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key || '').toLowerCase() === 'k') {
      e.preventDefault();
      openSearchModal();
    }
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyG' || String(e.key || '').toLowerCase() === 'g')) {
      e.preventDefault();
      quickToggleStyle();
    }
  });
  window.addEventListener('resize', closeStyleMenu);

  $('#themeToggleBtn').onclick = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  if ($('#styleSwitchBtn')) $('#styleSwitchBtn').onclick = e => { e.stopPropagation(); toggleStyleMenu(e.currentTarget); };
  if ($('#szStyleBtn')) $('#szStyleBtn').onclick = e => { e.stopPropagation(); toggleStyleMenu(e.currentTarget); };
  $('#moreMenuBtn').onclick = e => {
    e.stopPropagation();
    setMoreMenuOpen(!$('#moreMenuDropdown').classList.contains('open'));
  };

  $('#prevBtn').onclick = () => { view.setMonth(view.getMonth() - 1); renderCal(true); };
  $('#nextBtn').onclick = () => { view.setMonth(view.getMonth() + 1); renderCal(true); };
  $('#todayBtn').onclick = () => { sel = todayDate(); view = new Date(sel.getFullYear(), sel.getMonth(), 1); renderCal(true); renderSide(); };
  $('#yearSelect').onchange = e => { const y = Number(e.target.value); view = new Date(y, view.getMonth(), 1, 12); sel = new Date(y, view.getMonth(), 1, 12); renderCal(true); renderSide(); };

  document.querySelectorAll('[data-side-tab]').forEach(b => { b.onclick = () => setSideTab(b.dataset.sideTab); });

  // 任务与期限
  const doAddTask = () => {
    const v = $('#taskInput').value.trim(); if (!v) return;
    const item = { id: uuid(), text: v, priority: $('#priority').value, reminder: $('#reminder').value || '', repeat: $('#repeat').value, done: false };
    if (item.repeat === 'none') {
      const k = fmt(sel); T[k] = T[k] || []; T[k].push(item); S.s('tasks', T);
    } else {
      const startVal = $('#repeatStart')?.value || '';
      const startDate = dateOk(startVal) ? startVal : fmt(sel);
      const endDate = $('#repeatEnd')?.value || '';
      if (endDate && (!dateOk(endDate) || endDate < startDate)) { toast('截止日期不能早于开始日期'); return; }
      const seqRes = buildSeqConfig(v, !!$('#repeatAutoSeq')?.checked, $('#repeatSeqStart')?.value, $('#repeatSeqStep')?.value, $('#repeatSeqMax')?.value, readEnabledSeqIndices($('#repeatSeqItems')));
      if (seqRes.error) { toast(seqRes.error); return; }
      const recObj = { ...item, startDate, endDate, doneDates: [], skipDates: [], delayDates: [], allowDelay: !!$('#repeatAllowDelay')?.checked };
      if (seqRes.seq) recObj.seq = seqRes.seq;
      RT.push(recObj); S.s('recurringTasks', RT);
    }
    $('#taskInput').value = ''; $('#reminder').value = ''; $('#repeat').value = 'none';
    if ($('#repeatStart')) $('#repeatStart').value = fmt(sel);
    $('#repeatEnd').value = ''; $('#repeatEndWrap').hidden = true;
    if ($('#repeatAutoSeq')) $('#repeatAutoSeq').checked = false;
    if ($('#repeatAllowDelay')) { $('#repeatAllowDelay').checked = false; $('#repeatAllowDelay').dataset.userEdited = '0'; }
    if ($('#repeatSeqItems')) { $('#repeatSeqItems').hidden = true; $('#repeatSeqItems').innerHTML = ''; $('#repeatSeqItems').dataset.tokenCount = '0'; }
    if ($('#repeatSeqStart')) { $('#repeatSeqStart').value = '1'; $('#repeatSeqStart').disabled = false; $('#repeatSeqStart').dataset.userEdited = '0'; }
    if ($('#repeatSeqStep')) $('#repeatSeqStep').value = '1';
    if ($('#repeatSeqMax')) $('#repeatSeqMax').value = '';
    if ($('#repeatSeqFields')) $('#repeatSeqFields').hidden = true;
    renderCal(); renderTasks();
  };
  $('#addTask').onclick = doAddTask;
  $('#taskInput').onkeydown = e => { if (e.key === 'Enter') doAddTask(); };
  $('#taskInput').oninput = () => syncComposerSeqUI(true);
  $('#repeat').onchange = () => {
    const isNone = $('#repeat').value === 'none';
    $('#repeatEndWrap').hidden = isNone;
    if (!isNone && $('#repeatStart') && !$('#repeatStart').value) $('#repeatStart').value = fmt(sel);
    if (!isNone) syncComposerSeqUI(true);
  };
  $('#repeatAutoSeq')?.addEventListener('change', () => {
    if ($('#repeatSeqStart')) $('#repeatSeqStart').dataset.userEdited = '0';
    if ($('#repeatAllowDelay') && $('#repeatAllowDelay').dataset.userEdited !== '1' && $('#repeatAutoSeq').checked) {
      $('#repeatAllowDelay').checked = true;
    }
    syncComposerSeqUI(true);
  });
  $('#repeatAllowDelay')?.addEventListener('change', () => {
    $('#repeatAllowDelay').dataset.userEdited = '1';
  });
  $('#repeatSeqStart')?.addEventListener('input', () => {
    $('#repeatSeqStart').dataset.userEdited = '1';
    syncComposerSeqUI(false);
  });
  $('#repeatSeqStep')?.addEventListener('input', () => syncComposerSeqUI(false));
  $('#repeatSeqMax')?.addEventListener('input', () => syncComposerSeqUI(false));

  $('#addDeadline').onclick = () => {
    const text = $('#deadlineInput').value.trim(), dueDate = $('#deadlineDate').value;
    if (!text || !dueDate) { toast('请填写事项名称和截止日期'); return; }
    DG.push({ id: uuid(), text, dueDate, priority: $('#deadlinePriority').value, done: false, createdAt: isoNow(), completedAt: '' });
    S.s('deadlineGoals', DG); $('#deadlineInput').value = ''; renderDeadlines(); renderCal();
  };
  $('#addWeek').onclick = () => {
    const v = $('#weekInput').value.trim(); if (!v) return;
    const k = weekKey(sel); WG[k] = WG[k] || []; WG[k].push({ id: uuid(), text: v, done: false });
    S.s('weekGoals', WG); $('#weekInput').value = ''; renderGoals();
  };
  $('#addMonth').onclick = () => {
    const v = $('#monthInput').value.trim(); if (!v) return;
    const k = monthKey(sel); MG[k] = MG[k] || []; MG[k].push({ id: uuid(), text: v, done: false });
    S.s('monthGoals', MG); $('#monthInput').value = ''; renderGoals();
  };

  // 重复任务弹窗
  const closeRep = () => { pendingRecurring = null; $('#repeatActionModal').classList.remove('show'); };
  $('#closeRepeatAction').onclick = closeRep;
  $('#repeatActionModal').onclick = e => { if (e.target === $('#repeatActionModal')) closeRep(); };
  $('#repeatSkipOne').onclick = () => {
    if (!pendingRecurring) return;
    const r = RT.find(x => x.id === pendingRecurring.task.id);
    if (r) { r.skipDates = [...new Set([...(r.skipDates || []), fmt(pendingRecurring.date)])]; S.s('recurringTasks', RT); }
    closeRep(); renderCal(); renderTasks(); toast('已跳过这一天');
  };
  $('#repeatEndFromHere').onclick = () => {
    if (!pendingRecurring) return;
    const r = RT.find(x => x.id === pendingRecurring.task.id);
    if (r) { const prev = new Date(pendingRecurring.date); prev.setDate(prev.getDate() - 1); r.endDate = fmt(prev); S.s('recurringTasks', RT); }
    closeRep(); renderCal(); renderTasks(); toast('已从今天起结束重复，历史足迹已完整保留', true);
  };
  $('#repeatDeleteAll').onclick = () => {
    if (!pendingRecurring) return;
    const r = RT.find(x => x.id === pendingRecurring.task.id);
    const doneN = (r?.doneDates || []).length;
    const msg = doneN > 0
      ? `确定彻底删除「${pendingRecurring.task.text}」吗？\n\n这会连同过去 ${doneN} 天的历史完成记录与日历足迹一起清空（系统会先自动留存一份内部快照）。\n\n如果只想以后不再出现，点「取消」后改选「从这一天起结束重复」即可保留全部历史足迹。`
      : `确定彻底删除整个重复任务「${pendingRecurring.task.text}」吗？`;
    if (!confirm(msg)) return;
    createBackup('删除重复任务前留档', true);
    RT = RT.filter(x => x.id !== pendingRecurring.task.id); S.s('recurringTasks', RT);
    closeRep(); renderCal(); renderTasks(); toast('已删除重复任务（删前已自动留档快照）');
  };

  // 递进任务温和顺延与延期详情弹窗
  const closeTaskDelay = () => { pendingDelayTask = null; $('#taskDelayModal')?.classList.remove('show'); };
  if ($('#closeTaskDelay')) $('#closeTaskDelay').onclick = closeTaskDelay;
  if ($('#taskDelayModal')) $('#taskDelayModal').onclick = e => { if (e.target === $('#taskDelayModal')) closeTaskDelay(); };

  // 编辑任务弹窗（安全修改与起始日期回溯，绝不丢历史足迹）
  const closeTaskEdit = () => { pendingEditTask = null; $('#taskEditModal')?.classList.remove('show'); };
  if ($('#closeTaskEdit')) $('#closeTaskEdit').onclick = closeTaskEdit;
  if ($('#cancelTaskEdit')) $('#cancelTaskEdit').onclick = closeTaskEdit;
  if ($('#taskEditModal')) $('#taskEditModal').onclick = e => { if (e.target === $('#taskEditModal')) closeTaskEdit(); };
  if ($('#editTaskRepeat')) $('#editTaskRepeat').onchange = syncTaskEditRepeatUI;
  $('#editTaskText')?.addEventListener('input', () => syncEditTaskSeqUI(true));
  $('#editTaskAutoSeq')?.addEventListener('change', () => {
    if ($('#editTaskSeqStart') && $('#editTaskAutoSeq').checked) $('#editTaskSeqStart').dataset.userEdited = '0';
    if ($('#editTaskAllowDelay') && $('#editTaskAllowDelay').dataset.userEdited !== '1' && $('#editTaskAutoSeq').checked) {
      $('#editTaskAllowDelay').checked = true;
    }
    syncEditTaskSeqUI(true);
  });
  $('#editTaskAllowDelay')?.addEventListener('change', () => {
    $('#editTaskAllowDelay').dataset.userEdited = '1';
  });
  $('#editTaskSeqStart')?.addEventListener('input', () => {
    $('#editTaskSeqStart').dataset.userEdited = '1';
    syncEditTaskSeqUI(false);
  });
  $('#editTaskSeqStep')?.addEventListener('input', () => syncEditTaskSeqUI(false));
  $('#editTaskSeqMax')?.addEventListener('input', () => syncEditTaskSeqUI(false));
  const doSaveTaskEdit = () => {
    if (!pendingEditTask) return;
    const text = ($('#editTaskText')?.value || '').trim();
    if (!text) { toast('请填写任务内容'); $('#editTaskText')?.focus(); return; }
    const priority = $('#editTaskPriority')?.value || 'medium';
    const reminder = $('#editTaskReminder')?.value || '';
    const repeat = $('#editTaskRepeat')?.value || 'none';
    const startDate = $('#editTaskStart')?.value || '';
    const endDate = $('#editTaskEnd')?.value || '';

    if (pendingEditTask.recurring) {
      const r = RT.find(x => x.id === pendingEditTask.id);
      if (!r) { closeTaskEdit(); return; }
      const nextRepeat = repeat === 'none' ? (r.repeat || 'daily') : repeat;
      if (!dateOk(startDate)) { toast('请选择有效的开始日期'); return; }
      if (endDate && (!dateOk(endDate) || endDate < startDate)) { toast('截止日期不能早于开始日期'); return; }
      const seqRes = buildSeqConfig(text, !!$('#editTaskAutoSeq')?.checked, $('#editTaskSeqStart')?.value, $('#editTaskSeqStep')?.value, $('#editTaskSeqMax')?.value, readEnabledSeqIndices($('#editTaskSeqItems')));
      if (seqRes.error) { toast(seqRes.error); return; }
      r.text = text;
      r.priority = priority;
      r.reminder = reminder;
      r.repeat = nextRepeat;
      r.startDate = startDate;
      r.endDate = endDate;
      r.allowDelay = !!$('#editTaskAllowDelay')?.checked;
      if (seqRes.seq) r.seq = seqRes.seq;
      else delete r.seq;
      S.s('recurringTasks', RT);
    } else {
      const dk = pendingEditTask.dateKey;
      const list = T[dk] || [];
      const orig = list.find(x => x.id === pendingEditTask.id);
      if (!orig) { closeTaskEdit(); return; }
      if (repeat === 'none') {
        orig.text = text;
        orig.priority = priority;
        orig.reminder = reminder;
        S.s('tasks', T);
      } else {
        const nextStart = dateOk(startDate) ? startDate : dk;
        if (endDate && (!dateOk(endDate) || endDate < nextStart)) { toast('截止日期不能早于开始日期'); return; }
        const seqRes = buildSeqConfig(text, !!$('#editTaskAutoSeq')?.checked, $('#editTaskSeqStart')?.value, $('#editTaskSeqStep')?.value, $('#editTaskSeqMax')?.value, readEnabledSeqIndices($('#editTaskSeqItems')));
        if (seqRes.error) { toast(seqRes.error); return; }
        T[dk] = list.filter(x => x.id !== orig.id);
        if (!T[dk].length) delete T[dk];
        const nextRec = {
          id: orig.id,
          text,
          priority,
          reminder,
          repeat,
          done: false,
          startDate: nextStart,
          endDate,
          doneDates: orig.done ? [dk] : [],
          skipDates: [],
          delayDates: [],
          allowDelay: !!$('#editTaskAllowDelay')?.checked
        };
        if (seqRes.seq) nextRec.seq = seqRes.seq;
        RT.push(nextRec);
        S.s('tasks', T);
        S.s('recurringTasks', RT);
      }
    }
    closeTaskEdit();
    renderCal();
    renderTasks();
    toast('任务已保存，历史足迹完整保留', true);
  };
  if ($('#saveTaskEdit')) $('#saveTaskEdit').onclick = doSaveTaskEdit;
  if ($('#editTaskText')) $('#editTaskText').onkeydown = e => { if (e.key === 'Enter') doSaveTaskEdit(); };

  // 复盘 & 三态精力标
  ['q1', 'q2', 'q3'].forEach(id => { $('#' + id).oninput = saveDraftR; });
  $('#completeReflection').onclick = finishR;
  document.querySelectorAll('#reflectEnergyBar .energy-pill').forEach(btn => {
    btn.onclick = () => {
      const k = fmt(sel);
      const cur = R[k]?.energy || '';
      const next = cur === btn.dataset.energy ? '' : btn.dataset.energy;
      R[k] = { ...(R[k] || {}), energy: next, updatedAt: isoNow() };
      S.s('reflections', R);
      nativeHaptic('tick');
      renderReflectEnergyUI(next);
    };
  });

  // 全局闪电搜索
  let searchScope = 'all';
  const highlightText = (text, q) => {
    if (!q) return esc(text);
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
    return esc(text).replace(re, m => `<mark>${m}</mark>`);
  };
  const renderGlobalSearch = () => {
    const out = $('#globalSearchResults');
    if (!out) return;
    const q = ($('#globalSearchInput')?.value || '').trim().toLowerCase();
    if (!q) {
      out.innerHTML = '<div class="small py-4">输入关键词开始检索历史任务、每日三问、期限事项与纪念日…</div>';
      return;
    }
    const hits = [];
    if (searchScope === 'all' || searchScope === 'tasks') {
      Object.entries(T || {}).forEach(([dk, arr]) => {
        (arr || []).forEach(t => {
          if ((t.text || '').toLowerCase().includes(q)) {
            hits.push({ kind: '单次任务', date: dk, tab: 'tasks', text: t.text, sort: dk });
          }
        });
      });
      (RT || []).forEach(r => {
        if ((r.text || '').toLowerCase().includes(q)) {
          const latest = (r.doneDates || []).slice().sort().pop() || r.startDate || todayKey();
          hits.push({ kind: '重复任务', date: latest, tab: 'tasks', text: `${r.text}（始于 ${r.startDate}，已完成 ${(r.doneDates || []).length} 次）`, sort: latest });
        }
      });
    }
    if (searchScope === 'all' || searchScope === 'reflect') {
      Object.entries(R || {}).forEach(([dk, r]) => {
        const joined = [r?.q1, r?.q2, r?.q3].filter(Boolean).join(' / ');
        if (joined.toLowerCase().includes(q)) {
          hits.push({ kind: '每日复盘', date: dk, tab: 'reflect', text: joined.slice(0, 140), sort: dk });
        }
      });
    }
    if (searchScope === 'all' || searchScope === 'other') {
      (DG || []).forEach(g => {
        if ((g.text || '').toLowerCase().includes(q)) {
          hits.push({ kind: '期限事项', date: g.dueDate, tab: 'tasks', text: g.text, sort: g.dueDate || '' });
        }
      });
      (A || []).forEach(a => {
        if ((a.name || '').toLowerCase().includes(q)) {
          const nd = nextAnnivDate(a) || a.date || todayKey();
          hits.push({ kind: '纪念日', date: nd, tab: 'schedule', text: a.name, sort: nd });
        }
      });
    }
    hits.sort((a, b) => String(b.sort).localeCompare(String(a.sort)));
    if (!hits.length) {
      out.innerHTML = `<div class="small py-4">没有找到包含「${esc(q)}」的记录。</div>`;
      return;
    }
    out.innerHTML = hits.slice(0, 60).map((h, i) => `
      <button type="button" class="search-result-item" data-sidx="${i}">
        <div class="search-result-top"><span class="search-badge">${esc(h.kind)}</span><span>${esc(h.date)}</span></div>
        <div class="search-result-text">${highlightText(h.text, q)}</div>
      </button>`).join('');
    out.querySelectorAll('[data-sidx]').forEach(btn => {
      btn.onclick = () => {
        const h = hits[Number(btn.dataset.sidx)];
        if (!h) return;
        $('#searchModal')?.classList.remove('show');
        if (dateOk(h.date)) {
          sel = parse(h.date);
          view = new Date(sel.getFullYear(), sel.getMonth(), 1, 12);
          renderCal(true);
          renderSide();
        }
        setSideTab(h.tab || 'tasks');
        nativeHaptic('tick');
      };
    });
  };
  function openSearchModal() {
    setMoreMenuOpen(false);
    $('#searchModal')?.classList.add('show');
    renderGlobalSearch();
    setTimeout(() => $('#globalSearchInput')?.focus(), 50);
  }
  $('#searchBtn')?.addEventListener('click', openSearchModal);
  $('#closeSearchModal')?.addEventListener('click', () => $('#searchModal')?.classList.remove('show'));
  $('#searchModal')?.addEventListener('click', e => { if (e.target === $('#searchModal')) $('#searchModal').classList.remove('show'); });
  $('#globalSearchInput')?.addEventListener('input', renderGlobalSearch);
  document.querySelectorAll('[data-search-scope]').forEach(btn => {
    btn.onclick = () => {
      searchScope = btn.dataset.searchScope;
      document.querySelectorAll('[data-search-scope]').forEach(x => x.classList.toggle('active', x === btn));
      renderGlobalSearch();
    };
  });

  // 晚间复盘守护设置弹窗
  $('#eveningGuardBtn')?.addEventListener('click', () => {
    setMoreMenuOpen(false);
    const cfg = getEveningGuardCfg();
    if ($('#eveningGuardEnabled')) $('#eveningGuardEnabled').checked = !!cfg.enabled;
    if ($('#eveningGuardTime')) $('#eveningGuardTime').value = cfg.time || '22:30';
    $('#eveningGuardModal')?.classList.add('show');
  });
  $('#closeEveningGuard')?.addEventListener('click', () => $('#eveningGuardModal')?.classList.remove('show'));
  $('#cancelEveningGuard')?.addEventListener('click', () => $('#eveningGuardModal')?.classList.remove('show'));
  $('#eveningGuardModal')?.addEventListener('click', e => { if (e.target === $('#eveningGuardModal')) $('#eveningGuardModal').classList.remove('show'); });
  $('#saveEveningGuard')?.addEventListener('click', () => {
    const enabled = !!$('#eveningGuardEnabled')?.checked;
    const time = $('#eveningGuardTime')?.value || '22:30';
    rawSet('eveningGuard', { enabled, time });
    if (enabled) window.SuiwindNative?.requestNotificationPermission?.();
    syncNativeReminders();
    nativeHaptic('confirm');
    $('#eveningGuardModal')?.classList.remove('show');
    toast(enabled ? `晚间复盘守护已设为 ${time}（写完自动静默）` : '已关闭晚间复盘提醒', true);
  });

  // 手机端左右滑动手势：月历切月 & 右侧三栏切换
  const bindHorizontalSwipe = (el, onLeft, onRight) => {
    if (!el) return;
    let sx = 0, sy = 0, tracking = false;
    el.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      const t = e.target;
      if (t && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    el.addEventListener('touchend', e => {
      if (!tracking || !e.changedTouches.length) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.45) {
        if (dx < 0) onLeft(); else onRight();
      }
    }, { passive: true });
  };
  bindHorizontalSwipe($('#calendar'), () => {
    view.setMonth(view.getMonth() + 1);
    renderCal(false);
    $('#calendar')?.classList.remove('swipe-left', 'swipe-right');
    void $('#calendar')?.offsetWidth;
    $('#calendar')?.classList.add('swipe-left');
    nativeHaptic('tick');
  }, () => {
    view.setMonth(view.getMonth() - 1);
    renderCal(false);
    $('#calendar')?.classList.remove('swipe-left', 'swipe-right');
    void $('#calendar')?.offsetWidth;
    $('#calendar')?.classList.add('swipe-right');
    nativeHaptic('tick');
  });
  const tabOrder = ['schedule', 'tasks', 'reflect'];
  bindHorizontalSwipe($('.side-scroll'), () => {
    const idx = tabOrder.indexOf(activeSideTab);
    if (idx < tabOrder.length - 1) { setSideTab(tabOrder[idx + 1]); nativeHaptic('tick'); }
  }, () => {
    const idx = tabOrder.indexOf(activeSideTab);
    if (idx > 0) { setSideTab(tabOrder[idx - 1]); nativeHaptic('tick'); }
  });

  // Android 长按图标快捷入口路由
  window.__suiwindOpenShortcut = target => {
    if (target === 'search') { openSearchModal(); return; }
    sel = todayDate();
    view = new Date(sel.getFullYear(), sel.getMonth(), 1, 12);
    renderCal(false);
    renderSide();
    if (target === 'reflect') {
      setSideTab('reflect');
      setTimeout(() => $('#q1')?.focus(), 120);
    } else if (target === 'add_task') {
      setSideTab('tasks');
      setTimeout(() => $('#taskInput')?.focus(), 120);
    }
  };

  // 此间纪元 & 暂搁模块入口（收于「更多」菜单，点击后自动收起菜单）
  $('#learningBtn')?.addEventListener('click', () => { setMoreMenuOpen(false); openLearning('today'); });
  $('#matrixBtn')?.addEventListener('click', () => setMoreMenuOpen(false));
  $('#ncreBtn')?.addEventListener('click', () => setMoreMenuOpen(false));
  $('#closeLearning')?.addEventListener('click', () => $('#learningModal')?.classList.remove('show'));
  $('#learningModal')?.addEventListener('click', e => { if (e.target === $('#learningModal')) $('#learningModal')?.classList.remove('show'); });
  document.querySelectorAll('[data-learning-tab]').forEach(b => { b.onclick = () => { activeLearningTab = b.dataset.learningTab; renderLearningPanel(); }; });

  // 周月复盘
  $('#reviewBtn').onclick = () => { $('#reviewModal').classList.add('show'); renderReviewModal(); };
  $('#closeReview').onclick = () => $('#reviewModal').classList.remove('show');
  $('#reviewModal').onclick = e => { if (e.target === $('#reviewModal')) $('#reviewModal').classList.remove('show'); };
  $('#weeklyTab').onclick = () => { activeReviewType = 'week'; renderReviewModal(); };
  $('#monthlyTab').onclick = () => { activeReviewType = 'month'; renderReviewModal(); };
  $('#yearlyTab')?.addEventListener('click', () => { activeReviewType = 'year'; renderReviewModal(); });

  // 课表弹窗
  const openSched = () => {
    $('#scheduleModalDate').textContent = `${fmt(sel)} · 周${wd(sel)}`;
    const list = activeCourses();
    $('#scheduleProfileStat').textContent = list.length ? `已导入 ${list.length} 门固定课程（本地私密保存）。` : '尚未导入固定课表。';
    $('#schedulePreset').innerHTML = '<option value="">自定义 / 临时课程</option>' + list.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(c.start)}–${esc(c.end)})</option>`).join('');
    const ov = schedOv(sel), canc = list.filter(c => ov.cancelled.includes(c.id));
    $('#cancelledScheduleList').innerHTML = canc.length ? canc.map(c => `<div class="log-row log-row-2col"><span>${esc(c.name)} (${esc(c.start)}–${esc(c.end)})</span><button class="btn sm soft" data-res-c="${esc(c.id)}" type="button">恢复</button></div>`).join('') : '<div class="small">今天没有已取消的课程。</div>';
    document.querySelectorAll('[data-res-c]').forEach(b => {
      b.onclick = () => { const k = fmt(sel), cur = schedOv(sel); SO[k] = { ...cur, cancelled: cur.cancelled.filter(id => id !== b.dataset.resC) }; S.s('scheduleOverrides', SO); renderSchedule(); openSched(); };
    });
    $('#scheduleModal').classList.add('show');
  };
  $('#scheduleEditBtn').onclick = openSched;
  $('#closeScheduleModal').onclick = () => $('#scheduleModal').classList.remove('show');
  $('#scheduleModal').onclick = e => { if (e.target === $('#scheduleModal')) $('#scheduleModal').classList.remove('show'); };
  $('#schedulePreset').onchange = e => {
    const c = activeCourses().find(x => x.id === e.target.value);
    if (!c) return;
    $('#scheduleName').value = c.name || ''; $('#scheduleStart').value = c.start || ''; $('#scheduleEnd').value = c.end || ''; $('#scheduleTeacher').value = c.teacher || ''; $('#scheduleRoom').value = c.room || '';
  };
  $('#addScheduleCourse').onclick = () => {
    const name = $('#scheduleName').value.trim(), start = $('#scheduleStart').value, end = $('#scheduleEnd').value;
    if (!name || !start || !end) { toast('请填写课程名与起止时间'); return; }
    const k = fmt(sel), ov = schedOv(sel);
    SO[k] = { ...ov, added: [...ov.added, { id: uuid(), name, start, end, teacher: $('#scheduleTeacher').value.trim(), room: $('#scheduleRoom').value.trim() }] };
    S.s('scheduleOverrides', SO); renderSchedule(); $('#scheduleModal').classList.remove('show'); toast('已添加到当天课表', true);
  };
  $('#importScheduleBtn').onclick = () => $('#importScheduleFile').click();
  $('#importScheduleFile').onchange = async e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (!Array.isArray(raw.courses)) throw new Error();
      SC = { ...SC, profile: raw }; S.s('scheduleConfig', SC);
      renderSchedule(); renderCal(); if ($('#scheduleModal').classList.contains('show')) openSched();
      toast(`已导入 ${raw.courses.length} 门私密课表`, true);
    } catch { alert('课表 JSON 格式不正确。'); }
  };
  $('#exportScheduleBtn').onclick = () => downloadText(`苏伊温德课表_${fmt(now)}.json`, JSON.stringify({ format: 'suiwind-schedule-v2', ...scheduleProfile() }, null, 2), 'application/json');
  $('#clearBaseScheduleBtn').onclick = () => { if (!confirm('清空固定课表？')) return; delete SC.profile; S.s('scheduleConfig', SC); renderSchedule(); openSched(); };

  // 云同步与备份
  const refreshLegacyMigrationBox = () => {
    const box = $('#legacyMigrationBox');
    if (!box) return;
    const hasW = !!localStorage.getItem('zx_wealthLedger');
    const hasD = !!(localStorage.getItem('suiwind_bazi_v61_personal_records') || localStorage.getItem('suiwind_bazi_v61_my_ceiling') || localStorage.getItem('suiwind_xlr_history_v1'));
    box.hidden = !(hasW || hasD);
    if ($('#exportLegacyWealthBtn')) $('#exportLegacyWealthBtn').hidden = !hasW;
    if ($('#exportLegacyDivBtn')) $('#exportLegacyDivBtn').hidden = !hasD;
  };
  $('#exportLegacyWealthBtn')?.addEventListener('click', () => {
    const w = rawGet('wealthLedger', null);
    if (!w) return;
    downloadText('旧日历锦账导出_' + todayKey() + '.json', JSON.stringify(w, null, 2), 'application/json');
    toast('已导出旧锦账 JSON，可导入独立「锦账」App', true);
  });
  $('#exportLegacyDivBtn')?.addEventListener('click', () => {
    const payload = {
      format: 'suiwind-divination-backup-v1',
      exportedAt: isoNow(),
      baziPersonalRecords: (() => { try { return JSON.parse(localStorage.getItem('suiwind_bazi_v61_personal_records') || '{}'); } catch { return {}; } })(),
      baziMyCeiling: (() => { try { return JSON.parse(localStorage.getItem('suiwind_bazi_v61_my_ceiling') || 'null'); } catch { return null; } })(),
      xlrHistory: (() => { try { return JSON.parse(localStorage.getItem('suiwind_xlr_history_v1') || '[]'); } catch { return []; } })(),
      privateProfile: rawGet('privateProfile', null)
    };
    downloadText('旧日历玄览导出_' + todayKey() + '.json', JSON.stringify(payload, null, 2), 'application/json');
    toast('已导出旧玄览记录 JSON，可导入独立「玄览」App', true);
  });
  const copySuiteConfigBundle = async () => {
    const safeJson = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
    const bundle = {
      format: 'suiwind-suite-v1',
      exportedAt: isoNow(),
      cloudConfig: cloudCfg(),
      email: sbUser?.email || '',
      aiConfig: getAiCfg(),
      privateProfile: rawGet('privateProfile', null),
      baziPersonalRecords: safeJson('suiwind_bazi_v61_personal_records', {}),
      baziMyCeiling: safeJson('suiwind_bazi_v61_my_ceiling', null),
      xlrHistory: safeJson('suiwind_xlr_history_v1', [])
    };
    const localWealth = rawGet('wealthLedger', null);
    if (localWealth) {
      const wStr = JSON.stringify(localWealth);
      if (wStr.length <= 220000) bundle.wealthLedger = localWealth;
    }
    const token = 'SUIWIND_SUITE_V1:' + JSON.stringify(bundle);
    await copyText(token);
    toast('已复制 API 与配置口令，去锦账 / 玄览点「一键导入」即可！', true);
  };
  $('#copySuiteConfigMenuBtn')?.addEventListener('click', () => { setMoreMenuOpen(false); copySuiteConfigBundle(); });
  $('#copySuiteConfigBtn')?.addEventListener('click', () => copySuiteConfigBundle());
  $('#cloudBtn').onclick = () => {
    const c = cloudCfg(); $('#sbUrl').value = c.url || ''; $('#sbKey').value = c.key || '';
    refreshLegacyMigrationBox();
    $('#cloudModal').classList.add('show'); updateCloudUI(); renderBackups();
  };
  $('#closeCloud').onclick = () => $('#cloudModal').classList.remove('show');
  $('#cloudModal').onclick = e => { if (e.target === $('#cloudModal')) $('#cloudModal').classList.remove('show'); };
  $('#saveCloudConfig').onclick = () => { rawSet('cloudConfig', { url: $('#sbUrl').value.trim(), key: $('#sbKey').value.trim() }); initSupabase(); toast('配置已保存', true); };
  $('#signUpBtn').onclick = async () => {
    if (!sb) { alert('请先保存 Supabase 配置。'); return; }
    const { data, error } = await sb.auth.signUp({ email: $('#sbEmail').value.trim(), password: $('#sbPassword').value });
    if (error) alert(error.message); else { sbUser = data.user || null; updateCloudUI(); toast('注册成功，请查收邮箱或直接登录', true); }
  };
  $('#signInBtn').onclick = async () => {
    if (!sb) { alert('请先保存 Supabase 配置。'); return; }
    const { data, error } = await sb.auth.signInWithPassword({ email: $('#sbEmail').value.trim(), password: $('#sbPassword').value });
    if (error) alert(error.message); else {
      sbUser = data.user; unlockAuthGate(); setCloudStatus('busy', '拉取中…'); updateCloudUI();
      startRealtimeAndPolling(); await pullCloudIfNewer({ auto: true, reason: 'login' });
      toast('登录成功', true);
    }
  };
  $('#signOutBtn').onclick = async () => {
    stopRealtimeAndPolling();
    if (sb) await sb.auth.signOut();
    sbUser = null; cloudDirty = false; sessionSyncedOnce = false; lastKnownRemoteWealth = undefined; lastKnownRemoteSideFields = {};
    if (confirm('已退出登录并锁定页面。是否在共用设备上顺便清空本机缓存的专属档案与日程？')) {
      localStorage.removeItem('zx_privateProfile');
      localStorage.removeItem('zx_tasks'); localStorage.removeItem('zx_recurringTasks');
      localStorage.removeItem('zx_reflections'); localStorage.removeItem('zx_learningState');
      localStorage.removeItem('zx_rpgState'); localStorage.removeItem('zx_wealthLedger');
      localStorage.removeItem('zx_ncre2Wps');
      applyPrivateProfileRuntime(null);
    }
    setCloudStatus('off', '未登录'); updateCloudUI(); $('#cloudModal').classList.remove('show'); lockToAuthGate('已退出登录');
  };
  if ($('#smartSyncBtn')) $('#smartSyncBtn').onclick = () => smartSyncNow();
  $('#uploadCloud').onclick = () => uploadCloud({ silent: false, force: true });
  $('#downloadCloud').onclick = downloadCloud;
  const triggerProfileImport = () => $('#importPrivateProfileFile')?.click();
  if ($('#importPrivateProfileBtn')) $('#importPrivateProfileBtn').onclick = triggerProfileImport;
  if ($('#barImportProfileBtn')) $('#barImportProfileBtn').onclick = triggerProfileImport;
  if ($('#barDismissProfileBtn')) $('#barDismissProfileBtn').onclick = () => { profileBarDismissed = true; updateProfileImportBar(); };
  if ($('#importPrivateProfileFile')) {
    $('#importPrivateProfileFile').onchange = async e => {
      const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
      try {
        const profile = JSON.parse(await file.text());
        if (!profile || typeof profile !== 'object' || (!profile.learning && !profile.rpg && !profile.bazi && !profile.ncre && !profile.wealth)) {
          throw new Error('不是有效的专属档案 JSON');
        }
        S.s('privateProfile', profile);
        applyPrivateProfileRuntime(profile);
        toast('专属隐私档案已导入并自动同步到云端！', true);
      } catch (err) { alert('导入专属档案失败：' + (err?.message || '格式无效')); }
    };
  }
  if ($('#exportPrivateProfileBtn')) {
    $('#exportPrivateProfileBtn').onclick = () => {
      const p = rawGet('privateProfile', null);
      if (!p) { alert('当前尚未载入专属隐私档案。'); return; }
      downloadText('suiwind-private-profile.json', JSON.stringify(p, null, 2), 'application/json');
    };
  }

  // 实时云同步生命周期：锁屏/切后台瞬间 keepalive 抢传，回前台自动拉取最新云端
  const onWakeSync = () => {
    const t = Date.now();
    if (t - lastWakeAt < 1500) return;
    lastWakeAt = t;
    if (!sb || !sbUser || document.hidden) return;
    realtimeSub?.reconnect?.();
    restartPolling();
    if (cloudDirty && !syncMeta().conflict) uploadCloud({ silent: true });
    else if (!syncMeta().conflict) pullCloudIfNewer({ auto: true, reason: 'wake' });
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearInterval(pollTimer); pollTimer = null;
      flushUploadOnHide();
    } else {
      onWakeSync();
    }
  });
  window.addEventListener('pagehide', flushUploadOnHide);
  window.addEventListener('beforeunload', flushUploadOnHide);
  window.addEventListener('focus', onWakeSync);
  window.addEventListener('pageshow', onWakeSync);
  window.addEventListener('online', onWakeSync);
  window.addEventListener('storage', e => {
    if (e.key === 'zx_privateProfile') {
      applyPrivateProfileRuntime(rawGet('privateProfile', null));
    }
  });
  $('#exportBtn').onclick = () => downloadText(`苏伊温德日历备份_${fmt(now)}.json`, JSON.stringify(snapshotData(), null, 2), 'application/json');
  $('#createBackupBtn').onclick = () => createBackup('手动快照');
  $('#importBtn').onclick = () => $('#importFile').click();
  $('#importFile').onchange = async e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!confirm('导入将覆盖当前数据（系统会自动留存快照），继续吗？')) return;
      createBackup('导入 JSON 前', true); applySnapshot(data); toast('备份已恢复', true);
    } catch { alert('无法读取该 JSON 备份文件。'); }
  };

  // 纪念日 & 提醒
  let annivCalMode = 'solar';
  const ySel = $('#aLunarYear'), mSel = $('#aLunarMonth'), dSel = $('#aLunarDay');
  if (ySel && !ySel.options.length) {
    for (let yr = 1950; yr <= 2100; yr++) ySel.add(new Option(`农历 ${yr} 年`, String(yr)));
  }
  if (mSel && !mSel.options.length) {
    LUNAR_MONTH_NAMES.forEach((n, idx) => mSel.add(new Option(n, String(idx + 1))));
  }
  if (dSel && !dSel.options.length) {
    for (let dy = 1; dy <= 30; dy++) dSel.add(new Option(lunarDayText(dy), String(dy)));
  }
  function updateAnnivPreview() {
    const pv = $('#aDatePreview');
    if (!pv) return;
    pv.classList.remove('is-warn');
    if (annivCalMode === 'solar') {
      const val = $('#aDate').value;
      if (!dateOk(val)) { pv.textContent = ''; return; }
      const li = lunar(parse(val));
      pv.textContent = `对应农历：${li.fullText}`;
      return;
    }
    const repeat = $('#aRepeat').checked;
    const ly = Number(ySel?.value || new Date().getFullYear());
    const lm = Number(mSel?.value || 1);
    const ld = Number(dSel?.value || 1);
    const leap = !!$('#aLunarLeap')?.checked;
    if (repeat) {
      const next = nextAnnivDate({ calendar: 'lunar', repeat: true, lunarMonth: lm, lunarDay: ld, lunarLeap: leap });
      pv.textContent = next ? `下次公历：${next}` : '未找到近期对应公历';
    } else {
      const res = resolveLunarToSolar(ly, lm, ld, leap);
      if (!res) {
        pv.textContent = `${ly}年无闰${LUNAR_MONTH_NAMES[lm - 1]}`;
        pv.classList.add('is-warn');
      } else {
        pv.textContent = `对应公历：${res.dateKey}${res.adjustedFrom30 ? '（小月顺应廿九）' : ''}`;
      }
    }
  }
  function syncAnnivFormUI() {
    const isLunar = annivCalMode === 'lunar';
    const repeat = $('#aRepeat').checked;
    $('#aCalSolar')?.classList.toggle('active', !isLunar);
    $('#aCalLunar')?.classList.toggle('active', isLunar);
    $('#aCalSolar')?.setAttribute('aria-selected', String(!isLunar));
    $('#aCalLunar')?.setAttribute('aria-selected', String(isLunar));
    if ($('#aSolarFields')) $('#aSolarFields').hidden = isLunar;
    if ($('#aLunarFields')) {
      $('#aLunarFields').hidden = !isLunar;
      $('#aLunarFields').classList.toggle('has-year', !repeat);
    }
    if ($('#aLunarYearWrap')) $('#aLunarYearWrap').hidden = !isLunar || repeat;
    updateAnnivPreview();
  }
  $('#aCalSolar')?.addEventListener('click', () => { annivCalMode = 'solar'; syncAnnivFormUI(); });
  $('#aCalLunar')?.addEventListener('click', () => { annivCalMode = 'lunar'; syncAnnivFormUI(); });
  ['aDate', 'aLunarYear', 'aLunarMonth', 'aLunarDay', 'aLunarLeap', 'aRepeat'].forEach(id => {
    $('#' + id)?.addEventListener('change', syncAnnivFormUI);
  });
  $('#annivBtn').onclick = () => {
    setMoreMenuOpen(false);
    $('#aDate').value = fmt(sel);
    const li = lunar(sel);
    if (ySel && li.year) ySel.value = String(Math.max(1950, Math.min(2100, li.year)));
    if (mSel && li.month) mSel.value = String(li.month);
    if (dSel && li.day) dSel.value = String(li.day);
    if ($('#aLunarLeap')) $('#aLunarLeap').checked = !!li.isLeap;
    syncAnnivFormUI();
    renderAnnivManage();
    $('#modal').classList.add('show');
  };
  $('#cancelA').onclick = () => $('#modal').classList.remove('show');
  $('#modal').onclick = e => { if (e.target === $('#modal')) $('#modal').classList.remove('show'); };
  $('#saveA').onclick = () => {
    const name = $('#aName').value.trim();
    if (!name) { toast('请输入纪念日名称'); $('#aName').focus(); return; }
    const repeat = $('#aRepeat').checked;
    if (annivCalMode === 'lunar') {
      const lunarMonth = Number(mSel?.value || 1);
      const lunarDay = Number(dSel?.value || 1);
      const lunarLeap = !!$('#aLunarLeap')?.checked;
      const lunarYear = Number(ySel?.value || lunar(sel).year || new Date().getFullYear());
      let refDate = '';
      if (repeat) {
        refDate = nextAnnivDate({ calendar: 'lunar', repeat: true, lunarMonth, lunarDay, lunarLeap }) || fmt(sel);
      } else {
        const res = resolveLunarToSolar(lunarYear, lunarMonth, lunarDay, lunarLeap);
        if (!res) { toast(`${lunarYear}年无闰${LUNAR_MONTH_NAMES[lunarMonth - 1]}，请取消闰月或更换年份`); return; }
        refDate = res.dateKey;
      }
      A.push({ id: uuid(), name, calendar: 'lunar', date: refDate, repeat, lunarYear: repeat ? 0 : lunarYear, lunarMonth, lunarDay, lunarLeap });
    } else {
      const date = $('#aDate').value;
      if (!dateOk(date)) return;
      A.push({ id: uuid(), name, date, repeat });
    }
    S.s('anniversaries', A); $('#aName').value = ''; renderAnnivManage(); renderCal(); renderSide(); toast('纪念日已添加', true);
  };
  $('#notifyBtn').onclick = async () => {
    setMoreMenuOpen(false);
    if (window.SuiwindNative?.requestNotificationPermission) {
      window.SuiwindNative.requestNotificationPermission();
      syncNativeReminders();
      toast('已请求系统通知权限并同步后台闹钟', true);
      return;
    }
    if (!('Notification' in window)) { alert('当前浏览器不支持通知。'); return; }
    const p = await Notification.requestPermission(); updateNotifyUI();
    if (p === 'granted') toast('任务提醒已开启', true);
  };
}


/* ===== V3.4 AI 引擎（支持 Gemini & DeepSeek/OpenAI 兼容接口） ===== */
const DEFAULT_AI_PERSONA = '温暖克制、清醒真诚、带一点文学感，像懂我的老朋友。不说教、不灌鸡汤，回答简洁有洞察。';
const getAiCfg = () => rawGet('aiConfig', {
  provider: 'gemini',
  apiKey: '',
  endpoint: 'https://api.deepseek.com/v1/chat/completions',
  model: 'gemini-2.5-flash',
  persona: DEFAULT_AI_PERSONA
});
const saveAiCfg = cfg => rawSet('aiConfig', cfg);

async function callAI(systemPrompt, userPrompt, options = {}) {
  const cfg = getAiCfg();
  if (!cfg.apiKey) throw new Error('尚未配置 API Key，请先点击「配置 AI」。');
  const temperature = typeof options?.temperature === 'number' ? options.temperature : 0.8;

  if (cfg.provider === 'gemini') {
    const model = (cfg.model || 'gemini-2.5-flash').trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Gemini 请求失败 (${res.status})`);
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
    if (!text) throw new Error('Gemini 返回内容为空');
    return text.trim();
  } else {
    const url = (cfg.endpoint || 'https://api.deepseek.com/v1/chat/completions').trim();
    const model = (cfg.model || 'deepseek-chat').trim();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey.trim()}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `接口请求失败 (${res.status})`);
    const text = data?.choices?.[0]?.message?.content || '';
    if (!text) throw new Error('模型返回内容为空');
    return text.trim();
  }
}

async function loadDailyQuote(force = false) {
  const el = $('#aiQuoteText'), setupBtn = $('#aiQuoteSetupBtn');
  if (!el) return;
  const cfg = getAiCfg();
  const k = todayKey();
  const cache = rawGet('aiDailyQuotes', {});

  if (setupBtn) setupBtn.textContent = cfg.apiKey ? 'AI 设置' : '配置 AI';

  if (!cfg.apiKey) {
    el.textContent = '配置你的 Gemini / DeepSeek API Key 后，每天打开日历都会为你写一句专属的话。';
    return;
  }
  if (!force && cache[k]) {
    el.textContent = cache[k];
    return;
  }

  el.textContent = '正在为你写今天的话…';
  try {
    const li = lunar(todayDate());
    const schedN = scheduleFor(todayDate()).length;
    const taskN = allTasksFor(todayDate()).filter(x => !x.done).length;
    const yestR = R[addDaysKey(k, -1)] || {};
    const yestHint = [yestR.q2, yestR.q3].filter(Boolean).join('；').slice(0, 120);
    const sys = `${cfg.persona || DEFAULT_AI_PERSONA} 请用中文写一句简短的每日问候或提醒（20到45字之间，不要加引号，不要分点）。`;
    const usr = `今天是 ${k}，周${wd(todayDate())}，农历${li.fullText}${li.term ? '，节气' + li.term : ''}。今天有 ${schedN} 节课、${taskN} 项待办。${yestHint ? '我昨天复盘提到：' + yestHint : ''}`;
    const text = (await callAI(sys, usr)).replace(/^["“]|["”]$/g, '');
    cache[k] = text;
    rawSet('aiDailyQuotes', cache);
    el.textContent = text;
  } catch (err) {
    el.textContent = cache[k] || `暂未获取到今日寄语（${err.message}）`;
  }
}

async function runAiReviewAnalysis(type, mKey) {
  const cfg = getAiCfg();
  if (!cfg.apiKey) {
    openAiModal();
    toast('请先填写 API Key');
    return;
  }
  const btn = $('#aiAnalyzeReviewBtn'), out = $('#aiReviewOutput');
  if (!btn || !out) return;
  const oldTxt = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在分析…';
  out.style.display = 'block';
  out.classList.add('loading');
  out.textContent = '正在阅读你的任务与每日三问，生成深度复盘建议…';
  try {
    const md = buildReviewMd(type).text;
    const hasPomoLink = type === 'month' && !!getPomodoroReview(mKey);
    const sys = hasPomoLink
      ? `${cfg.persona || DEFAULT_AI_PERSONA} 请根据用户的【综合月复盘数据】（同时包含「苏伊温德番茄钟」真实专注时间分布、黄金心流时段画像、较上月增减趋势、每周与每日节奏拆解、番茄钟 AI 总结，以及日历的任务完成率、每日三问反思与本月总结），分四小段生成一份深度综合月复盘：1. 跨维度总评（把真实专注时间投入与任务推进对照，肯定做得好的地方）；2. 黄金时段与每周节律洞察（结合其最高效的黄金心流时段与最拼周，给出作息与重点任务排期观察）；3. 一个最值得温和调整的核心卡点；4. 下个月 2~3 条结合黄金时段的具体可执行微调建议。控制在 480 字以内。`
      : `${cfg.persona || DEFAULT_AI_PERSONA} 请根据用户的${type === 'week' ? '周' : '月'}复盘数据，分三小段给出分析：1. 肯定真实做得好的地方；2. 温和指出一个最关键的卡点；3. 给出 2 条下阶段立刻能执行的具体微调建议。控制在 280 字以内。`;
    const result = await callAI(sys, md);
    out.classList.remove('loading');
    out.textContent = result;
    const all = S.g('aiSummaries', {});
    all[mKey] = { text: result, updatedAt: isoNow() };
    S.s('aiSummaries', all);
    toast('AI 复盘分析已生成', true);
  } catch (err) {
    out.classList.remove('loading');
    out.textContent = `分析失败：${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = oldTxt;
  }
}

function syncAiProviderUI() {
  const prov = $('#aiProvider').value;
  $('#aiEndpointWrap').style.display = prov === 'openai' ? 'block' : 'none';
  const m = $('#aiModel');
  if (prov === 'gemini' && (!m.value || m.value === 'deepseek-chat')) m.value = 'gemini-2.5-flash';
  if (prov === 'openai' && (!m.value || m.value.startsWith('gemini'))) m.value = 'deepseek-chat';
}

function openAiModal() {
  const cfg = getAiCfg();
  $('#aiProvider').value = cfg.provider || 'gemini';
  $('#aiKey').value = cfg.apiKey || '';
  $('#aiEndpoint').value = cfg.endpoint || 'https://api.deepseek.com/v1/chat/completions';
  $('#aiModel').value = cfg.model || (cfg.provider === 'openai' ? 'deepseek-chat' : 'gemini-2.5-flash');
  $('#aiPersona').value = cfg.persona || DEFAULT_AI_PERSONA;
  $('#aiTestStatus').textContent = '';
  syncAiProviderUI();
  $('#aiModal').classList.add('show');
}

function bindAiEvents() {
  $('#aiConfigBtn').onclick = () => { setMoreMenuOpen(false); openAiModal(); };
  $('#aiQuoteSetupBtn').onclick = openAiModal;
  $('#closeAiModal').onclick = () => $('#aiModal').classList.remove('show');
  $('#aiModal').onclick = e => { if (e.target === $('#aiModal')) $('#aiModal').classList.remove('show'); };
  $('#aiProvider').onchange = syncAiProviderUI;
  $('#aiQuoteRefresh').onclick = () => loadDailyQuote(true);

  const readForm = () => ({
    provider: $('#aiProvider').value,
    apiKey: $('#aiKey').value.trim(),
    endpoint: $('#aiEndpoint').value.trim() || 'https://api.deepseek.com/v1/chat/completions',
    model: $('#aiModel').value.trim() || ($('#aiProvider').value === 'gemini' ? 'gemini-2.5-flash' : 'deepseek-chat'),
    persona: $('#aiPersona').value.trim() || DEFAULT_AI_PERSONA
  });

  $('#aiSaveBtn').onclick = () => {
    saveAiCfg(readForm());
    $('#aiModal').classList.remove('show');
    toast('AI 配置已保存在本机', true);
    loadDailyQuote(true);
  };
  $('#aiClearBtn').onclick = () => {
    if (!confirm('清除本机保存的 AI API Key？')) return;
    localStorage.removeItem('zx_aiConfig');
    $('#aiKey').value = '';
    $('#aiTestStatus').textContent = '已清除。';
    loadDailyQuote(false);
  };
  $('#aiTestBtn').onclick = async () => {
    saveAiCfg(readForm());
    $('#aiTestStatus').textContent = '正在测试连接…';
    try {
      const reply = await callAI('你是一个测试助手。', '请用不超过10个字打个招呼。');
      $('#aiTestStatus').textContent = `连接成功：${reply}`;
    } catch (err) {
      $('#aiTestStatus').textContent = `连接失败：${err.message}`;
    }
  };
}

/* ===== 跨模块轻量桥接（供小六壬等子模块复用农历/AI/提示） ===== */
window.SUIWIND_BRIDGE = {
  getPrivateProfile: () => rawGet('privateProfile', null),
  bjParts,
  todayDate,
  lunar,
  callAI,
  getAiCfg,
  openAiModal,
  toast,
  copyText,
  applyTheme,
  applyStyle,
  applyGrain,
  getStyle,
  getGrain,
  wealthRead: () => {
    const raw = rawGet('wealthLedger', null);
    return raw && window.SuzhangCore ? window.SuzhangCore.normalize(raw) : raw;
  },
  wealthSave: (value) => {
    const clean = window.SuzhangCore.validate(window.SuzhangCore.normalize(value));
    if (wealthCloudEnabled()) S.s('wealthLedger', clean);
    else rawSet('wealthLedger', clean);
  },
  wealthSyncEnabled: wealthCloudEnabled,
  wealthSetSync: (enabled) => { if (enabled && !sbUser) throw new Error('请先返回日历登录你的 Supabase 私人账号，再启用锦账同步。'); rawSet('wealthSyncEnabled', !!enabled); rawSet('wealthSyncOwner', enabled ? sbUser.id : ''); if (enabled) scheduleCloudSync(); },
  wealthCloudNotice: () => rawGet('wealthCloudNotice', ''),
  wealthReminders: (items, remove = false) => {
    const before = DG.length;
    if (remove) {
      DG = DG.filter(g => !String(g.id).startsWith('suzhang-'));
      const removed = before - DG.length;
      if (removed) { S.s('deadlineGoals', DG); renderDeadlines(); renderCal(); renderSide(); }
      return removed;
    }
    const doneIds = new Set(DG.filter(g => String(g.id).startsWith('suzhang-') && g.done).map(g => g.id));
    const kept = DG.filter(g => !String(g.id).startsWith('suzhang-') || g.done);
    const incoming = items
      .map(g => ({ id: 'suzhang-' + g.id, text: '锦账 · ' + g.label, dueDate: g.date, priority: 'medium', done: false, createdAt: isoNow(), completedAt: '' }))
      .filter(g => !doneIds.has(g.id));
    DG = [...kept, ...incoming];
    S.s('deadlineGoals', DG); renderDeadlines(); renderCal(); renderSide();
    return incoming.length;
  },
  ncreRead: () => rawGet('ncre2Wps', null),
  ncreSave: (value) => {
    const merged = mergeNcreState(rawGet('ncre2Wps', null), value);
    S.s('ncre2Wps', merged);
    return merged;
  },
  ncreCloudStatus: () => ({
    loggedIn: !!sbUser,
    email: sbUser?.email || '',
    status: $('#cloudText')?.textContent || (sbUser ? '已同步' : '仅本地')
  }),
  ncreUpload: () => uploadCloud({ silent: false, force: true }),
  ncreDownload: () => downloadCloud(),
  openCloudModal: () => {
    $('#ncreClose')?.click();
    $('#cloudBtn')?.click();
  },
  ncreAddDeadlines: (remove = false) => {
    const before = DG.length;
    if (remove) {
      DG = DG.filter(g => !String(g.id).startsWith('ncre2-'));
      const removed = before - DG.length;
      if (removed) { S.s('deadlineGoals', DG); renderDeadlines(); renderCal(); renderSide(); }
      return removed;
    }
    const milestones = rawGet('privateProfile', null)?.ncre?.calendarMilestones || [
      { id: 'exam', label: 'NCRE 二级 WPS Office 开考', date: '2027-03-27', priority: 'high' }
    ];
    const existingIds = new Set(DG.map(g => g.id));
    const incoming = milestones
      .filter(m => !existingIds.has('ncre2-' + m.id))
      .map(m => ({ id: 'ncre2-' + m.id, text: 'WPS备考 · ' + m.label, dueDate: m.date, priority: m.priority, done: false, createdAt: isoNow(), completedAt: '' }));
    if (incoming.length) {
      DG = [...DG, ...incoming];
      S.s('deadlineGoals', DG); renderDeadlines(); renderCal(); renderSide();
    }
    return incoming.length;
  }
};

/* ===== 此间纪元桥接初始化 ===== */
function initRpgBridge() {
  if (!window.SuiwindRPG) return;
  const hostBridge = {
    todayKey,
    todayDate,
    clockStr,
    secHuman,
    activeFocusSec,
    toast,
    openAiModal,
    getAiCfg,
    callAI,
    getLS: () => LS,
    getSubjects: () => D.STUDY_SUBJECTS || ['综合', '阅读', '专业', '其他'],
    getMathPlan: () => D.MATH_PLAN || [],
    getFinanceOrder: () => D.FINANCE_EXEC_ORDER || [],
    finItem,
    nextMathDay,
    nextFinDay,
    saveRpgState: nextRpg => S.s('rpgState', nextRpg),
    setUnitRaw(kind, id, checked) {
      const map = kind === 'finance' ? LS.finance.completions : LS.math.completions;
      if (checked) map[String(id)] = { date: todayKey(), at: isoNow() };
      else delete map[String(id)];
      S.s('learningState', LS);
    },
    markUnitFromRpg(kind, id, checked) {
      const map = kind === 'finance' ? LS.finance.completions : LS.math.completions;
      markLearning(map, id, checked);
    },
    pushFocusSessionRaw(sess) {
      LS.studyTimer.sessions.push(sess);
      S.s('learningState', LS);
    },
    removeFocusSessionRaw(sessionId) {
      LS.studyTimer.sessions = LS.studyTimer.sessions.filter(x => x.id !== sessionId);
      LS.studyTimer.deletedSessionIds = [...new Set([...(LS.studyTimer.deletedSessionIds || []), sessionId])];
      S.s('learningState', LS);
    },
    startRpgFocus(subject, rpgMode, targetBossId, note) {
      if (LS.studyTimer.active) return;
      const nowIso = isoNow();
      LS.studyTimer.active = {
        id: uuid(),
        subject,
        rpgMode,
        targetBossId,
        energy: rpgMode === 'icebreak' ? 'low' : 'normal',
        note: String(note || '').trim(),
        timeClass: ['英语', '财经', '高数'].includes(subject) ? 'CORE-DEEP' : 'OTHER-ACADEMIC',
        sessionStartedAt: nowIso,
        phase: 'focus',
        phaseStartedAt: nowIso,
        focusAccumSec: 0,
        breakAccumSec: 0,
        blocksCompleted: 0
      };
      S.s('learningState', LS);
      syncTimerLoop();
      renderTodayFocus();
    },
    togglePauseRpgFocus() {
      const a = LS.studyTimer.active;
      if (!a) return;
      const nowIso = isoNow();
      const elapsed = Math.max(0, Math.floor((Date.now() - Date.parse(a.phaseStartedAt)) / 1000));
      if (a.phase === 'focus') {
        a.focusAccumSec = Number(a.focusAccumSec || 0) + elapsed;
        a.phase = 'break';
      } else {
        a.breakAccumSec = Number(a.breakAccumSec || 0) + elapsed;
        a.phase = 'focus';
      }
      a.phaseStartedAt = nowIso;
      S.s('learningState', LS);
      renderTodayFocus();
    },
    finishRpgFocus(cancelOnly = false) {
      const a = LS.studyTimer.active;
      if (!a) return;
      if (!cancelOnly) {
        const focus = Math.max(0, Math.round(activeFocusSec()));
        const minReq = a.rpgMode === 'flow' ? 15 * 60 : 60;
        if (focus < minReq) {
          toast(a.rpgMode === 'flow' ? '心流正计时需满 15 分钟方可结算领奖' : '专注满 1 分钟即可结算领奖');
          return;
        }
        const sess = {
          id: a.id || uuid(),
          subject: a.subject,
          energy: a.energy || 'normal',
          rpgMode: a.rpgMode || 'icebreak',
          targetBossId: a.targetBossId || '',
          timeClass: a.timeClass || 'CORE-DEEP',
          note: a.note || '',
          startAt: a.sessionStartedAt || isoNow(),
          endAt: isoNow(),
          focusSeconds: focus,
          breakSeconds: 0,
          blocks: 1,
          recordedAt: isoNow()
        };
        LS.studyTimer.sessions.push(sess);
        window.SuiwindRPG.recordFocusSessionTx(sess);
        toast(`⚔️ 专注结算成功：${a.subject} · ${secHuman(focus)}`, true);
      }
      LS.studyTimer.active = null;
      S.s('learningState', LS);
      syncTimerLoop();
      renderLearningSummary();
      renderTodayFocus();
      renderCal();
    },
    appendToDailyReflection(text) {
      const k = todayKey();
      const prev = R[k] || {};
      const stamp = `[小屋随笔] ${String(text || '').trim()}`;
      const nextQ2 = prev.q2 && prev.q2.trim() ? `${prev.q2.trim()}\n${stamp}` : stamp;
      R[k] = { ...prev, q2: nextQ2, updatedAt: isoNow(), confirmRequired: prev.confirmRequired ?? false };
      S.s('reflections', R);
      renderStreak();
      renderCal();
      if (fmt(sel) === k) renderSide();
    },
    refreshHostViews() {
      renderLearningSummary();
      renderTodayFocus();
      renderCal();
      if ($('#learningModal')?.classList.contains('show')) renderLearningPanel();
    }
  };
  window.SuiwindRPG.init(hostBridge, rawGet('rpgState', null), LS);
}

/* ===== 启动 ===== */
applyStyle(getStyle());
applyGrain(getGrain());
applyTheme(localStorage.getItem('zx_theme') === 'dark' ? 'dark' : 'light');
applyPrivateProfileRuntime(rawGet('privateProfile', null), { skipRpgReload: true, skipRender: true });
bindEvents();
bindAiEvents();
initRpgBridge();
syncTimerLoop();
renderNextTerm();
renderStreak();
renderCal();
renderSide();
renderLearningSummary();
updateNotifyUI();
initSupabase();
initAuthGate();
loadDailyQuote(false);
setupSW();
})();
