const STORAGE_KEY = 'zx_ncre2Wps';
const LEGACY_STORAGE_KEY = 'ncre2_wps_2027_v2';

const RECORD_MAPS = [
  'tasks',
  'customTasks',
  'mcq',
  'customMcq',
  'sets',
  'customSets',
  'rubricChecks',
  'mistakes',
  'mocks',
];

export function createEmptyState() {
  return {
    version: 2,
    updatedAt: 0,
    meta: {
      registered: false,
      admitCardPrinted: false,
      targetScore: 85,
      updatedAt: 0,
    },
    tasks: {},
    customTasks: {},
    mcq: {},
    customMcq: {},
    sets: {},
    customSets: {},
    rubricChecks: {},
    mistakes: {},
    mocks: {},
    settings: {
      theme: 'light',
      soundOn: true,
      updatedAt: 0,
    },
  };
}

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function toTs(val) {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function mergeMap(baseMap, incomingMap) {
  const result = {};
  const a = isPlainObject(baseMap) ? baseMap : {};
  const b = isPlainObject(incomingMap) ? incomingMap : {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const ea = isPlainObject(a[key]) ? a[key] : null;
    const eb = isPlainObject(b[key]) ? b[key] : null;
    if (ea && !eb) result[key] = { ...ea };
    else if (!ea && eb) result[key] = { ...eb };
    else if (ea && eb) {
      const tA = toTs(ea.updatedAt);
      const tB = toTs(eb.updatedAt);
      if (tB >= tA) {
        result[key] = eb.deleted ? { deleted: true, updatedAt: tB } : { ...ea, ...eb };
      } else {
        result[key] = ea.deleted ? { deleted: true, updatedAt: tA } : { ...eb, ...ea };
      }
    }
  }
  return result;
}

function mergeObj(baseObj, incomingObj, defaults) {
  const a = { ...defaults, ...(isPlainObject(baseObj) ? baseObj : {}) };
  const b = isPlainObject(incomingObj) ? incomingObj : {};
  const tA = toTs(a.updatedAt);
  const tB = toTs(b.updatedAt);
  if (tB >= tA && tB > 0) {
    return { ...a, ...b, updatedAt: tB };
  }
  return { ...defaults, ...b, ...a, updatedAt: Math.max(tA, tB) };
}

export function mergeStudyState(base, incoming) {
  const empty = createEmptyState();
  const safeA = isPlainObject(base) ? base : empty;
  const safeB = isPlainObject(incoming) ? incoming : empty;
  const merged = {
    version: 2,
    updatedAt: Math.max(toTs(safeA.updatedAt), toTs(safeB.updatedAt), Date.now()),
    meta: mergeObj(safeA.meta, safeB.meta, empty.meta),
    settings: mergeObj(safeA.settings, safeB.settings, empty.settings),
  };
  for (const key of RECORD_MAPS) {
    merged[key] = mergeMap(safeA[key], safeB[key]);
  }
  return merged;
}

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function decodeBase64Utf8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function getHostBridge() {
  try {
    if (window.parent && window.parent !== window && window.parent.SUIWIND_BRIDGE?.ncreSave) {
      return window.parent.SUIWIND_BRIDGE;
    }
    if (window.opener && window.opener.SUIWIND_BRIDGE?.ncreSave) {
      return window.opener.SUIWIND_BRIDGE;
    }
  } catch {
    // ignore cross-origin
  }
  return null;
}

export class StudyStore {
  constructor() {
    this.state = this.loadLocal();
    this.listeners = new Set();
    this.syncStatus = {
      mode: 'local',
      message: '仅本地（日历登录云账号后自动同步）',
    };
    this.refreshCloudStatus();
  }

  loadLocal() {
    try {
      const bridge = getHostBridge();
      const bridged = bridge?.ncreRead?.();
      const primary = localStorage.getItem(STORAGE_KEY);
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      let state = createEmptyState();
      if (legacy) state = mergeStudyState(state, JSON.parse(legacy));
      if (primary) state = mergeStudyState(state, JSON.parse(primary));
      if (bridged) state = mergeStudyState(state, bridged);
      return state;
    } catch {
      return createEmptyState();
    }
  }

  saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this.state, this.syncStatus);
  }

  refreshCloudStatus() {
    const bridge = getHostBridge();
    if (!bridge?.ncreCloudStatus) {
      this.syncStatus = {
        mode: 'local',
        message: '本地保存（在日历内登录 Supabase 即自动云同步）',
      };
      return;
    }
    const info = bridge.ncreCloudStatus();
    if (info.loggedIn) {
      this.syncStatus = {
        mode: 'connected',
        message: `Supabase 云同步 · ${info.status || '已连接'}`,
      };
    } else {
      this.syncStatus = {
        mode: 'local',
        message: '仅本地（在日历顶栏登录云同步即可跨端同步）',
      };
    }
  }

  mutate(updater) {
    const next = structuredClone(this.state);
    updater(next, Date.now());
    next.updatedAt = Date.now();
    this.state = next;
    this.saveLocal();
    const bridge = getHostBridge();
    if (bridge?.ncreSave) {
      try {
        bridge.ncreSave(this.state);
      } catch {
        // ignore
      }
    }
    this.refreshCloudStatus();
    this.notify();
  }

  reloadFromStorage() {
    this.state = this.loadLocal();
    this.refreshCloudStatus();
    this.notify();
  }

  async uploadCloudNow() {
    const bridge = getHostBridge();
    if (!bridge?.ncreUpload) return false;
    await bridge.ncreUpload();
    this.reloadFromStorage();
    return true;
  }

  async downloadCloudNow() {
    const bridge = getHostBridge();
    if (!bridge?.ncreDownload) return false;
    await bridge.ncreDownload();
    this.reloadFromStorage();
    return true;
  }

  syncDeadlinesToCalendar(remove = false) {
    const bridge = getHostBridge();
    if (!bridge?.ncreAddDeadlines) return null;
    return bridge.ncreAddDeadlines(remove);
  }

  exportJsonString() {
    return JSON.stringify(this.state, null, 2);
  }

  importFromObject(parsed) {
    if (!isPlainObject(parsed) || parsed.version !== 2) {
      throw new Error('备份格式不正确（需为本工具 v2 备份）');
    }
    this.state = mergeStudyState(this.state, parsed);
    this.saveLocal();
    const bridge = getHostBridge();
    if (bridge?.ncreSave) {
      bridge.ncreSave(this.state);
    }
    this.refreshCloudStatus();
    this.notify();
  }

  generateSyncCode() {
    return `NCRE2:${encodeBase64Utf8(JSON.stringify(this.state))}`;
  }

  applySyncCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('NCRE2:')) {
      throw new Error('同步码必须以 NCRE2: 开头');
    }
    const parsed = JSON.parse(decodeBase64Utf8(trimmed.slice(6)));
    this.importFromObject(parsed);
  }
}
