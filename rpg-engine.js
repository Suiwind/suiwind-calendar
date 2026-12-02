/* 苏伊温德日历 · 此间纪元：绿老头简笔画 RPG 冒险学园核心引擎 V3
 * 严格保持 Phase 1–2 底层数据结构 (rpgState)、唯一 txId 防刷撤销流水账本 (txLedger)、
 * 旧高数(48)/财经(80)/JSON导入导出/Supabase云同步、46款手绘家具、Web Audio 白噪音与 AI 评经验逻辑 100% 不变；
 * V3 纯 UI/UX 重构：
 *   - 全屏单视口手绘游戏舞台（冒险原野 ⇄ 绿老头小屋），零滚动、留白充足
 *   - 单行透明悬浮 HUD + 底部悬浮游戏功能栏 + 装修矮托盘 + 点击弹窗/抽屉系统
 */
(function (global) {
  'use strict';

  const DATA = global.SUIWIND_RPG_DATA;
  if (!DATA) {
    console.error('SUIWIND_RPG_DATA 未加载');
    return;
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[c]));
  const uid = () => (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : (Date.now().toString(36) + Math.random().toString(36).slice(2, 9)));
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));

  /* ===== 纯离线 Web Audio 柔和白噪音合成引擎（粉红/布朗滤波 + 平滑淡入淡出） ===== */
  const WhiteNoise = (() => {
    let ctx = null;
    let masterGain = null;
    let playing = false;
    let nodes = {};
    let crackleTimer = null;
    let suspendTimer = null;
    let vols = { rain: 45, fire: 35, wind: 25 };
    let mutedByEyeCare = false;

    function createPinkBuffer(audioCtx) {
      const len = audioCtx.sampleRate * 4;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
        b6 = w * 0.115926;
      }
      return buf;
    }

    function createBrownBuffer(audioCtx) {
      const len = audioCtx.sampleRate * 4;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const out = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.025 * w) / 1.025;
        out[i] = last * 2.4;
      }
      return buf;
    }

    function ensureGraph() {
      if (ctx) return true;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);

      const pinkBuf = createPinkBuffer(ctx);
      const brownBuf = createBrownBuffer(ctx);

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = pinkBuf;
      rainSrc.loop = true;
      const rainHp = ctx.createBiquadFilter();
      rainHp.type = 'highpass';
      rainHp.frequency.value = 150;
      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 780;
      rainLp.Q.value = 0.55;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainHp);
      rainHp.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(masterGain);

      const rainSparkSrc = ctx.createBufferSource();
      rainSparkSrc.buffer = pinkBuf;
      rainSparkSrc.loop = true;
      const rainSparkBp = ctx.createBiquadFilter();
      rainSparkBp.type = 'bandpass';
      rainSparkBp.frequency.value = 1850;
      rainSparkBp.Q.value = 1.6;
      const rainSparkGain = ctx.createGain();
      rainSparkGain.gain.value = 0;
      rainSparkSrc.connect(rainSparkBp);
      rainSparkBp.connect(rainSparkGain);
      rainSparkGain.connect(masterGain);
      rainSrc.start();
      rainSparkSrc.start();

      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = brownBuf;
      fireSrc.loop = true;
      const fireBp = ctx.createBiquadFilter();
      fireBp.type = 'bandpass';
      fireBp.frequency.value = 165;
      fireBp.Q.value = 0.85;
      const fireGain = ctx.createGain();
      fireGain.gain.value = 0;
      fireSrc.connect(fireBp);
      fireBp.connect(fireGain);
      fireGain.connect(masterGain);
      fireSrc.start();

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = pinkBuf;
      windSrc.loop = true;
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 340;
      windBp.Q.value = 2.3;
      const lfoFreq = ctx.createOscillator();
      lfoFreq.type = 'sine';
      lfoFreq.frequency.value = 0.085;
      const lfoFreqGain = ctx.createGain();
      lfoFreqGain.gain.value = 125;
      lfoFreq.connect(lfoFreqGain);
      lfoFreqGain.connect(windBp.frequency);

      const windModGain = ctx.createGain();
      windModGain.gain.value = 0.8;
      const lfoAmp = ctx.createOscillator();
      lfoAmp.type = 'sine';
      lfoAmp.frequency.value = 0.055;
      const lfoAmpGain = ctx.createGain();
      lfoAmpGain.gain.value = 0.22;
      lfoAmp.connect(lfoAmpGain);
      lfoAmpGain.connect(windModGain.gain);

      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windBp);
      windBp.connect(windModGain);
      windModGain.connect(windGain);
      windGain.connect(masterGain);
      windSrc.start();
      lfoFreq.start();
      lfoAmp.start();

      nodes = { rainGain, rainSparkGain, fireGain, windGain };
      return true;
    }

    function scheduleCrackle() {
      clearTimeout(crackleTimer);
      if (!playing || mutedByEyeCare || !ctx) return;
      crackleTimer = setTimeout(() => {
        if (playing && !mutedByEyeCare && ctx && ctx.state === 'running' && vols.fire > 3) {
          try {
            const len = Math.floor(ctx.sampleRate * (0.016 + Math.random() * 0.018));
            const b = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = b.getChannelData(0);
            for (let i = 0; i < len; i++) {
              const env = Math.exp(-i / (len * 0.24));
              d[i] = (Math.random() * 2 - 1) * env;
            }
            const src = ctx.createBufferSource();
            src.buffer = b;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 1050 + Math.random() * 680;
            bp.Q.value = 1.9;
            const g = ctx.createGain();
            g.gain.value = (vols.fire / 100) * (0.06 + Math.random() * 0.07);
            src.connect(bp);
            bp.connect(g);
            g.connect(masterGain);
            src.start();
          } catch {}
        }
        scheduleCrackle();
      }, 280 + Math.random() * 780);
    }

    function syncChannelGains() {
      if (!ctx || !nodes.rainGain) return;
      const active = playing && !mutedByEyeCare;
      const t = ctx.currentTime;
      const r = active ? vols.rain / 100 : 0;
      const f = active ? vols.fire / 100 : 0;
      const w = active ? vols.wind / 100 : 0;
      nodes.rainGain.gain.setTargetAtTime(r * 0.56, t, 0.14);
      nodes.rainSparkGain.gain.setTargetAtTime(r * 0.09, t, 0.14);
      nodes.fireGain.gain.setTargetAtTime(f * 0.52, t, 0.14);
      nodes.windGain.gain.setTargetAtTime(w * 0.42, t, 0.16);
    }

    function smoothStop() {
      playing = false;
      clearTimeout(crackleTimer);
      clearTimeout(suspendTimer);
      if (!ctx || !masterGain) return;
      const t = ctx.currentTime;
      try {
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setTargetAtTime(0.0001, t, 0.12);
        syncChannelGains();
        suspendTimer = setTimeout(() => {
          if (!playing && ctx && ctx.state === 'running') {
            ctx.suspend().catch(() => {});
          }
        }, 460);
      } catch {}
    }

    return {
      isPlaying: () => playing && !mutedByEyeCare,
      setVolumes(nextVols) {
        vols = {
          rain: clamp(nextVols?.rain ?? vols.rain, 0, 100),
          fire: clamp(nextVols?.fire ?? vols.fire, 0, 100),
          wind: clamp(nextVols?.wind ?? vols.wind, 0, 100)
        };
        syncChannelGains();
      },
      setEyeCareMute(mute) {
        mutedByEyeCare = !!mute;
        if (mutedByEyeCare) smoothStop();
      },
      start(nextVols) {
        if (mutedByEyeCare) return false;
        if (nextVols) this.setVolumes(nextVols);
        if (!ensureGraph()) return false;
        clearTimeout(suspendTimer);
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        playing = true;
        const t = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setTargetAtTime(0.76, t, 0.22);
        syncChannelGains();
        scheduleCrackle();
        return true;
      },
      stop: smoothStop,
      toggle(nextVols) {
        if (this.isPlaying()) {
          smoothStop();
          return false;
        }
        return this.start(nextVols);
      }
    };
  })();

  /* ===== 默认状态与向后兼容标准化（100% 保持既有 rpgState 结构零变动） ===== */
  function createDefaultRpgState() {
    const starterOwned = {};
    DATA.SHOP_CATALOG.forEach(item => {
      if (item.category === 'furniture' && item.starterOwned > 0) starterOwned[item.id] = item.starterOwned;
    });
    return {
      schemaVersion: 1,
      settings: {
        viewMode: 'rpg',
        activeScene: 'hall',
        eyeCareMode: false,
        chapter2Unlocked: false,
        localAiOnly: false,
        autoNoiseOnFocus: false,
        noiseVolumes: { rain: 45, fire: 35, wind: 25 }
      },
      starterCoins: 100,
      starterFish: 3,
      lockedTargetId: 'boss-transfer-2029',
      selectedFocusMode: 'icebreak',
      selectedFocusSubject: '高数',
      artifactNames: {
        wrist: '绿檀紫光檀南红手串（酒红线）',
        cup: '墨绿铜章玻璃杯',
        phone: '小米 15',
        weapon: '顺手主力战笔'
      },
      activeArtifactSlot: 'cup',
      dailyMonsters: {},
      wrongMonsters: [],
      customBosses: [],
      driverSubChecks: { k1: false, k2: false, k3: false, k4: false },
      cet4Scores: { '2027-06': '', '2027-12': '', '2028-06': '', '2028-12': '' },
      transferTargets: { math: 140, finance: 212, english: 98, englishRaw: 577 },
      transferMockOverrides: { math: '', finance: '' },
      customSideQuests: [],
      house: {
        tier: 1,
        wallpaperId: 'wall-draft',
        floorId: 'floor-oak',
        unlockedWallpapers: ['wall-draft'],
        unlockedFloors: ['floor-oak'],
        ownedCounts: starterOwned,
        placed: [
          { uid: 'p-init-desk', itemId: 'furn-desk-oak', x: 1, y: 1, flipX: false },
          { uid: 'p-init-cup',  itemId: 'furn-cup-emerald', x: 3, y: 1, flipX: false },
          { uid: 'p-init-cab',  itemId: 'furn-curio-cabinet', x: 1, y: 3, flipX: false }
        ],
        keepsakes: [
          {
            id: 'ks-bracelet',
            title: '绿檀紫光檀南红手串（酒红线）',
            date: '2026-10-26',
            story: '木火通明，稳心抗内耗。每当高数或分录卡壳时摩挲两圈，心神便重新落回笔尖。'
          }
        ]
      },
      weather: {
        current: 'sunny',
        unlocked: ['sunny', 'drizzle', 'storm', 'snow']
      },
      hajimi: {
        baseIntimacy: 10,
        lastLine: '喵呜～欢迎来到绿老头冒险学园！今天也极其稳健喵！',
        chatLogs: []
      },
      blindBox: {
        usedDraws: 0,
        drawHistory: [],
        restCoupons: [
          {
            id: 'coupon-init',
            text: '心安理得放空半日 · 零消费免罪休息券',
            used: false,
            createdAt: '2026-10-26'
          }
        ]
      },
      txLedger: {},
      txOrder: []
    };
  }

  function normalizeRpgState(raw) {
    const def = createDefaultRpgState();
    if (!raw || typeof raw !== 'object') return def;
    const s = { ...def, ...raw };
    s.settings = { ...def.settings, ...(raw.settings || {}) };
    s.settings.noiseVolumes = { ...def.settings.noiseVolumes, ...(raw.settings?.noiseVolumes || {}) };
    s.artifactNames = { ...def.artifactNames, ...(raw.artifactNames || {}) };
    s.dailyMonsters = (raw.dailyMonsters && typeof raw.dailyMonsters === 'object') ? { ...raw.dailyMonsters } : {};
    s.wrongMonsters = Array.isArray(raw.wrongMonsters) ? raw.wrongMonsters : [];
    s.customBosses = Array.isArray(raw.customBosses) ? raw.customBosses : [];
    s.driverSubChecks = { ...def.driverSubChecks, ...(raw.driverSubChecks || {}) };
    s.cet4Scores = { ...def.cet4Scores, ...(raw.cet4Scores || {}) };
    s.transferTargets = { ...def.transferTargets, ...(raw.transferTargets || {}) };
    s.transferMockOverrides = { ...def.transferMockOverrides, ...(raw.transferMockOverrides || {}) };
    s.customSideQuests = Array.isArray(raw.customSideQuests) ? raw.customSideQuests : [];
    s.house = {
      ...def.house,
      ...(raw.house || {}),
      unlockedWallpapers: Array.isArray(raw.house?.unlockedWallpapers) ? [...new Set(['wall-draft', ...raw.house.unlockedWallpapers])] : ['wall-draft'],
      unlockedFloors: Array.isArray(raw.house?.unlockedFloors) ? [...new Set(['floor-oak', ...raw.house.unlockedFloors])] : ['floor-oak'],
      ownedCounts: { ...def.house.ownedCounts, ...(raw.house?.ownedCounts || {}) },
      placed: Array.isArray(raw.house?.placed) ? raw.house.placed : def.house.placed,
      keepsakes: Array.isArray(raw.house?.keepsakes) ? raw.house.keepsakes : def.house.keepsakes
    };
    s.weather = {
      current: raw.weather?.current || 'sunny',
      unlocked: Array.isArray(raw.weather?.unlocked) ? [...new Set(['sunny', 'drizzle', 'storm', 'snow', ...raw.weather.unlocked])] : def.weather.unlocked
    };
    s.hajimi = {
      ...def.hajimi,
      ...(raw.hajimi || {}),
      chatLogs: Array.isArray(raw.hajimi?.chatLogs) ? raw.hajimi.chatLogs : []
    };
    s.blindBox = {
      ...def.blindBox,
      ...(raw.blindBox || {}),
      drawHistory: Array.isArray(raw.blindBox?.drawHistory) ? raw.blindBox.drawHistory : [],
      restCoupons: Array.isArray(raw.blindBox?.restCoupons) ? raw.blindBox.restCoupons : def.blindBox.restCoupons
    };
    s.txLedger = (raw.txLedger && typeof raw.txLedger === 'object') ? { ...raw.txLedger } : {};
    s.txOrder = Array.isArray(raw.txOrder) ? [...raw.txOrder] : Object.keys(s.txLedger);
    return s;
  }

  /* ===== 等级经验曲线 ===== */
  function expNeededForNext(lv) { return Math.round(60 + (lv - 1) * 12); }

  function computeLevelInfo(totalExp) {
    let exp = Math.max(0, Math.round(totalExp || 0));
    let lv = 1;
    while (lv < 120) {
      const need = expNeededForNext(lv);
      if (exp >= need) { exp -= need; lv++; } else break;
    }
    const nextNeed = expNeededForNext(lv);
    let titleObj = DATA.LEVEL_TITLES[0];
    for (const t of DATA.LEVEL_TITLES) { if (lv >= t.minLv) titleObj = t; }
    return {
      level: lv,
      curExp: exp,
      nextNeed,
      pct: Math.min(100, Math.round((exp / Math.max(1, nextNeed)) * 100)),
      title: titleObj.title,
      stage: titleObj.stage,
      weaponName: titleObj.weaponName,
      titleDesc: titleObj.desc
    };
  }

  /* ===== 宿主桥接与纯界面 UI 态（不污染持久化） ===== */
  let host = null;
  let state = createDefaultRpgState();

  const ui = {
    activeModal: '',     // '' | 'focus' | 'train' | 'dungeon' | 'bag' | 'tavern' | 'hajimi' | 'weather' | 'keepsake' | 'shop' | 'house'
    modalSubTab: '',     // 各弹窗内部子页签
    unitDrawer: '',      // '' | 'math' | 'finance'
    decorating: false,
    selectedShopCat: 'all',
    placingItemId: '',
    selectedPlacedUid: '',
    movingPlacedUid: '',
    hajimiMoodOverride: '',
    pendingAiEval: null,
    aiEvalBusy: false,
    customBossFormOpen: false,
    pendingFxText: '',
    pendingFxLevelUp: false
  };

  function openSubModal(name, subTab = '') {
    ui.activeModal = name;
    if (subTab) {
      ui.modalSubTab = subTab;
    } else {
      const defaults = { train: 'subjects', dungeon: 'daily', bag: 'artifacts', hajimi: 'eval', keepsake: 'trophies' };
      ui.modalSubTab = defaults[name] || '';
    }
    if (name) ui.decorating = false;
    render();
  }

  function closeSubModal() {
    ui.activeModal = '';
    ui.unitDrawer = '';
    render();
  }

  function todayKey() { return host ? host.todayKey() : new Date().toISOString().slice(0, 10); }
  function todayDate() { return host ? host.todayDate() : new Date(); }
  function isSaturday(dateObj = todayDate()) { return dateObj.getDay() === 6; }
  function saveState() { if (host) host.saveRpgState(state); }

  function pickFrom(arr) {
    if (!Array.isArray(arr) || !arr.length) return '今天也极其稳健喵！';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pickHajimiQuote(category = 'context') {
    const Q = DATA.HAJIMI_QUOTES || {};
    if (category !== 'context' && Q[category]) return pickFrom(Q[category]);
    const pool = [...(Q.pat || [])];
    if (isSaturday()) pool.push(...(Q.saturday || []));
    const w = state.weather?.current;
    if (w === 'drizzle' || w === 'storm') pool.push(...(Q.rain || []));
    if (w === 'snow') pool.push(...(Q.snow || []));
    const hr = new Date().getHours();
    if (hr >= 5 && hr <= 10) pool.push(...(Q.morning || []));
    else if (hr >= 22 || hr <= 4) pool.push(...(Q.night || []));
    return pickFrom(pool);
  }

  function resolveHajimiMood() {
    const activeTimer = host?.getLS()?.studyTimer?.active;
    if (activeTimer) return 'focus';
    if (ui.hajimiMoodOverride) return ui.hajimiMoodOverride;
    if (isSaturday()) return 'saturday';
    return 'idle';
  }

  /* ===== 0.8s 轻量多巴胺金光扫卡 + 飘字（受极简护眼全局开关严格控制） ===== */
  function queueDopamineFx(text, isLevelUp = false) {
    if (state.settings.eyeCareMode) return;
    if (isLevelUp) { ui.pendingFxText = text; ui.pendingFxLevelUp = true; }
    else if (!ui.pendingFxLevelUp && text) { ui.pendingFxText = text; }
  }

  function flushDopamineFx() {
    if (state.settings.eyeCareMode || !ui.pendingFxText) {
      ui.pendingFxText = ''; ui.pendingFxLevelUp = false; return;
    }
    const txt = ui.pendingFxText;
    const isLv = ui.pendingFxLevelUp;
    ui.pendingFxText = ''; ui.pendingFxLevelUp = false;

    if (typeof document === 'undefined' || !document.body) return;
    const pill = document.querySelector('#rpgWorldRoot .rpg-hud-hero-pill');
    if (pill) {
      pill.classList.remove('rpg-shine-hit');
      void pill.offsetWidth;
      pill.classList.add('rpg-shine-hit');
      setTimeout(() => pill.classList.remove('rpg-shine-hit'), 850);
    }
    const pop = document.createElement('div');
    pop.className = 'rpg-float-reward' + (isLv ? ' is-levelup' : '');
    pop.textContent = txt;
    document.body.appendChild(pop);
    setTimeout(() => pop.remove(), 900);
  }

  /* ===== 核心工程铁律：唯一 txId 流水账本与精准回滚重算引擎 ===== */
  function recordTx(txInput, silentSave = false) {
    const txId = String(txInput.txId || ('tx-' + uid()));
    const existing = state.txLedger[txId];
    if (existing && !existing.revoked && !txInput.allowReplace) {
      return { applied: false, duplicate: true, tx: existing };
    }
    const prevLv = silentSave ? 0 : getDerived().lvInfo.level;
    const d = txInput.deltas || {};
    const tx = {
      txId,
      type: txInput.type || 'misc',
      label: String(txInput.label || '冒险记录'),
      subject: String(txInput.subject || '综合'),
      dateKey: txInput.dateKey || todayKey(),
      createdAt: existing && !txInput.allowReplace ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      revoked: false,
      deltas: {
        exp: Math.round(Number(d.exp) || 0),
        coins: Math.round(Number(d.coins) || 0),
        fish: Math.round(Number(d.fish) || 0),
        enMinutes: Math.round(Number(d.enMinutes) || 0),
        atk: Math.round(Number(d.atk) || 0),
        def: Math.round(Number(d.def) || 0),
        spd: Math.round(Number(d.spd) || 0),
        maxHp: Math.round(Number(d.maxHp) || 0),
        shield: Math.round(Number(d.shield) || 0),
        skillPts: {
          math: Math.round(Number(d.skillPts?.math) || 0),
          finance: Math.round(Number(d.skillPts?.finance) || 0),
          english: Math.round(Number(d.skillPts?.english) || 0),
          fitness: Math.round(Number(d.skillPts?.fitness) || 0)
        },
        grit: Math.round(Number(d.grit) || 0),
        blindDraws: Math.round(Number(d.blindDraws) || 0),
        intimacy: Math.round(Number(d.intimacy) || 0),
        water: Math.round(Number(d.water) || 0),
        damages: Array.isArray(d.damages) ? d.damages.map(x => ({
          targetId: String(x.targetId),
          amount: Math.max(0, Math.round(Number(x.amount) || 0))
        })).filter(x => x.targetId && x.amount > 0) : []
      },
      meta: txInput.meta || {}
    };
    state.txLedger[txId] = tx;
    state.txOrder = [txId, ...state.txOrder.filter(id => id !== txId)].slice(0, 800);
    checkStreakBlindBox(true);

    if (!silentSave) {
      const nextLvInfo = getDerived().lvInfo;
      if (prevLv > 0 && nextLvInfo.level > prevLv) {
        ui.hajimiMoodOverride = 'victory';
        state.hajimi.lastLine = `哇塞晋升 Lv.${nextLvInfo.level}「${nextLvInfo.title}」啦！今天也极其稳健喵🎉！`;
        queueDopamineFx(`✨ 晋升 Lv.${nextLvInfo.level} · ${nextLvInfo.title}！`, true);
      } else if (tx.deltas.exp > 0 || tx.deltas.coins > 0) {
        const parts = [];
        if (tx.deltas.exp > 0) parts.push(`+${tx.deltas.exp} EXP`);
        if (tx.deltas.coins > 0) parts.push(`+${tx.deltas.coins} 喵币`);
        if (tx.deltas.fish > 0) parts.push(`+${tx.deltas.fish} 🐟`);
        if (parts.length && ['focus', 'daily_monster', 'wrong_monster', 'term_slay', 'boss_clear', 'ai_eval', 'fitness'].includes(tx.type)) {
          queueDopamineFx(`✨ ${parts.join('  ')}`, false);
        }
      }
      saveState();
    }
    return { applied: true, tx };
  }

  function revokeTx(txId, skipHostSync = false) {
    const tx = state.txLedger[txId];
    if (!tx || tx.revoked) return false;
    tx.revoked = true;
    tx.revokedAt = new Date().toISOString();

    if (!skipHostSync && host) {
      if (tx.type === 'unit_math' && tx.meta?.unitId) host.setUnitRaw('math', tx.meta.unitId, false);
      else if (tx.type === 'unit_finance' && tx.meta?.unitId) host.setUnitRaw('finance', tx.meta.unitId, false);
      else if (tx.type === 'focus' && tx.meta?.sessionId) host.removeFocusSessionRaw(tx.meta.sessionId);
    }
    if (tx.type === 'driver_sub' && tx.meta?.subId) {
      state.driverSubChecks[tx.meta.subId] = false;
    } else if (tx.type === 'cet4_score' && tx.meta?.slotId) {
      state.cet4Scores[tx.meta.slotId] = '';
    } else if (tx.type === 'shop_buy' && tx.meta?.itemId) {
      const id = tx.meta.itemId;
      const item = DATA.SHOP_CATALOG.find(x => x.id === id);
      if (item?.category === 'wallpaper') {
        state.house.unlockedWallpapers = state.house.unlockedWallpapers.filter(w => w !== item.styleTargetId);
        if (state.house.wallpaperId === item.styleTargetId) state.house.wallpaperId = 'wall-draft';
      } else if (item?.category === 'floor') {
        state.house.unlockedFloors = state.house.unlockedFloors.filter(f => f !== item.styleTargetId);
        if (state.house.floorId === item.styleTargetId) state.house.floorId = 'floor-oak';
      } else {
        state.house.ownedCounts[id] = Math.max(0, (state.house.ownedCounts[id] || 0) - 1);
        const placedIdx = state.house.placed.findIndex(p => p.itemId === id);
        const placedCount = state.house.placed.filter(p => p.itemId === id).length;
        if (placedCount > (state.house.ownedCounts[id] || 0) && placedIdx >= 0) {
          state.house.placed.splice(placedIdx, 1);
        }
      }
    } else if (tx.type === 'house_upgrade' && tx.meta?.prevTier) {
      state.house.tier = tx.meta.prevTier;
    }

    saveState();
    if (host) host.refreshHostViews();
    render();
    return true;
  }

  function getDerived() {
    const tk = todayKey();
    let totalExp = 0, netCoins = Number(state.starterCoins || 100), netFish = Number(state.starterFish || 3);
    let enMinutesTotal = 0, enMinutesToday = 0;
    let atk = 10, def = 10, spd = 10, maxHp = 100, shieldToday = 0, grit = 0;
    let totalBlindDraws = 0, intimacy = Number(state.hajimi?.baseIntimacy || 10), waterToday = 0;
    const skillPts = { math: 0, finance: 0, english: 0, fitness: 0 };
    const damageMap = {};
    const activeStudyDates = new Set();

    Object.values(state.txLedger).forEach(tx => {
      if (!tx || tx.revoked) return;
      const d = tx.deltas || {};
      totalExp += Number(d.exp || 0);
      netCoins += Number(d.coins || 0);
      netFish += Number(d.fish || 0);
      enMinutesTotal += Number(d.enMinutes || 0);
      if (tx.dateKey === tk) {
        enMinutesToday += Number(d.enMinutes || 0);
        shieldToday += Number(d.shield || 0);
        waterToday += Number(d.water || 0);
      }
      atk += Number(d.atk || 0);
      def += Number(d.def || 0);
      spd += Number(d.spd || 0);
      maxHp += Number(d.maxHp || 0);
      grit += Number(d.grit || 0);
      totalBlindDraws += Number(d.blindDraws || 0);
      intimacy += Number(d.intimacy || 0);
      skillPts.math += Number(d.skillPts?.math || 0);
      skillPts.finance += Number(d.skillPts?.finance || 0);
      skillPts.english += Number(d.skillPts?.english || 0);
      skillPts.fitness += Number(d.skillPts?.fitness || 0);
      (d.damages || []).forEach(dmg => {
        damageMap[dmg.targetId] = (damageMap[dmg.targetId] || 0) + Number(dmg.amount || 0);
      });
      if (['unit_math', 'unit_finance', 'focus', 'en_log', 'daily_monster', 'wrong_monster', 'fitness', 'ai_eval', 'term_slay'].includes(tx.type) && tx.dateKey) {
        activeStudyDates.add(tx.dateKey);
      }
    });

    spd += Math.floor(enMinutesTotal / 30);
    const lvInfo = computeLevelInfo(totalExp);
    const availableBlindDraws = Math.max(0, totalBlindDraws - Number(state.blindBox?.usedDraws || 0));

    let bestCet4Raw = 0;
    Object.values(state.cet4Scores || {}).forEach(v => {
      const n = Number(v);
      if (!Number.isNaN(n) && n > bestCet4Raw) bestCet4Raw = Math.min(710, Math.round(n));
    });
    const bestCet4Converted = bestCet4Raw > 0 ? Math.min(120, +(bestCet4Raw * 0.17).toFixed(1)) : 0;
    const cet4Stars = bestCet4Raw >= 577 ? 4 : bestCet4Raw >= 550 ? 3 : bestCet4Raw >= 500 ? 2 : bestCet4Raw >= 425 ? 1 : 0;

    return {
      totalExp: Math.max(0, totalExp), coins: netCoins, fish: netFish,
      enMinutesTotal: Math.max(0, enMinutesTotal), enMinutesToday: Math.max(0, enMinutesToday),
      atk, def, spd, maxHp, hp: maxHp, shieldToday, grit: Math.max(0, grit), skillPts,
      intimacy: Math.max(0, intimacy), waterToday: Math.max(0, waterToday),
      availableBlindDraws, totalBlindDraws, damageMap, activeStudyDates,
      bestCet4Raw, bestCet4Converted, cet4Stars, lvInfo
    };
  }

  function checkStreakBlindBox(silent = false) {
    const derived = getDerived();
    const dates = derived.activeStudyDates;
    const d = todayDate();
    let streak = 0;
    const cursor = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    const fmtLocal = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    while (dates.has(fmtLocal(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
    if (streak >= 3 && streak % 3 === 0) {
      const tk = todayKey();
      const milestoneTxId = `streak3:${tk}:s${streak}`;
      if (!state.txLedger[milestoneTxId]) {
        state.txLedger[milestoneTxId] = {
          txId: milestoneTxId, type: 'streak_bonus', label: `连续 ${streak} 天学习/健身达成 · 灵感盲盒 +1`,
          subject: '综合', dateKey: tk, createdAt: new Date().toISOString(), revoked: false,
          deltas: { exp: 15, coins: 10, fish: 0, enMinutes: 0, atk: 0, def: 0, spd: 0, maxHp: 0, shield: 0, skillPts: { math: 0, finance: 0, english: 0, fitness: 0 }, grit: 0, blindDraws: 1, intimacy: 0, water: 0, damages: [] },
          meta: { streak }
        };
        state.txOrder = [milestoneTxId, ...state.txOrder.filter(id => id !== milestoneTxId)];
        if (!silent && host) host.toast(`🎁 连续 ${streak} 天记录达成，获赠 1 次灵感盲盒！`, true);
      }
    }
  }

  function reconcileWithLegacyLS(LS) {
    if (!LS) return;
    let changed = false;
    const mathMap = LS.math?.completions || {};
    for (let d = 1; d <= 48; d++) {
      const k = String(d), txId = `unit:math:${k}`, entry = mathMap[k];
      if (entry && (!state.txLedger[txId] || state.txLedger[txId].revoked)) {
        const dk = typeof entry === 'string' ? entry.slice(0, 10) : (entry.date || todayKey());
        recordTx({ txId, type: 'unit_math', label: `高等数学 · Day ${d}`, subject: '高数', dateKey: dk, deltas: { exp: 38, coins: 14, fish: 1, atk: 2, skillPts: { math: 1 }, damages: [{ targetId: state.lockedTargetId || 'boss-transfer-2029', amount: 22 }] }, meta: { unitId: k } }, true);
        changed = true;
      }
    }
    const finMap = LS.finance?.completions || {};
    Object.keys(finMap).forEach(k => {
      if (!finMap[k]) return;
      const txId = `unit:finance:${k}`;
      if (!state.txLedger[txId] || state.txLedger[txId].revoked) {
        const entry = finMap[k], dk = typeof entry === 'string' ? entry.slice(0, 10) : (entry.date || todayKey());
        recordTx({ txId, type: 'unit_finance', label: `财经综合 · 原 Day ${k}`, subject: '财经', dateKey: dk, deltas: { exp: 34, coins: 12, fish: 1, def: 2, skillPts: { finance: 1 }, damages: [{ targetId: 'term-accounting', amount: 15 }, { targetId: 'boss-junior-acc', amount: 10 }, { targetId: state.lockedTargetId || 'boss-transfer-2029', amount: 18 }] }, meta: { unitId: k } }, true);
        changed = true;
      }
    });
    const sessions = Array.isArray(LS.studyTimer?.sessions) ? LS.studyTimer.sessions : [];
    sessions.forEach(sess => {
      if (!sess || !sess.id) return;
      const txId = `focus:session:${sess.id}`;
      if (!state.txLedger[txId]) {
        const min = Math.max(1, Math.round((Number(sess.focusSeconds) || 0) / 60));
        const subj = sess.subject || '综合', dk = String(sess.dateKey || (sess.startAt || '').slice(0, 10) || todayKey());
        recordTx(buildFocusTxPayload(sess.id, subj, min, sess.rpgMode || 'normal', sess.targetBossId || 'boss-transfer-2029', dk, sess.note || ''), true);
        changed = true;
      }
    });
    if (ensureTodayDailyMonster(true)) changed = true;
    if (changed) saveState();
  }

  function buildFocusTxPayload(sessionId, subject, minutes, mode, targetId, dateKey, note) {
    const min = Math.max(1, Math.round(minutes));
    const isDeep45 = mode === 'deep' && min >= 45;
    const isIce25 = mode === 'icebreak' && min >= 25;
    const exp = Math.max(6, Math.round(min * 1.2)) + (isDeep45 ? 18 : isIce25 ? 8 : 0);
    const coins = Math.max(3, Math.round(min * 0.65));
    const fish = min >= 45 ? 2 : min >= 25 ? 1 : 0;
    const derived = getDerived();
    const dmg = Math.max(8, Math.round(min * (1.2 + derived.atk * 0.03)));
    const damages = [{ targetId: targetId || state.lockedTargetId || 'boss-transfer-2029', amount: dmg }];
    const tk = dateKey || todayKey();
    if (subject === '英语' && state.dailyMonsters[tk]) damages.push({ targetId: `daily:${tk}`, amount: dmg });
    return {
      txId: `focus:session:${sessionId}`, type: 'focus',
      label: `专注结算 · ${subject} ${min}分钟${note ? '（' + note + '）' : ''}`, subject, dateKey: tk,
      deltas: {
        exp, coins, fish, enMinutes: subject === '英语' ? min : 0,
        atk: subject === '高数' && min >= 20 ? 1 : 0, def: subject === '财经' && min >= 20 ? 1 : 0,
        spd: subject === '英语' && min >= 20 ? 1 : 0, maxHp: subject === '健身' && min >= 15 ? 1 : 0,
        skillPts: { math: subject === '高数' && min >= 25 ? 1 : 0, finance: subject === '财经' && min >= 25 ? 1 : 0, english: subject === '英语' && min >= 25 ? 1 : 0, fitness: subject === '健身' && min >= 20 ? 1 : 0 },
        blindDraws: isDeep45 ? 1 : 0, damages
      },
      meta: { sessionId, minutes: min, mode }
    };
  }

  function ensureTodayDailyMonster(silent = false) {
    const d = todayDate();
    if (isSaturday(d)) return false;
    const tk = todayKey();
    if (state.dailyMonsters[tk]) return false;
    const hash = tk.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const preset = DATA.DAILY_ENGLISH_MONSTERS[hash % DATA.DAILY_ENGLISH_MONSTERS.length];
    state.dailyMonsters[tk] = { id: `daily:${tk}`, presetId: preset.id, name: preset.name, maxHp: preset.maxHp, dateKey: tk };
    if (!silent) saveState();
    return true;
  }

  function getAllTargetables(derived = getDerived()) {
    const list = [];
    const tk = todayKey();
    if (!isSaturday() && state.dailyMonsters[tk]) {
      const dm = state.dailyMonsters[tk];
      const dmg = derived.damageMap[dm.id] || 0;
      const slain = !!state.txLedger[`daily:slay:${tk}`] && !state.txLedger[`daily:slay:${tk}`].revoked;
      const remHp = slain ? 0 : Math.max(0, dm.maxHp - dmg);
      list.push({ id: dm.id, group: '每日英语怪', name: dm.name, maxHp: dm.maxHp, remHp, cleared: remHp <= 0 });
    }
    state.wrongMonsters.forEach(wm => {
      const slainTx = state.txLedger[`wrong:slay:${wm.id}`];
      const slain = !!(slainTx && !slainTx.revoked);
      const dmg = derived.damageMap[wm.id] || 0;
      const remHp = slain ? 0 : Math.max(0, wm.maxHp - dmg);
      list.push({ id: wm.id, group: '错题小怪', name: `错题 · ${wm.title}`, maxHp: wm.maxHp, remHp, cleared: remHp <= 0 });
    });
    DATA.TERM_MONSTERS_PRESETS.forEach(tm => {
      const slainTx = state.txLedger[`term:slay:${tm.id}`];
      const slain = !!(slainTx && !slainTx.revoked);
      const dmg = derived.damageMap[tm.id] || 0;
      const remHp = slain ? 0 : Math.max(0, tm.maxHp - dmg);
      list.push({ id: tm.id, group: '本学期期末6科', name: tm.name, maxHp: tm.maxHp, remHp, cleared: remHp <= 0 });
    });
    [...DATA.BOSS_PRESETS, ...state.customBosses].forEach(b => {
      if (b.chapter === 2 && !state.settings.chapter2Unlocked) return;
      const cleared = isBossCleared(b, derived);
      const dmg = derived.damageMap[b.id] || 0;
      const remHp = cleared ? 0 : Math.max(0, b.maxHp - dmg);
      list.push({ id: b.id, group: b.chapter === 2 ? '第二章 Boss' : '主线/考证 Boss', name: b.name, maxHp: b.maxHp, remHp, cleared });
    });
    return list;
  }

  function isBossCleared(boss, derived) {
    if (boss.defaultCleared) return true;
    const manualTx = state.txLedger[`boss:clear:${boss.id}`];
    if (manualTx && !manualTx.revoked) return true;
    if (boss.mechanic === 'subchecks') return (boss.subItems || []).every(it => !!state.driverSubChecks[it.id]);
    if (boss.mechanic === 'cet4_tower') return derived.bestCet4Raw >= 425;
    if (boss.mechanic === 'transfer_trinity') return getTransferScores(derived).totalCurrent >= boss.goldLine;
    return (derived.damageMap[boss.id] || 0) >= boss.maxHp;
  }

  function getTransferScores(derived = getDerived()) {
    const LS = host ? host.getLS() : null;
    const mathDone = Object.keys(LS?.math?.completions || {}).filter(k => !!LS.math.completions[k]).length;
    const finDone = Object.keys(LS?.finance?.completions || {}).filter(k => !!LS.finance.completions[k]).length;
    const autoMath = Math.min(150, Math.round((mathDone / 48) * 118 + Math.min(32, derived.skillPts.math * 1.2)));
    const autoFin = Math.min(230, Math.round((finDone / 80) * 182 + Math.min(48, derived.skillPts.finance * 1.2)));
    const hasMockMath = state.transferMockOverrides.math !== '' && state.transferMockOverrides.math != null;
    const hasMockFin = state.transferMockOverrides.finance !== '' && state.transferMockOverrides.finance != null;
    const curMath = hasMockMath ? clamp(state.transferMockOverrides.math, 0, 150) : autoMath;
    const curFin = hasMockFin ? clamp(state.transferMockOverrides.finance, 0, 230) : autoFin;
    const autoEnByHours = Math.min(85, Math.round((derived.enMinutesTotal / 60) * 1.5));
    const curEn = derived.bestCet4Converted > 0 ? derived.bestCet4Converted : autoEnByHours;
    const tMath = clamp(state.transferTargets.math ?? 140, 0, 150);
    const tFin = clamp(state.transferTargets.finance ?? 212, 0, 230);
    const tEn = clamp(state.transferTargets.english ?? 98, 0, 120);
    const tEnRaw = clamp(state.transferTargets.englishRaw || Math.round(tEn / 0.17), 0, 710);
    return { mathDone, finDone, curMath, curFin, curEn, totalCurrent: +(curMath + curFin + curEn).toFixed(1), tMath, tFin, tEn, tEnRaw, totalTarget: +(tMath + tFin + tEn).toFixed(1) };
  }

  /* ===== 核心动作 ===== */
  function syncUnitCheck(kind, id, checked) {
    const k = String(id);
    if (kind === 'math') {
      const txId = `unit:math:${k}`;
      if (checked) recordTx({ txId, type: 'unit_math', label: `高等数学 · Day ${k}`, subject: '高数', deltas: { exp: 38, coins: 14, fish: 1, atk: 2, skillPts: { math: 1 }, damages: [{ targetId: state.lockedTargetId || 'boss-transfer-2029', amount: 22 }] }, meta: { unitId: k } });
      else revokeTx(txId, true);
    } else if (kind === 'finance') {
      const txId = `unit:finance:${k}`;
      if (checked) recordTx({ txId, type: 'unit_finance', label: `财经综合 · 原 Day ${k}`, subject: '财经', deltas: { exp: 34, coins: 12, fish: 1, def: 2, skillPts: { finance: 1 }, damages: [{ targetId: 'term-accounting', amount: 15 }, { targetId: 'boss-junior-acc', amount: 10 }, { targetId: state.lockedTargetId || 'boss-transfer-2029', amount: 18 }] }, meta: { unitId: k } });
      else revokeTx(txId, true);
    }
    render();
  }

  function logEnglishMinutes(minutes, note = '') {
    const min = clamp(Math.round(minutes), 1, 600);
    if (!min || !host) return;
    const sessionId = 'en-' + uid();
    host.pushFocusSessionRaw({ id: sessionId, manual: true, dateKey: todayKey(), subject: '英语', energy: 'normal', rpgMode: 'en_free', targetBossId: state.lockedTargetId, timeClass: 'CORE-DEEP', note: note || '英语自由累计', startAt: new Date().toISOString(), endAt: new Date().toISOString(), focusSeconds: min * 60, breakSeconds: 0, recordedAt: new Date().toISOString() });
    recordTx(buildFocusTxPayload(sessionId, '英语', min, 'en_free', state.lockedTargetId, todayKey(), note || '英语时长累计'));
    host.refreshHostViews();
    host.toast(`已累计英语 ${min} 分钟 · 语感敏捷成长！`, true);
    render();
  }

  function slayDailyMonster() {
    const tk = todayKey(), dm = state.dailyMonsters[tk];
    if (!dm) return;
    const preset = DATA.DAILY_ENGLISH_MONSTERS.find(x => x.id === dm.presetId) || DATA.DAILY_ENGLISH_MONSTERS[0];
    const res = recordTx({ txId: `daily:slay:${tk}`, type: 'daily_monster', label: `斩杀每日英语怪 · ${dm.name}`, subject: '英语', deltas: { exp: preset.reward.exp, coins: preset.reward.coins, fish: preset.reward.fish, spd: preset.reward.spd, enMinutes: preset.reward.enMin, skillPts: { english: 1 }, damages: [{ targetId: dm.id, amount: dm.maxHp }, { targetId: state.lockedTargetId || 'boss-transfer-2029', amount: 20 }] } });
    if (res.applied) {
      ui.hajimiMoodOverride = 'victory';
      state.hajimi.lastLine = pickHajimiQuote('focusEnd');
      saveState();
      if (host) { host.refreshHostViews(); host.toast(`⚔️ 成功斩杀「${dm.name}」！+${preset.reward.exp} EXP +${preset.reward.coins} 喵币`, true); }
    }
    render();
  }

  function checkInFitness(modeId) {
    const m = DATA.FITNESS_MODES.find(x => x.id === modeId);
    if (!m) return;
    const damages = [{ targetId: state.lockedTargetId || 'boss-transfer-2029', amount: 15 }];
    if (m.linkedTermId) damages.push({ targetId: m.linkedTermId, amount: m.linkedDamage || 40 });
    recordTx({ txId: `fitness:${modeId}:${uid()}`, type: 'fitness', label: `健身打卡 · ${m.label}`, subject: '健身', deltas: { exp: m.exp, coins: m.coins, fish: m.fish, maxHp: m.maxHp, shield: m.shield, skillPts: { fitness: m.skillPt }, damages } });
    ui.hajimiMoodOverride = 'fitness';
    state.hajimi.lastLine = pickHajimiQuote('fitness');
    saveState();
    if (host) { host.refreshHostViews(); host.toast(`${m.icon} ${m.label}完成！永久 Max HP +${m.maxHp}，今日护盾 +${m.shield}`, true); }
    render();
  }

  function recordGrit(note = '') {
    const clean = String(note || '').trim() || '不完美尝试与勇敢复盘';
    recordTx({ txId: `grit:${uid()}`, type: 'grit', label: `愈挫愈勇 · ${clean}`, subject: '综合', deltas: { exp: 22, coins: 10, fish: 1, grit: 1 } });
    queueDopamineFx('🔥 愈挫愈勇 +1 · +22 EXP  +10 喵币');
    if (host) host.toast('🔥 愈挫愈勇勋章 +1！每一次卡壳复盘都真实算数', true);
    render();
  }

  function recordWaterCup() {
    recordTx({ txId: `water:${uid()}`, type: 'water', label: `${state.artifactNames.cup || '墨绿铜章玻璃杯'} · 喝水续蓝 +1 杯`, subject: '综合', deltas: { exp: 4, coins: 2, water: 1 } });
    queueDopamineFx('💧 墨绿玻璃杯续蓝 +1 杯 · +4 EXP');
    if (host) host.toast('💧 墨绿铜章玻璃杯续蓝 +1 杯！（+4 EXP +2 喵币）', true);
    render();
  }

  function localEvaluateReport(text, minutesHint) {
    const raw = String(text || '').trim();
    let subject = '综合';
    if (/高数|极限|导数|微分|积分|洛必达|级数|行列式|矩阵|向量|方程/.test(raw)) subject = '高数';
    else if (/财经|会计|借贷|分录|财管|经济|报表|成本|资产|初会|税/.test(raw)) subject = '财经';
    else if (/英语|单词|词汇|四级|cet|阅读|听力|翻译|写作|作文|长难句/i.test(raw)) subject = '英语';
    else if (/八段锦|平板支撑|健身|跑步|拉伸|运动|跳绳|力量/.test(raw)) subject = '健身';
    else if (/毛概|管理学|财经法|计算机|期末/.test(raw)) subject = '期末';
    let estMin = Number(minutesHint) || 0;
    if (!estMin) {
      const mMatch = raw.match(/(\d+)\s*(分钟|min)/i);
      const hMatch = raw.match(/(\d+(?:\.\d+)?)\s*(小时|h)/i);
      if (hMatch) estMin = Math.round(parseFloat(hMatch[1]) * 60);
      else if (mMatch) estMin = parseInt(mMatch[1], 10);
      else estMin = Math.min(60, Math.max(20, Math.round(raw.length * 1.2)));
    }
    estMin = clamp(estMin, 10, 180);
    const exp = clamp(Math.round(estMin * 1.15 + 8), 15, 120);
    const coins = clamp(Math.round(estMin * 0.55 + 5), 8, 60);
    const fish = estMin >= 45 ? 2 : 1;
    const damage = clamp(Math.round(estMin * 1.1 + 10), 15, 100);
    const comments = {
      '高数': '草稿纸沙沙响，高数难题也被你盘出毛茸茸的突破口啦喵🐾！',
      '财经': '借贷平平稳稳，你的审计护盾又厚实了一大截喵✨！',
      '英语': '语感敏捷蹭蹭涨，四级高分塔正在向你眨眼睛喵🐟！',
      '健身': '身体倍儿棒，绿老头和哈基米一起给你举小鱼干欢呼喵💪！',
      '期末': '期末小怪瑟瑟发抖，稳扎稳打全科拿下喵🌟！',
      '综合': '今天也极其稳健喵！哈基米给你盖上小红花🐾！'
    };
    return { id: uid(), mode: 'local', rawReport: raw, estMinutes: estMin, subject, exp, coins, fish, damage, comment: comments[subject] || comments['综合'] };
  }

  async function evaluateReportWithHajimi(text, minutesHint) {
    const clean = String(text || '').trim();
    if (!clean) { host?.toast('请先写一句今天学了什么喵～'); return; }
    const cfg = host ? host.getAiCfg() : { apiKey: '' };
    if (state.settings.localAiOnly || !cfg?.apiKey) {
      ui.pendingAiEval = localEvaluateReport(clean, minutesHint);
      render();
      return;
    }
    ui.aiEvalBusy = true;
    render();
    try {
      const sys = '你是陪伴专转本备考的小猫哈基米。根据用户学习汇报评定奖励，只输出紧凑单行JSON，禁Markdown代码块：{"subject":"高数|财经|英语|健身|期末|综合","exp":15到120整数,"coins":8到60整数,"fish":0到3整数,"damage":15到100整数,"comment":"30字内活泼可爱猫猫点评"}';
      const usr = minutesHint ? `${clean}（约${minutesHint}分钟）` : clean;
      const reply = await host.callAI(sys, usr, { temperature: 0.3 });
      const jsonMatch = String(reply).match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('JSON 解析为空');
      const parsed = JSON.parse(jsonMatch[0]);
      const validSubjects = ['高数', '财经', '英语', '健身', '期末', '综合'];
      ui.pendingAiEval = {
        id: uid(), mode: 'api', rawReport: clean, estMinutes: clamp(Number(minutesHint) || 25, 5, 240),
        subject: validSubjects.includes(parsed.subject) ? parsed.subject : '综合',
        exp: clamp(Math.round(parsed.exp), 10, 120), coins: clamp(Math.round(parsed.coins), 5, 60),
        fish: clamp(Math.round(parsed.fish), 0, 3), damage: clamp(Math.round(parsed.damage), 10, 100),
        comment: String(parsed.comment || '哈基米认真听完啦，今天超棒喵🐾！').slice(0, 42)
      };
    } catch {
      const fallback = localEvaluateReport(clean, minutesHint);
      fallback.comment = `${fallback.comment}（接口暂忙，已自动省流估算）`;
      ui.pendingAiEval = fallback;
      host?.toast('AI 接口未响应，已自动切换零消耗本地估算', false);
    } finally {
      ui.aiEvalBusy = false;
      render();
    }
  }

  function confirmPendingAiEval() {
    const ev = ui.pendingAiEval;
    if (!ev) return;
    const subj = ev.subject;
    const res = recordTx({
      txId: `ai-eval:${ev.id}`, type: 'ai_eval', label: `哈基米评经验（${subj}）· ${ev.rawReport.slice(0, 22)}`, subject: subj,
      deltas: {
        exp: ev.exp, coins: ev.coins, fish: ev.fish, enMinutes: subj === '英语' ? ev.estMinutes : 0,
        atk: subj === '高数' ? 1 : 0, def: subj === '财经' ? 1 : 0, spd: subj === '英语' ? 1 : 0, maxHp: subj === '健身' ? 1 : 0,
        skillPts: { math: subj === '高数' ? 1 : 0, finance: subj === '财经' ? 1 : 0, english: subj === '英语' ? 1 : 0, fitness: subj === '健身' ? 1 : 0 },
        intimacy: 2, damages: [{ targetId: state.lockedTargetId || 'boss-transfer-2029', amount: ev.damage }]
      }
    });
    if (res.applied) {
      ui.hajimiMoodOverride = subj === '健身' ? 'fitness' : 'victory';
      state.hajimi.lastLine = ev.comment;
      state.hajimi.chatLogs.unshift({ id: 'log-' + ev.id, at: new Date().toISOString(), dateKey: todayKey(), userText: ev.rawReport, catReply: `${ev.comment}（+${ev.exp} EXP / +${ev.coins} 喵币）`, appendedToReflect: false });
      state.hajimi.chatLogs = state.hajimi.chatLogs.slice(0, 50);
      ui.pendingAiEval = null;
      saveState();
      if (host) { host.refreshHostViews(); host.toast(`🐾 已开心收下哈基米评定的 +${ev.exp} EXP！`, true); }
      render();
    }
  }

  function drawBlindBox() {
    const derived = getDerived();
    if (derived.availableBlindDraws <= 0) { host?.toast('暂无盲盒次数：完成 45 分钟深潜专注或连续 3 天打卡即可获赠！'); return; }
    const candidates = DATA.BLIND_BOX_POOL.filter(entry => {
      if (entry.kind === 'weather') return !state.weather.unlocked.includes(entry.targetId);
      if (entry.kind === 'furniture') return !(state.house.ownedCounts[entry.targetId] > 0);
      return true;
    });
    const prize = candidates[Math.floor(Math.random() * candidates.length)] || DATA.BLIND_BOX_POOL[DATA.BLIND_BOX_POOL.length - 1];
    state.blindBox.usedDraws = Number(state.blindBox.usedDraws || 0) + 1;
    if (prize.kind === 'weather') {
      if (!state.weather.unlocked.includes(prize.targetId)) state.weather.unlocked.push(prize.targetId);
      state.weather.current = prize.targetId;
    } else if (prize.kind === 'furniture') {
      state.house.ownedCounts[prize.targetId] = (state.house.ownedCounts[prize.targetId] || 0) + 1;
    } else {
      state.blindBox.restCoupons.unshift({ id: 'coupon-' + uid(), text: '心安理得休息券（点击可改写你想做的零消费小事）', used: false, createdAt: todayKey() });
    }
    state.blindBox.drawHistory.unshift({ id: uid(), title: prize.title, at: new Date().toISOString() });
    ui.hajimiMoodOverride = 'victory';
    state.hajimi.lastLine = `欧气爆棚喵！盲盒开出「${prize.title}」，赢麻了喵🎁！`;
    queueDopamineFx(`🎁 盲盒开出：${prize.title}！`, true);
    saveState();
    host?.toast(`🎉 盲盒开出：${prize.title}！`, true);
    render();
  }

  function getHouseTierObj() { return DATA.HOUSE_TIERS.find(t => t.tier === state.house.tier) || DATA.HOUSE_TIERS[0]; }

  function canPlaceAt(itemId, gx, gy, ignoreUid = '') {
    const tier = getHouseTierObj(), item = DATA.SHOP_CATALOG.find(x => x.id === itemId);
    if (!item) return false;
    const w = item.w || 1, h = item.h || 1;
    if (gx < 1 || gy < 1 || gx + w - 1 > tier.cols || gy + h - 1 > tier.rows) return false;
    for (const p of state.house.placed) {
      if (p.uid === ignoreUid) continue;
      const pItem = DATA.SHOP_CATALOG.find(x => x.id === p.itemId);
      const pw = pItem?.w || 1, ph = pItem?.h || 1;
      if (gx <= p.x + pw - 1 && gx + w - 1 >= p.x && gy <= p.y + ph - 1 && gy + h - 1 >= p.y) return false;
    }
    return true;
  }

  function getUnplacedInventory() {
    const placedCounts = {};
    state.house.placed.forEach(p => { placedCounts[p.itemId] = (placedCounts[p.itemId] || 0) + 1; });
    const out = [];
    Object.entries(state.house.ownedCounts || {}).forEach(([itemId, total]) => {
      const item = DATA.SHOP_CATALOG.find(x => x.id === itemId);
      if (!item || item.category !== 'furniture') return;
      const left = Math.max(0, Number(total) - (placedCounts[itemId] || 0));
      if (left > 0) out.push({ item, left });
    });
    return out;
  }

  /* ===== V3 全屏手绘游戏舞台主渲染（一屏洁净视口 + 悬浮 HUD + 底部栏 + 点击弹窗） ===== */
  function render() {
    const root = document.getElementById('rpgWorldRoot');
    if (!root) return;

    ensureTodayDailyMonster(true);
    root.setAttribute('data-rpg-eyecare', state.settings.eyeCareMode ? 'on' : 'off');
    if (typeof document !== 'undefined' && document.body?.classList) {
      document.body.classList.toggle('rpg-eyecare-active', !!state.settings.eyeCareMode);
    }
    syncModalHeader();

    const derived = getDerived();
    const targets = getAllTargetables(derived);
    const curTarget = targets.find(t => t.id === state.lockedTargetId) || targets[targets.length - 1] || { id: 'boss-transfer-2029', name: '江苏专转本考试', remHp: 500, maxHp: 500 };
    const activeTimer = host?.getLS()?.studyTimer?.active || null;
    const isCottage = state.settings.activeScene === 'cottage';

    // 1. 顶部极简透明单行 HUD
    const tier = getHouseTierObj();
    const topHudHtml = `
      <header class="rpg-top-hud" aria-label="游戏状态栏">
        <div class="rpg-hud-hero-pill" data-rpg-act="open-modal" data-modal="bag" data-subtab="artifacts" title="查看主角属性、法器与 12 阶称号">
          <div class="rpg-hud-mini-ava">${DATA.renderHeroSvg(derived.lvInfo.stage)}</div>
          <div class="rpg-hud-hero-meta">
            <div class="rpg-hud-lv-line">${isCottage ? `🏡 ${esc(tier.name.replace(/^Lv\d\s*/, ''))}` : `Lv.${derived.lvInfo.level} ${esc(derived.lvInfo.title)}`}</div>
            <div class="rpg-hud-micro-bars">
              <span class="rpg-micro-bar hp" title="正向生命 ${derived.hp}/${derived.maxHp}"><i style="width:100%"></i></span>
              <span class="rpg-micro-bar exp" title="成长经验 ${derived.lvInfo.pct}%"><i style="width:${derived.lvInfo.pct}%"></i></span>
            </div>
          </div>
        </div>
        <div class="rpg-hud-right-group">
          <span class="rpg-hud-res" title="买房装修喵币">🪙 ${derived.coins}</span>
          <span class="rpg-hud-res" title="哈基米小鱼干">🐟 ${derived.fish}</span>
          ${derived.availableBlindDraws > 0 ? `<button type="button" class="rpg-hud-btn" data-rpg-act="open-modal" data-modal="bag" data-subtab="blindbox" title="有可开启的灵感盲盒">🎁 ${derived.availableBlindDraws}</button>` : ''}
          <button type="button" class="rpg-hud-btn ${state.settings.eyeCareMode ? 'is-on' : ''}" data-rpg-act="toggle-eyecare" title="护眼静音：关闭所有动画与白噪音">${state.settings.eyeCareMode ? '🔇' : '🌿'}<span class="hide-xs">${state.settings.eyeCareMode ? '护眼已开' : '护眼静音'}</span></button>
          <button type="button" class="rpg-hud-btn" data-rpg-act="switch-classic" title="切回原版极简列表模式">📋<span class="hide-xs">极简列表</span></button>
          <button type="button" class="rpg-hud-btn close-x" data-rpg-act="close-modal" aria-label="关闭学习中心">✕</button>
        </div>
      </header>`;

    // 2. 运行中专注计时悬浮胶囊（仅计时中出现，含暂停/结算按钮，不遮挡角色）
    const isTimerPaused = !!(activeTimer && activeTimer.phase !== 'focus');
    const liveFocusFloatHtml = activeTimer ? `
      <div class="rpg-focus-float-pill">
        <span class="small" style="font-weight:700">${isTimerPaused ? '⏸' : '⏱️'} ${esc(activeTimer.subject)}</span>
        <span class="rpg-focus-float-clock" id="rpgLiveClock">--:--</span>
        <button class="btn sm ghost" type="button" data-rpg-act="toggle-pause-focus" title="${isTimerPaused ? '继续专注计时' : '暂停计时休息片刻'}">${isTimerPaused ? '▶ 继续' : '⏸ 暂停'}</button>
        <button class="btn sm primary" type="button" id="rpgSettleFocusBtn" data-rpg-act="settle-focus">⚔️ 结算</button>
        <button class="btn sm ghost" type="button" data-rpg-act="cancel-focus" title="放弃本轮（零惩罚）">✕</button>
      </div>` : '';

    // 3. 主舞台：冒险原野 OR 绿老头小屋
    const stageHtml = isCottage
      ? renderCottageStage(derived)
      : renderFieldStage(derived, curTarget, activeTimer);

    // 4. 居中遮罩弹出层（仅点击按钮/热区时出现，关闭即回洁净画面）
    const modalHtml = ui.activeModal ? renderActiveSubModal(derived, targets, curTarget) : '';

    root.innerHTML = `<div class="rpg-game-viewport">${topHudHtml}${liveFocusFloatHtml}${stageHtml}${modalHtml}</div>`;
    updateLiveFocusClockDom();
    flushDopamineFx();
  }

  /* ===== 场景一：冒险原野全屏手绘舞台 ===== */
  function renderFieldStage(derived, curTarget, activeTimer) {
    const sat = isSaturday();
    const isTrinity = curTarget.id === 'boss-transfer-2029';
    const tri = isTrinity ? getTransferScores(derived) : null;

    const overheadPlateHtml = isTrinity ? `
      <div class="rpg-monster-plate">
        <div class="rpg-monster-plate-head">
          <span class="rpg-monster-plate-name">👑 江苏专转本大魔王</span>
          <span style="color:var(--rpg-emerald)">${tri.totalCurrent}/500</span>
        </div>
        <div class="rpg-trinity-track-wrap compact">
          <div class="rpg-gold-line" title="450 南审录取金线"><span class="rpg-gold-line-tag">✨ 450金线</span></div>
          <div class="rpg-trinity-track slim">
            <div class="rpg-seg-math" style="width:${(tri.curMath / 500 * 100).toFixed(1)}%"></div>
            <div class="rpg-seg-fin" style="width:${(tri.curFin / 500 * 100).toFixed(1)}%"></div>
            <div class="rpg-seg-en" style="width:${(tri.curEn / 500 * 100).toFixed(1)}%"></div>
          </div>
        </div>
      </div>` : `
      <div class="rpg-monster-plate">
        <div class="rpg-monster-plate-head">
          <span class="rpg-monster-plate-name">${esc(curTarget.name)}</span>
          <span>${curTarget.cleared ? '已通关 ✓' : `HP ${curTarget.remHp}/${curTarget.maxHp}`}</span>
        </div>
        <div class="rpg-bar coral mt-4"><i style="width:${curTarget.cleared ? 0 : Math.round((curTarget.remHp / Math.max(1, curTarget.maxHp)) * 100)}%"></i></div>
      </div>`;

    return `
      <main class="rpg-field-stage" aria-label="冒险原野游戏舞台">
        ${DATA.renderFieldBgSvg(sat)}
        ${sat && !activeTimer ? `<div class="rpg-sat-sky-badge">🌿 周六休整结界 · 休战放空（不刷日常怪）</div>` : ''}

        <div class="rpg-arena-actors">
          <!-- 舞台左侧：简笔画绿老头主角 + 4 法器微缩光环 -->
          <div class="rpg-hero-actor">
            <button type="button" class="rpg-hero-figure-btn" data-rpg-act="open-modal" data-modal="bag" data-subtab="artifacts" title="点击查看绿老头法器与称号">
              ${DATA.renderHeroCombatSvg(derived.lvInfo.stage, !!(activeTimer && activeTimer.phase === 'focus'))}
            </button>
            <div class="rpg-artifact-orbit" aria-label="4件随身法器快捷环">
              ${DATA.ARTIFACTS_DEFAULT.map(a => {
                const nm = state.artifactNames[a.slot] || a.defaultName;
                return a.interactive === 'water'
                  ? `<button type="button" class="rpg-orbit-orb" data-rpg-act="drink-water" title="${esc(nm)}：点击顺手记喝水 +1 杯（今日已饮 ${derived.waterToday} 杯）">${a.svg}</button>`
                  : `<button type="button" class="rpg-orbit-orb" data-rpg-act="orbit-artifact" data-slot="${a.slot}" title="${esc(nm)} · ${esc(a.passiveTitle)}">${a.svg}</button>`;
              }).join('')}
            </div>
          </div>

          <!-- 舞台右侧：仅展示当前锁定的 1 只怪物 / Boss -->
          <div class="rpg-monster-actor" data-rpg-act="open-modal" data-modal="dungeon" data-subtab="${isTrinity ? 'ch1' : 'daily'}" title="点击切换当前锁定怪物或查看副本">
            ${overheadPlateHtml}
            <div class="rpg-stage-monster-wrap">
              ${DATA.renderTargetMonsterSvg(curTarget)}
            </div>
            <span class="rpg-stage-hint-tag">点击换怪 / 副本 ⇄</span>
          </div>
        </div>

        <!-- 画面边缘小巧「🍵 酒馆」气泡图标 -->
        <button type="button" class="rpg-tavern-bubble" data-rpg-act="open-modal" data-modal="tavern" title="课余小酒馆 · 灵感支线（不影响500分主线）">🍵 酒馆</button>

        <!-- 底部悬浮游戏功能栏 -->
        <nav class="rpg-bottom-dock" aria-label="冒险主操作栏">
          <button type="button" class="rpg-dock-btn primary" data-rpg-act="open-modal" data-modal="focus"><span class="dock-ico">⚔️</span><span>专注出击</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="train" data-subtab="subjects"><span class="dock-ico">📖</span><span>修炼打卡</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="dungeon" data-subtab="daily"><span class="dock-ico">🗺️</span><span>副本换怪</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="bag" data-subtab="artifacts"><span class="dock-ico">🎒</span><span>背包法器</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="go-scene" data-scene="cottage"><span class="dock-ico">🏠</span><span>回家</span></button>
        </nav>
      </main>`;
  }

  /* ===== 场景二：绿老头小屋全屏沉浸室内舞台 ===== */
  function renderCottageStage(derived) {
    const tier = getHouseTierObj();
    const wall = DATA.WALLPAPER_STYLES.find(w => w.id === state.house.wallpaperId) || DATA.WALLPAPER_STYLES[0];
    const floor = DATA.FLOOR_STYLES.find(f => f.id === state.house.floorId) || DATA.FLOOR_STYLES[0];
    const weather = DATA.WEATHER_PRESETS.find(w => w.id === state.weather.current) || DATA.WEATHER_PRESETS[0];
    const hajimiMood = resolveHajimiMood();
    const unplaced = getUnplacedInventory();
    const selectedPlaced = state.house.placed.find(p => p.uid === ui.selectedPlacedUid) || null;

    // 房间网格（非装修模式隐藏生硬网格线，自然融为一体）
    const cells = [];
    const indoorCols = tier.cols - (tier.terraceCols || 0);
    for (let r = 1; r <= tier.rows; r++) {
      for (let c = 1; c <= tier.cols; c++) {
        const isTerrace = c > indoorCols;
        const isTerraceEdge = isTerrace && c === indoorCols + 1;
        cells.push(`<div class="rpg-grid-cell ${isTerrace ? 'is-terrace' : ''} ${isTerraceEdge ? 'is-terrace-edge' : ''}" style="grid-column:${c};grid-row:${r}" data-rpg-cell="${c},${r}">${ui.decorating ? `${c},${r}` : ''}</div>`);
      }
    }

    const placedHtml = state.house.placed.map(p => {
      const item = DATA.SHOP_CATALOG.find(x => x.id === p.itemId);
      if (!item) return '';
      const w = item.w || 1, h = item.h || 1;
      if (p.x + w - 1 > tier.cols || p.y + h - 1 > tier.rows) return '';
      const isSel = ui.decorating && ui.selectedPlacedUid === p.uid;
      return `
        <div class="rpg-placed-item ${p.flipX ? 'flipped' : ''} ${isSel ? 'selected' : ''}"
             style="grid-column:${p.x} / span ${w}; grid-row:${p.y} / span ${h}"
             title="${esc(item.name)}${ui.decorating ? '（点击选中调整）' : ''}"
             data-rpg-placed="${esc(p.uid)}">
          ${item.svg}
        </div>`;
    }).join('');

    // 装修模式底部矮托盘 vs 正常模式 5 键悬浮栏
    const bottomControlsHtml = ui.decorating ? `
      <div class="rpg-decorate-tray" aria-label="家具装修托盘">
        <div class="rpg-decorate-bar">
          <div class="flex-gap-sm" style="flex-wrap:wrap;align-items:center">
            <button class="btn sm primary" type="button" data-rpg-act="toggle-decorate">✓ 完成装修</button>
            ${selectedPlaced ? `
              <button class="btn sm soft" type="button" data-rpg-act="start-move-placed">${ui.movingPlacedUid ? '点空位放下' : '✥ 移动'}</button>
              <button class="btn sm soft" type="button" data-rpg-act="flip-placed">⇄ 翻转</button>
              <button class="btn sm danger" type="button" data-rpg-act="store-placed">📥 收回</button>
            ` : `<span class="rpg-sub">${ui.placingItemId ? '👉 点击房间淡虚线格放置家具' : '点下方托盘选家具摆放，或点房内家具调整'}</span>`}
          </div>
          <div class="flex-gap-sm">
            <select id="rpgWallSelect" aria-label="切换墙纸" style="width:auto;height:28px;font-size:11.5px;padding:0 6px">
              ${DATA.WALLPAPER_STYLES.filter(w => w.free || state.house.unlockedWallpapers.includes(w.id)).map(w => `<option value="${w.id}" ${state.house.wallpaperId === w.id ? 'selected' : ''}>墙：${esc(w.name.replace('（默认）', ''))}</option>`).join('')}
            </select>
            <select id="rpgFloorSelect" aria-label="切换地板" style="width:auto;height:28px;font-size:11.5px;padding:0 6px">
              ${DATA.FLOOR_STYLES.filter(f => f.free || state.house.unlockedFloors.includes(f.id)).map(f => `<option value="${f.id}" ${state.house.floorId === f.id ? 'selected' : ''}>地：${esc(f.name.replace('（默认）', ''))}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="rpg-decorate-strip">
          ${unplaced.length ? unplaced.map(({ item, left }) => `
            <button type="button" class="rpg-tray-chip ${ui.placingItemId === item.id ? 'active' : ''}" data-rpg-act="pick-place-item" data-item-id="${esc(item.id)}" title="${esc(item.name)} (${item.w}×${item.h})">
              ${item.svg}
              <span>${esc(item.name)} ×${left}</span>
            </button>
          `).join('') : '<span class="rpg-sub py-4">已购家具已全部摆进房间！可点「家具小铺」添置更多手绘好物。</span>'}
        </div>
      </div>` : `
      <nav class="rpg-bottom-dock" aria-label="小屋操作栏">
        <button type="button" class="rpg-dock-btn primary" data-rpg-act="go-scene" data-scene="hall"><span class="dock-ico">⚔️</span><span>出门冒险</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="toggle-decorate"><span class="dock-ico">🛋️</span><span>装修布置</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="shop"><span class="dock-ico">🛒</span><span>家具小铺</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="house"><span class="dock-ico">🏡</span><span>买房扩建</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="weather"><span class="dock-ico">🌧️</span><span>天气白噪音</span></button>
      </nav>`;

    const hearthMiniSvg = `<svg viewBox="0 0 72 72" fill="none"><rect x="8" y="14" width="56" height="52" rx="3" fill="#C97D64" stroke="#18221D" stroke-width="2"/><rect x="4" y="9" width="64" height="7" rx="2" fill="#8C6747" stroke="#18221D" stroke-width="1.8"/><path d="M20 66 V38 C20 27 28 22 36 22 C44 22 52 27 52 38 V66 Z" fill="#231D1A" stroke="#18221D" stroke-width="1.8"/><path d="M36 33 C42 41 44 49 40 57 C37 61 32 61 30 56 C27 49 31 40 36 33 Z" fill="#E88435"/><path d="M36 42 C39 46 40 51 37 56 C35 58 33 57 32 54 C32 50 34 46 36 42 Z" fill="#F8D466"/></svg>`;

    return `
      <main class="rpg-cottage-viewport arch-${tier.archStyle || 'loft'}" aria-label="绿老头小屋室内大场景">
        <!-- 上半部：应用当前壁纸 + 拱形窗 + 荣誉墙 + 暖炉角 -->
        <section class="rpg-cottage-wall-full ${wall.patternClass || 'wp-draft'}" style="background-color:${wall.bg}">
          <div class="rpg-cottage-window-area rpg-scene-hotspot" data-rpg-act="open-modal" data-modal="weather" title="点击切换天气与离线白噪音">
            <div class="rpg-window-frame ${tier.windowType || 'arch-single'}" style="background:${weather.skyBg}">
              ${DATA.renderWeatherWindowSvg(weather.id, tier.tier)}
            </div>
            <span class="rpg-hotspot-label">${weather.icon} ${esc(weather.name.replace('（盲盒限定）', ''))}</span>
          </div>

          <div class="rpg-wall-trophy-rack rpg-scene-hotspot" data-rpg-act="open-modal" data-modal="keepsake" data-subtab="trophies" title="点击查看荣誉徽章与手串纪念展示柜">
            <div class="rpg-wall-trophy-ledge">
              ${DATA.TROPHY_REGISTRY.map(tr => {
                const boss = DATA.BOSS_PRESETS.find(b => b.id === tr.bossId);
                const unlocked = tr.defaultUnlocked || (boss && isBossCleared(boss, derived));
                return `<span class="rpg-wall-badge-ico ${unlocked ? 'unlocked' : ''}" title="${esc(tr.title)}">${tr.badge}</span>`;
              }).join('')}
            </div>
            <span class="rpg-hotspot-label">🛡️ 荣誉墙 & 纪念柜</span>
          </div>

          <div class="rpg-wall-hearth-spot rpg-scene-hotspot" data-rpg-act="open-modal" data-modal="weather" title="点击打开壁炉白噪音混音器">
            ${hearthMiniSvg}
            <span class="rpg-hotspot-label">${WhiteNoise.isPlaying() ? '🔊 白噪音中' : '🔥 炉火音效'}</span>
          </div>
        </section>

        <!-- 下半部：应用当前地板 + 自由家具层 + 活生生生活在房间里的哈基米 -->
        <section class="rpg-cottage-floor-full ${floor.patternClass || 'fl-oak'} ${ui.decorating ? 'is-decorating-pad' : ''}" style="background-color:${floor.bg}">
          <div class="rpg-room-grid ${ui.decorating ? 'is-decorating' : ''}" style="--house-cols:${tier.cols};--house-rows:${tier.rows}">
            ${cells.join('')}
            ${placedHtml}
          </div>
        </section>

        <!-- 直接生活在房间里的简笔画哈基米（点击弹出 RPG NPC 对话弹窗） -->
        ${!ui.decorating ? `
          <div class="rpg-room-hajimi" data-rpg-act="open-modal" data-modal="hajimi" data-subtab="eval" title="点击与哈基米对话、喂小鱼干或请它评经验">
            <div class="rpg-hajimi-float-bubble">${esc(state.hajimi.lastLine)}</div>
            ${DATA.renderHajimiSvg(hajimiMood)}
          </div>` : ''}

        ${bottomControlsHtml}
      </main>`;
  }

  /* ===== 居中遮罩弹出抽屉内容渲染（10 个模块化弹窗，完整承载全部既有功能） ===== */
  function renderActiveSubModal(derived, targets, curTarget) {
    const m = ui.activeModal;
    let title = '', sizeCls = '', tabsHtml = '', bodyHtml = '';

    if (m === 'focus') {
      title = '⚔️ 专注出击 · 三档科学计时器';
      sizeCls = 'sm';
      const activeTimer = host?.getLS()?.studyTimer?.active || null;
      bodyHtml = activeTimer ? `
        <div class="rpg-card">
          <div class="row-spread">
            <b>正在专注 · ${esc(activeTimer.subject)}</b>
            <span class="rpg-chip emerald">🎯 ${esc(curTarget.name)}</span>
          </div>
          <div class="rpg-sub mt-6">当前计时已在舞台上方悬浮显示，专心投入即可，满时点「结算」发奖！</div>
          <div class="flex-gap-sm mt-12">
            <button class="btn ghost" type="button" data-rpg-act="toggle-pause-focus">${activeTimer.phase !== 'focus' ? '▶ 继续专注' : '⏸ 暂停片刻'}</button>
            <button class="btn primary" type="button" data-rpg-act="settle-focus">⚔️ 立即结算发奖</button>
            <button class="btn ghost" type="button" data-rpg-act="cancel-focus">放弃本轮（零惩罚）</button>
          </div>
        </div>` : `
        <div class="rpg-timer-modes">
          <button type="button" class="rpg-mode-card ${state.selectedFocusMode === 'icebreak' ? 'active' : ''}" data-rpg-act="pick-fmode" data-fmode="icebreak">
            <b>🧊 轻击破冰 · 25 分钟</b><small>零压力启动，满25分破冰加成</small>
          </button>
          <button type="button" class="rpg-mode-card ${state.selectedFocusMode === 'deep' ? 'active' : ''}" data-rpg-act="pick-fmode" data-fmode="deep">
            <b>🌊 深潜蓄力 · 45 分钟</b><small>啃硬骨头，满45分赠盲盒×1</small>
          </button>
          <button type="button" class="rpg-mode-card ${state.selectedFocusMode === 'flow' ? 'active' : ''}" data-rpg-act="pick-fmode" data-fmode="flow">
            <b>✨ 心流正计时 · ≥15分</b><small>不设上限，满15分可随时结算</small>
          </button>
        </div>
        <div class="grid-2 mt-10">
          <div>
            <label class="small">选择专注科目</label>
            <select id="rpgFocusSubj" class="mt-4">
              ${['高数', '财经', '英语', '期末', '健身', '综合'].map(s => `<option value="${s}" ${state.selectedFocusSubject === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="small">选择攻击目标</label>
            <select id="rpgFocusTarget" class="mt-4">
              ${targets.map(t => `<option value="${esc(t.id)}" ${state.lockedTargetId === t.id ? 'selected' : ''}>🎯 ${esc(t.name)} (${t.cleared ? '已通关' : 'HP ' + t.remHp})</option>`).join('')}
            </select>
          </div>
          <div class="full">
            <input id="rpgFocusNote" type="text" placeholder="本轮专注小目标（可选，如：二重积分 5 道题）">
          </div>
        </div>
        <div class="row-spread mt-12" style="flex-wrap:wrap;gap:8px">
          <label class="small inline-check-label">
            <input type="checkbox" id="rpgAutoNoiseChk" ${state.settings.autoNoiseOnFocus ? 'checked' : ''}> 开始专注自动播小屋白噪音
          </label>
          <button class="btn primary" type="button" data-rpg-act="start-focus">⚔️ 挥笔出击！</button>
        </div>`;
    } else if (m === 'train') {
      title = '📖 修炼打卡 · 主线队列 / 健身 / 错题笼';
      const st = ui.modalSubTab || 'subjects';
      tabsHtml = [
        ['subjects', '📚 三科进度'],
        ['fitness',  '💪 健身八段锦'],
        ['grit',     '👾 错题与愈挫愈勇']
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');

      if (st === 'subjects') {
        const LS = host ? host.getLS() : {};
        const mathDone = Object.keys(LS.math?.completions || {}).filter(k => !!LS.math.completions[k]).length;
        const finDone = Object.keys(LS.finance?.completions || {}).filter(k => !!LS.finance.completions[k]).length;
        const nextMath = host ? host.nextMathDay() : null;
        const nextFin = host ? host.nextFinDay() : null;
        let drawerHtml = '';
        if (ui.unitDrawer === 'math' && host) {
          drawerHtml = `<div class="rpg-card mt-10"><div class="rpg-sec-head"><h4>📐 高数 48 天基础队列</h4><button class="btn sm ghost" type="button" data-rpg-act="close-unit-drawer">收起</button></div><div class="rpg-unit-drawer-list">${host.getMathPlan().map(item => {
            const done = !!LS.math?.completions?.[String(item.day)];
            return `<label class="check-row ${done ? 'done' : ''}"><input type="checkbox" data-rpg-unit="math" data-unit-id="${item.day}" ${done ? 'checked' : ''}><div><div class="check-title">Day ${item.day} · ${esc(item.lectures?.[0]?.title?.replace(/^第\d+讲-/, '') || '')}</div><div class="check-meta">${item.lectures?.length || 0} 讲</div></div></label>`;
          }).join('')}</div></div>`;
        } else if (ui.unitDrawer === 'finance' && host) {
          drawerHtml = `<div class="rpg-card mt-10"><div class="rpg-sec-head"><h4>📜 财经综合 80 单元队列</h4><button class="btn sm ghost" type="button" data-rpg-act="close-unit-drawer">收起</button></div><div class="rpg-unit-drawer-list">${host.getFinanceOrder().map((d, idx) => {
            const item = host.finItem(d) || {}, done = !!LS.finance?.completions?.[String(d)];
            return `<label class="check-row ${done ? 'done' : ''}"><input type="checkbox" data-rpg-unit="finance" data-unit-id="${d}" ${done ? 'checked' : ''}><div><div class="check-title">${idx + 1}. ${esc(item.subject || '')} · ${esc(item.title || 'Day ' + d)}</div><div class="check-meta">原 Day ${d} · ${esc(item.target || '')}</div></div></label>`;
          }).join('')}</div></div>`;
        }
        bodyHtml = `
          <div class="rpg-subj-grid">
            <div class="rpg-card">
              <div class="row-spread"><b>高等数学</b><span class="rpg-chip">${mathDone}/48</span></div>
              <div class="rpg-bar mt-6"><i style="width:${Math.round(mathDone / 48 * 100)}%"></i></div>
              <div class="rpg-sub mt-6">${nextMath ? `下一棒：Day ${nextMath}` : '已满贯！'}</div>
              <div class="flex-gap-sm mt-8">
                ${nextMath ? `<button class="btn sm primary" type="button" data-rpg-act="quick-unit" data-kind="math" data-id="${nextMath}">完成 Day ${nextMath}</button>` : ''}
                <button class="btn sm ghost" type="button" data-rpg-act="open-unit-drawer" data-kind="math">明细</button>
              </div>
            </div>
            <div class="rpg-card">
              <div class="row-spread"><b>财经综合</b><span class="rpg-chip">${finDone}/80</span></div>
              <div class="rpg-bar gold mt-6"><i style="width:${Math.round(finDone / 80 * 100)}%"></i></div>
              <div class="rpg-sub mt-6">${nextFin ? `下一棒：原 Day ${nextFin}` : '已满贯！'}</div>
              <div class="flex-gap-sm mt-8">
                ${nextFin ? `<button class="btn sm primary" type="button" data-rpg-act="quick-unit" data-kind="finance" data-id="${nextFin}">完成 Day ${nextFin}</button>` : ''}
                <button class="btn sm ghost" type="button" data-rpg-act="open-unit-drawer" data-kind="finance">明细</button>
              </div>
            </div>
            <div class="rpg-card">
              <div class="row-spread"><b>英语自由时长</b><span class="rpg-chip emerald">${derived.enMinutesTotal} 分钟</span></div>
              <div class="rpg-sub mt-6">今日 ${derived.enMinutesToday} 分钟 · 四级折算 ${derived.bestCet4Converted || '—'} 分</div>
              <div class="flex-gap-sm mt-8" style="flex-wrap:wrap">
                <button class="btn sm soft" type="button" data-rpg-act="quick-en" data-min="15">+15分</button>
                <button class="btn sm soft" type="button" data-rpg-act="quick-en" data-min="30">+30分</button>
                <button class="btn sm ghost" type="button" data-rpg-act="custom-en">自定义</button>
              </div>
            </div>
          </div>${drawerHtml}`;
      } else if (st === 'fitness') {
        bodyHtml = `
          <div class="rpg-stats-grid mb-10">
            <div class="rpg-stat-box"><small>📐 逻辑攻击 ATK</small><strong>${derived.atk}</strong><span class="pt-tag">专精 ${derived.skillPts.math}</span></div>
            <div class="rpg-stat-box"><small>📜 账本防御 DEF</small><strong>${derived.def}</strong><span class="pt-tag">专精 ${derived.skillPts.finance}</span></div>
            <div class="rpg-stat-box"><small>🪶 语感敏捷 SPD</small><strong>${derived.spd}</strong><span class="pt-tag">专精 ${derived.skillPts.english}</span></div>
            <div class="rpg-stat-box"><small>💚 体魄 MaxHP</small><strong>${derived.maxHp}</strong><span class="pt-tag">盾 +${derived.shieldToday}</span></div>
          </div>
          <div class="rpg-fitness-btns">
            ${DATA.FITNESS_MODES.map(fm => `
              <button type="button" class="rpg-mode-card" data-rpg-act="fitness" data-fmode="${fm.id}">
                <b>${fm.icon} ${esc(fm.label)}</b>
                <small>${esc(fm.sub)}（永久 +${fm.maxHp} MaxHP）</small>
              </button>`).join('')}
          </div>`;
      } else {
        const activeWrongs = state.wrongMonsters.filter(wm => { const t = state.txLedger[`wrong:slay:${wm.id}`]; return !(t && !t.revoked); });
        bodyHtml = `
          <div class="rpg-card">
            <div class="rpg-sec-head"><h4>🔥 愈挫愈勇打卡（已累积 ${derived.grit} 枚勋章）</h4><span class="rpg-sub">100% 掉基础经验与小鱼干</span></div>
            <div class="composer-row">
              <input id="rpgGritInput" type="text" placeholder="记录不完美尝试 / 模考卡壳复盘 / 低电量保底…">
              <button class="btn sm primary" type="button" data-rpg-act="add-grit">愈挫愈勇 +1</button>
            </div>
          </div>
          <div class="rpg-card">
            <div class="rpg-sec-head"><h4>👾 轻量错题小怪笼（零失败惩罚，弄懂即斩杀）</h4></div>
            <div class="composer-row">
              <select id="rpgWrongSubj" style="width:88px;flex:0 0 auto"><option value="高数">高数</option><option value="财经">财经</option><option value="英语">英语</option><option value="期末">期末</option></select>
              <input id="rpgWrongTitle" type="text" placeholder="录入卡壳题型（如：隐函数偏导 / 资产负债表）">
              <button class="btn sm soft" type="button" data-rpg-act="add-wrong">捕获</button>
            </div>
            <div class="mt-8">
              ${activeWrongs.length ? activeWrongs.map(wm => `
                <div class="rpg-tx-row">
                  <div><span class="rpg-chip">${esc(wm.subject)}</span> <b>${esc(wm.title)}</b></div>
                  <div class="flex-gap-sm">
                    <button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${esc(wm.id)}">🎯 锁定</button>
                    <button class="btn sm primary" type="button" data-rpg-act="slay-wrong" data-wrong-id="${esc(wm.id)}">⚔️ 弄懂斩杀</button>
                  </div>
                </div>`).join('') : '<div class="rpg-sub">笼中暂无错题小怪。</div>'}
            </div>
          </div>`;
      }
    } else if (m === 'dungeon') {
      title = '🗺️ 副本换怪 · 专转本主线 & 技能进阶树';
      const st = ui.modalSubTab || 'daily';
      tabsHtml = [
        ['daily', '🐾 每日怪 & 期末6科'],
        ['ch1',   '👑 第一章 & 500分魔王'],
        ['ch2',   '🌟 技能树 & 第二章迷雾']
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');

      if (st === 'daily') {
        const tk = todayKey(), sat = isSaturday();
        let dmHtml = '';
        if (sat) {
          dmHtml = `<div class="rpg-card" style="background:var(--rpg-emerald-wash);border-color:var(--rpg-emerald)"><b>🌿 周六休整结界 · 安心放空</b><div class="small mt-4">法定全休日绝不刷新日常英语怪，放心去晒太阳或陪伴哈基米吧！</div></div>`;
        } else {
          const dm = state.dailyMonsters[tk];
          const preset = DATA.DAILY_ENGLISH_MONSTERS.find(x => x.id === dm?.presetId) || DATA.DAILY_ENGLISH_MONSTERS[0];
          const slainTx = state.txLedger[`daily:slay:${tk}`];
          const isSlain = !!(slainTx && !slainTx.revoked) || (derived.damageMap[dm?.id] || 0) >= (dm?.maxHp || 60);
          const remHp = isSlain ? 0 : Math.max(0, (dm?.maxHp || 60) - (derived.damageMap[dm?.id] || 0));
          dmHtml = `<div class="rpg-card"><div class="row-spread" style="flex-wrap:wrap;gap:8px"><div><b>今日英语小怪 · ${esc(dm?.name || preset.name)}</b><div class="rpg-sub">${esc(preset.hint)}</div></div><div class="flex-gap-sm"><button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${esc(dm?.id || '')}">🎯 设为舞台目标</button>${isSlain ? `<button class="btn sm soft" type="button" data-rpg-act="undo-tx" data-tx-id="daily:slay:${tk}">撤销</button>` : `<button class="btn sm primary" type="button" data-rpg-act="slay-daily">⚔️ 斩杀领奖</button>`}</div></div><div class="rpg-bar coral mt-8"><i style="width:${Math.round(remHp / (dm?.maxHp || 60) * 100)}%"></i></div></div>`;
        }
        bodyHtml = `${dmHtml}<div class="rpg-sec-head mt-12"><h4>📘 本学期期末 6 科怪</h4><span class="rpg-sub">点击「锁定」即刻切换至原野舞台右侧</span></div><div class="rpg-boss-grid">${DATA.TERM_MONSTERS_PRESETS.map(tm => {
          const slainTx = state.txLedger[`term:slay:${tm.id}`];
          const cleared = !!(slainTx && !slainTx.revoked) || (derived.damageMap[tm.id] || 0) >= tm.maxHp;
          const remHp = cleared ? 0 : Math.max(0, tm.maxHp - (derived.damageMap[tm.id] || 0));
          return `<div class="rpg-boss-item ${state.lockedTargetId === tm.id ? 'is-locked-target' : ''} ${cleared ? 'is-cleared' : ''}"><div class="row-spread"><b>${esc(tm.name)}</b><span class="rpg-chip ${cleared ? 'emerald' : ''}">${cleared ? '已通关 ✓' : `HP ${remHp}/${tm.maxHp}`}</span></div><div class="rpg-sub mt-4">${esc(tm.note)}</div><div class="rpg-bar mt-6"><i style="width:${Math.round(remHp / tm.maxHp * 100)}%"></i></div><div class="row-spread mt-8"><button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${tm.id}">🎯 锁定出战</button>${slainTx && !slainTx.revoked ? `<button class="btn sm soft" type="button" data-rpg-act="undo-tx" data-tx-id="term:slay:${tm.id}">撤销</button>` : (!cleared ? `<button class="btn sm primary" type="button" data-rpg-act="slay-term" data-term-id="${tm.id}">⚔️ 斩杀</button>` : '')}</div></div>`;
        }).join('')}</div>`;
      } else if (st === 'ch1') {
        const tri = getTransferScores(derived);
        const ch01 = [...DATA.BOSS_PRESETS.filter(b => (b.chapter === 0 || b.chapter === 1) && b.mechanic !== 'transfer_trinity'), ...state.customBosses.filter(b => b.chapter !== 2)];
        bodyHtml = `
          <div class="rpg-card" style="border-color:var(--rpg-emerald)">
            <div class="row-spread" style="flex-wrap:wrap;gap:6px">
              <div><b>👑 江苏专转本考试（2029.03/04）</b><div class="rpg-sub">当前估算 <b>${tri.totalCurrent}</b> / 500 · 目标总分 <b>${tri.totalTarget}</b></div></div>
              <button class="btn sm ${state.lockedTargetId === 'boss-transfer-2029' ? 'primary' : 'soft'}" type="button" data-rpg-act="lock-target" data-target-id="boss-transfer-2029">🎯 锁定大魔王</button>
            </div>
            <div class="rpg-trinity-track-wrap">
              <div class="rpg-gold-line"><span class="rpg-gold-line-tag">✨ 450 南审录取金线</span></div>
              <div class="rpg-trinity-track">
                <div class="rpg-seg-math" style="width:${(tri.curMath / 500 * 100).toFixed(2)}%"></div>
                <div class="rpg-seg-fin" style="width:${(tri.curFin / 500 * 100).toFixed(2)}%"></div>
                <div class="rpg-seg-en" style="width:${(tri.curEn / 500 * 100).toFixed(2)}%"></div>
              </div>
            </div>
            <div class="rpg-cores-grid">
              <div class="rpg-core-box"><b>📐 高数 (150)</b><div class="rpg-core-inputs"><div><label>目标</label><input type="number" min="0" max="150" value="${tri.tMath}" data-rpg-target-core="math"></div><div><label>模考校准</label><input type="number" min="0" max="150" placeholder="${tri.curMath}" value="${esc(state.transferMockOverrides.math)}" data-rpg-mock-core="math"></div></div></div>
              <div class="rpg-core-box"><b>📜 财经 (230)</b><div class="rpg-core-inputs"><div><label>目标</label><input type="number" min="0" max="230" value="${tri.tFin}" data-rpg-target-core="finance"></div><div><label>模考校准</label><input type="number" min="0" max="230" placeholder="${tri.curFin}" value="${esc(state.transferMockOverrides.finance)}" data-rpg-mock-core="finance"></div></div></div>
              <div class="rpg-core-box"><b>🪶 英语 (120·×17%)</b><div class="rpg-en-dual-pills"><span class="rpg-chip">原始 ${derived.bestCet4Raw || '待刷'}</span><span class="rpg-chip emerald">折算 ${derived.bestCet4Converted || tri.curEn}</span></div><div class="rpg-core-inputs"><div><label>目标四级分</label><input type="number" min="0" max="710" value="${tri.tEnRaw}" data-rpg-target-core="englishRaw"></div><div><label>目标折算</label><input type="number" min="0" max="120" step="0.5" value="${tri.tEn}" data-rpg-target-core="english"></div></div></div>
            </div>
          </div>
          <div class="rpg-sec-head mt-12"><h4>⚔️ 第一章考证 & 刷分塔</h4><button class="btn sm soft" type="button" data-rpg-act="toggle-boss-form">+ 自定义 Boss</button></div>
          ${ui.customBossFormOpen ? `<div class="rpg-card mb-10"><div class="timer-grid"><input id="rpgNewBossName" type="text" placeholder="Boss 名称"><input id="rpgNewBossDate" type="text" placeholder="节点如 2027.11"><select id="rpgNewBossChap"><option value="1">第一章</option><option value="2">第二章</option></select><button class="btn sm primary" type="button" data-rpg-act="create-custom-boss">添加</button></div></div>` : ''}
          <div class="rpg-boss-grid">${ch01.map(b => renderBossCard(b, derived)).join('')}</div>`;
      } else {
        const ch2 = [...DATA.BOSS_PRESETS.filter(b => b.chapter === 2), ...state.customBosses.filter(b => b.chapter === 2)];
        bodyHtml = `
          <div class="rpg-card">
            <div class="rpg-sec-head"><h4>🌟 发光技能进阶树</h4></div>
            <div class="rpg-skill-tree">${DATA.SKILL_TREE_LINES.map(line => `<div class="rpg-tree-row"><span class="rpg-tree-title" style="color:${line.color}">${esc(line.title)}</span>${line.nodes.map((n, idx) => {
              const pb = DATA.BOSS_PRESETS.find(x => x.id === n.id), pt = DATA.TERM_MONSTERS_PRESETS.find(x => x.id === n.id);
              const lit = pb ? isBossCleared(pb, derived) : (pt ? (!!(state.txLedger[`term:slay:${pt.id}`] && !state.txLedger[`term:slay:${pt.id}`].revoked) || (derived.damageMap[pt.id] || 0) >= pt.maxHp) : false);
              return `${idx > 0 ? '<span class="rpg-sub">→</span>' : ''}<span class="rpg-tree-node ${lit ? 'lit' : ''}"><b>${lit ? '✨ ' : ''}${esc(n.label)}</b><small class="rpg-sub">${esc(n.sub)}</small></span>`;
            }).join('')}</div>`).join('')}</div>
            <div class="rpg-stele-box" data-rpg-act="touch-stele">🪨 <b>${esc(DATA.FOCUS_STELE_TEXT)}</b> <span class="rpg-sub">（点击读铭文）</span></div>
          </div>
          <div class="rpg-card rpg-mist-wrap ${state.settings.chapter2Unlocked ? '' : 'is-misty'}">
            <div class="rpg-sec-head"><h4>🌫️ 第二章（2029.09–2031.06 南审本科迷雾）</h4><button class="btn sm ghost" type="button" data-rpg-act="toggle-chap2">${state.settings.chapter2Unlocked ? '收归迷雾' : '🔓 手动预览解锁'}</button></div>
            <div class="rpg-boss-grid">${ch2.map(b => renderBossCard(b, derived)).join('')}</div>
          </div>`;
      }
    } else if (m === 'bag') {
      title = '🎒 背包法器 · 称号 / 盲盒 / 防刷流水';
      const st = ui.modalSubTab || 'artifacts';
      tabsHtml = [
        ['artifacts', '📿 法器 & 12阶称号'],
        ['blindbox',  `🎁 灵感盲盒 (${derived.availableBlindDraws})`],
        ['ledger',    '↩ 撤销与流水账本']
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');

      if (st === 'artifacts') {
        const activeArt = DATA.ARTIFACTS_DEFAULT.find(a => a.slot === state.activeArtifactSlot) || DATA.ARTIFACTS_DEFAULT[0];
        const customNm = state.artifactNames[activeArt.slot] || activeArt.defaultName;
        bodyHtml = `
          <div class="rpg-artifact-grid">
            ${DATA.ARTIFACTS_DEFAULT.map(a => `<button type="button" class="rpg-artifact-slot ${state.activeArtifactSlot === a.slot ? 'active' : ''}" data-rpg-act="select-artifact" data-slot="${a.slot}"><span class="rpg-artifact-ico">${a.svg}</span><span class="rpg-artifact-info"><small>${esc(a.slotLabel)}</small><b>${esc(state.artifactNames[a.slot] || a.defaultName)}</b></span></button>`).join('')}
          </div>
          <div class="rpg-card mt-10">
            <div class="row-spread"><b>${esc(customNm)}</b><button class="btn sm ghost" type="button" data-rpg-act="rename-artifact" data-slot="${activeArt.slot}">自定义改名</button></div>
            <div class="small mt-4" style="color:var(--rpg-emerald);font-weight:600">被动：${esc(activeArt.passiveTitle)}</div>
            <div class="rpg-sub mt-4">${esc(activeArt.passiveDesc)}</div>
            ${activeArt.interactive === 'water' ? `<div class="row-spread mt-8"><span class="small">今日已饮温水：<b>${derived.waterToday}</b> 杯</span><button class="btn sm primary" type="button" data-rpg-act="drink-water">💧 喝水续蓝 +1 杯</button></div>` : ''}
          </div>
          <div class="rpg-card">
            <div class="rpg-sec-head"><h4>🏅 12 阶传奇称号图鉴（当前 Lv.${derived.lvInfo.level} · ${esc(derived.lvInfo.title)}）</h4></div>
            ${DATA.LEVEL_TITLES.map(t => `<div class="small py-4" style="opacity:${derived.lvInfo.level >= t.minLv ? '1' : '0.48'}">${derived.lvInfo.level >= t.minLv ? '✓' : '🔒'} <b>Lv.${t.minLv} ${esc(t.title)}</b> · ${esc(t.weaponName)}</div>`).join('')}
          </div>`;
      } else if (st === 'blindbox') {
        bodyHtml = `
          <div class="rpg-card">
            <div class="row-spread"><b>🎁 灵感盲盒池</b><span class="rpg-chip gold">可抽 ${derived.availableBlindDraws} 次</span></div>
            <div class="rpg-sub mt-4">每完成 1 次 45 分钟深潜专注，或连续 3 天有学习/健身记录，自动获赠 1 次抽奖！可抽星河夜、萤火虫夏夜、稀有摆件与免罪休息券。</div>
            <button class="btn sm primary mt-10" type="button" data-rpg-act="draw-blindbox">🎁 开启灵感盲盒 (-1次)</button>
          </div>
          <div class="rpg-card">
            <div class="rpg-sec-head"><h4>🎫 零消费免罪休息券（支持自定义改写文案）</h4></div>
            ${state.blindBox.restCoupons.map(cp => `<div class="rpg-tx-row"><span style="${cp.used ? 'text-decoration:line-through;opacity:0.55' : ''}">🎫 ${esc(cp.text)}</span><div class="flex-gap-sm"><button class="btn sm ghost" type="button" data-rpg-act="edit-coupon" data-cp-id="${esc(cp.id)}">改文案</button><button class="btn sm soft" type="button" data-rpg-act="toggle-coupon" data-cp-id="${esc(cp.id)}">${cp.used ? '恢复' : '使用'}</button></div></div>`).join('')}
          </div>`;
      } else {
        const recentTxs = state.txOrder.map(id => state.txLedger[id]).filter(tx => tx && !tx.revoked).slice(0, 15);
        bodyHtml = `<div class="rpg-card"><div class="rpg-sec-head"><h4>📜 最近结算流水（防重复发奖 · 精准回滚）</h4></div>${recentTxs.length ? recentTxs.map(tx => `<div class="rpg-tx-row"><div><b>${esc(tx.label)}</b><span class="rpg-sub"> · ${tx.deltas.exp ? (tx.deltas.exp > 0 ? '+' : '') + tx.deltas.exp + ' EXP ' : ''}${tx.deltas.coins ? (tx.deltas.coins > 0 ? '+' : '') + tx.deltas.coins + ' 喵币 ' : ''}${tx.deltas.fish ? (tx.deltas.fish > 0 ? '+' : '') + tx.deltas.fish + ' 鱼干' : ''}</span></div><button class="btn sm danger" type="button" data-rpg-act="undo-tx" data-tx-id="${esc(tx.txId)}">↩ 撤销</button></div>`).join('') : '<div class="rpg-sub">暂无流水记录。</div>'}</div>`;
      }
    } else if (m === 'tavern') {
      title = '🍵 课余小酒馆 · 灵感支线';
      sizeCls = 'sm';
      const allTavern = [...DATA.TAVERN_SIDE_QUESTS_DEFAULT, ...state.customSideQuests.map(q => ({ id: q.id, title: q.title, desc: '自定义灵感支线', custom: true, actions: [{ id: 'do', label: '打卡领喵币', coins: q.coins || 20, fish: q.fish || 0, grit: q.grit || 0 }] }))];
      bodyHtml = `<div class="rpg-sub mb-8">零红点、零断签惩罚；仅产出买房喵币 / 小鱼干 / 愈挫愈勇碎片，绝不计入专转本 500 分主线血条。</div>${allTavern.map(q => `<div class="rpg-card"><div class="row-spread"><b>${esc(q.title)}</b>${q.custom ? `<button class="x" type="button" data-rpg-act="del-side-quest" data-sq-id="${esc(q.id)}">×</button>` : ''}</div><div class="rpg-sub mt-4">${esc(q.desc)}</div><div class="flex-gap-sm mt-8" style="flex-wrap:wrap">${q.actions.map(act => `<button class="btn sm soft" type="button" data-rpg-act="do-side-quest" data-sq-title="${esc(q.title + ' · ' + act.label)}" data-coins="${act.coins}" data-fish="${act.fish}" data-grit="${act.grit}">${esc(act.label)} (${act.coins ? `+${act.coins}喵币` : ''}${act.fish ? ` +${act.fish}鱼干` : ''}${act.grit ? ' +愈挫愈勇' : ''})</button>`).join('')}</div></div>`).join('')}<div class="composer-row mt-10"><input id="rpgCustomSqTitle" type="text" placeholder="自定义新增支线…"><button class="btn sm ghost" type="button" data-rpg-act="add-side-quest">+ 新增</button></div>`;
    } else if (m === 'hajimi') {
      title = '🐱 哈基米 · 小屋陪伴 NPC';
      const st = ui.modalSubTab || 'eval';
      const hajimiMood = resolveHajimiMood();
      tabsHtml = [
        ['eval', '✨ 汇报今日所学 · 评经验'],
        ['chat', `💬 随笔聊天 (${state.hajimi.chatLogs.length})`]
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');

      const npcTop = `
        <div class="rpg-npc-hero mb-10">
          <div style="flex-shrink:0">${DATA.renderHajimiSvg(hajimiMood)}</div>
          <div style="min-width:0;flex:1">
            <div class="row-spread"><b>哈基米</b><span class="rpg-chip emerald">♥ 亲密度 ${derived.intimacy}</span></div>
            <div class="small mt-4">「${esc(state.hajimi.lastLine)}」</div>
            <div class="flex-gap-sm mt-8" style="flex-wrap:wrap">
              <button class="btn sm soft" type="button" data-rpg-act="pat-hajimi">🐾 摸摸头</button>
              <button class="btn sm primary" type="button" data-rpg-act="feed-hajimi">🐟 喂小鱼干 (-1 · 剩${derived.fish})</button>
            </div>
            <div class="rpg-mood-pills">${[['idle', '摇尾'], ['focus', '呼噜'], ['fitness', '平板'], ['victory', '绿旗'], ['saturday', '打滚']].map(([md, lb]) => `<button type="button" class="rpg-mood-btn ${hajimiMood === md ? 'active' : ''}" data-rpg-act="preview-mood" data-mood="${md}">${lb}</button>`).join('')}</div>
          </div>
        </div>`;

      if (st === 'eval') {
        bodyHtml = `${npcTop}<div class="rpg-card"><div class="row-spread mb-4"><b class="small">📝 汇报今日所学 → 请哈基米评经验</b><label class="small inline-check-label"><input type="checkbox" id="rpgLocalAiChk" ${state.settings.localAiOnly ? 'checked' : ''}> 本地省钱模式</label></div><textarea id="rpgAiReportInput" class="textarea-compact" placeholder="例如：今天啃完了高数洛必达两道例题，还背了25分钟四级词汇…"></textarea><div class="composer-row mt-6"><input id="rpgAiMinInput" type="number" min="1" max="300" placeholder="约几分钟(可选)" style="width:124px;flex:0 1 124px"><button class="btn sm primary" type="button" ${ui.aiEvalBusy ? 'disabled' : ''} data-rpg-act="run-ai-eval">${ui.aiEvalBusy ? '哈基米拨算盘中…' : '✨ 请哈基米评经验'}</button><button class="btn sm ghost" type="button" data-rpg-act="open-ai-cfg">AI设置</button></div>${ui.pendingAiEval ? `<div class="rpg-eval-confirm"><b>🐾 哈基米评估单（${ui.pendingAiEval.mode === 'api' ? 'AI省流' : '本地零耗'} · ${esc(ui.pendingAiEval.subject)}）</b><div class="small mt-4">「${esc(ui.pendingAiEval.comment)}」</div><div class="flex-gap-sm mt-6" style="flex-wrap:wrap"><span class="rpg-chip emerald">+${ui.pendingAiEval.exp} EXP</span><span class="rpg-chip gold">+${ui.pendingAiEval.coins} 喵币</span>${ui.pendingAiEval.fish ? `<span class="rpg-chip">+${ui.pendingAiEval.fish} 🐟</span>` : ''}<span class="rpg-chip">⚔️ 伤害 ${ui.pendingAiEval.damage}</span></div><div class="flex-gap-sm mt-8"><button class="btn sm primary" type="button" data-rpg-act="confirm-ai-eval">🐾 开心收下</button><button class="btn sm ghost" type="button" data-rpg-act="cancel-ai-eval">取消</button></div></div>` : ''}</div>`;
      } else {
        bodyHtml = `${npcTop}<div class="rpg-card"><div class="composer-row mb-8"><input id="rpgQuickChatInput" type="text" placeholder="跟哈基米分享此刻的小确幸或随笔…"><button class="btn sm primary" type="button" data-rpg-act="send-hajimi-chat">发送</button></div>${state.hajimi.chatLogs.length ? state.hajimi.chatLogs.map(log => `<div class="rpg-tx-row" style="flex-direction:column;align-items:flex-start"><div><b>我：</b>${esc(log.userText)}</div><div class="rpg-sub"><b>哈基米：</b>${esc(log.catReply)}</div><button class="btn sm ghost mt-4" type="button" data-rpg-act="append-reflect" data-log-id="${esc(log.id)}">${log.appendedToReflect ? '✓ 已追加到每日三问' : '📌 一键追加到今日「每日三问/随笔」'}</button></div>`).join('') : '<div class="rpg-sub">还没有聊天记录喵～</div>'}</div>`;
      }
    } else if (m === 'weather') {
      title = '🌧️ 天气切换 & 离线白噪音混音';
      sizeCls = 'sm';
      bodyHtml = `
        <div class="rpg-card">
          <div class="rpg-sec-head"><h4>🪟 窗外天气滤镜</h4></div>
          <div class="flex-gap-sm" style="flex-wrap:wrap">${DATA.WEATHER_PRESETS.map(w => {
            const unlocked = w.free || state.weather.unlocked.includes(w.id);
            return `<button class="btn sm ${state.weather.current === w.id ? 'primary' : 'ghost'}" type="button" ${unlocked ? '' : 'disabled'} data-rpg-act="set-weather" data-weather="${w.id}">${w.icon} ${esc(w.name.replace('（盲盒限定）', ''))}${unlocked ? '' : ' 🔒'}</button>`;
          }).join('')}</div>
        </div>
        <div class="rpg-card">
          <div class="rpg-sec-head">
            <h4>🎧 纯离线柔和白噪音</h4>
            <button class="btn sm ${WhiteNoise.isPlaying() ? 'primary' : 'soft'}" type="button" data-rpg-act="toggle-noise">${WhiteNoise.isPlaying() ? '🔊 平滑静音' : '🎧 开启白噪音'}</button>
          </div>
          <div class="rpg-audio-row"><span>🌧️ 江南雨声</span><input type="range" min="0" max="100" value="${state.settings.noiseVolumes.rain}" data-rpg-vol="rain"><span class="rpg-sub">${state.settings.noiseVolumes.rain}%</span></div>
          <div class="rpg-audio-row"><span>🔥 壁炉柴火</span><input type="range" min="0" max="100" value="${state.settings.noiseVolumes.fire}" data-rpg-vol="fire"><span class="rpg-sub">${state.settings.noiseVolumes.fire}%</span></div>
          <div class="rpg-audio-row"><span>🍃 林间微风</span><input type="range" min="0" max="100" value="${state.settings.noiseVolumes.wind}" data-rpg-vol="wind"><span class="rpg-sub">${state.settings.noiseVolumes.wind}%</span></div>
          <label class="small inline-check-label mt-10"><input type="checkbox" id="rpgAutoNoiseChk" ${state.settings.autoNoiseOnFocus ? 'checked' : ''}> 开始专注时自动播放白噪音</label>
        </div>`;
    } else if (m === 'keepsake') {
      title = '🛡️ 荣誉徽章墙 & 📿 手串纪念展示柜';
      const st = ui.modalSubTab || 'trophies';
      tabsHtml = [
        ['trophies', '🛡️ 荣誉战利品墙'],
        ['cabinet',  '📿 手串与纪念物存档']
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');
      if (st === 'trophies') {
        bodyHtml = `<div class="rpg-trophy-grid">${DATA.TROPHY_REGISTRY.map(tr => {
          const boss = DATA.BOSS_PRESETS.find(b => b.id === tr.bossId);
          const unlocked = tr.defaultUnlocked || (boss && isBossCleared(boss, derived));
          const extra = tr.id === 'trophy-cet4' && derived.cet4Stars > 0 ? ` (${'★'.repeat(derived.cet4Stars)})` : '';
          return `<div class="rpg-trophy-card ${unlocked ? 'unlocked' : ''}"><div style="font-size:24px">${tr.badge}</div><b>${tr.slot}号位 · ${esc(tr.title)}${extra}</b><div class="rpg-sub mt-4">${unlocked ? '已荣耀点亮 ✓' : '通关对应 Boss 解锁'}</div></div>`;
        }).join('')}</div>`;
      } else {
        bodyHtml = `${state.house.keepsakes.map(ks => `<div class="rpg-card"><div class="row-spread"><b>${esc(ks.title)}</b><div class="flex-gap-sm"><span class="rpg-sub">${esc(ks.date)}</span><button class="x" type="button" data-rpg-act="del-keepsake" data-ks-id="${esc(ks.id)}">×</button></div></div><div class="small mt-4">${esc(ks.story)}</div></div>`).join('')}<div class="rpg-card"><div class="grid-2"><input id="rpgKsTitle" type="text" placeholder="纪念物名称"><input id="rpgKsDate" type="date" value="${todayKey()}"><textarea id="rpgKsStory" class="full textarea-compact" placeholder="写下这件物品的故事存档…"></textarea></div><div class="sync-actions sync-actions-end mt-8"><button class="btn sm primary" type="button" data-rpg-act="add-keepsake">存入展示柜</button></div></div>`;
      }
    } else if (m === 'shop') {
      title = `🛒 绿老头家具小铺（🪙 ${derived.coins} 喵币 · 🐟 ${derived.fish} 鱼干）`;
      const shopGroups = DATA.SHOP_GROUPS || [{ id: 'all', label: '全部' }];
      const shopItems = DATA.SHOP_CATALOG.filter(it => !it.blindBoxOnly && (ui.selectedShopCat === 'all' || it.shopGroup === ui.selectedShopCat));
      tabsHtml = shopGroups.map(g => `<button type="button" class="btn sm ${ui.selectedShopCat === g.id ? 'primary' : 'ghost'}" data-rpg-act="shop-cat" data-cat="${g.id}">${esc(g.label)}</button>`).join('');
      bodyHtml = `<div class="rpg-shop-grid">${shopItems.map(item => {
        const isWall = item.category === 'wallpaper', isFloor = item.category === 'floor';
        const owned = isWall ? (item.starterOwned || state.house.unlockedWallpapers.includes(item.styleTargetId)) : isFloor ? (item.starterOwned || state.house.unlockedFloors.includes(item.styleTargetId)) : (state.house.ownedCounts[item.id] || 0);
        const isStyleOwned = (isWall || isFloor) && !!owned;
        const isAppliedStyle = (isWall && state.house.wallpaperId === item.styleTargetId) || (isFloor && state.house.floorId === item.styleTargetId);
        const priceTxt = [item.priceCoins ? `${item.priceCoins} 喵币` : '', item.priceFish ? `${item.priceFish} 鱼干` : ''].filter(Boolean).join(' + ') || '免费';
        return `<div class="rpg-shop-card ${isAppliedStyle ? 'active' : ''}"><div class="rpg-shop-thumb">${item.svg}</div><div><b>${esc(item.name)}</b><div class="rpg-sub">${item.category === 'furniture' ? `占地 ${item.w}×${item.h} · 拥有 ${owned}` : (isAppliedStyle ? '当前使用中 ✓' : isStyleOwned ? '已解锁硬装' : '硬装风格')}</div><div class="rpg-sub mt-4">${esc(item.desc)}</div></div>${isStyleOwned ? `<button class="btn sm ${isAppliedStyle ? 'ghost' : 'soft'}" type="button" ${isAppliedStyle ? 'disabled' : ''} data-rpg-act="apply-hard-style" data-item-id="${esc(item.id)}">${isAppliedStyle ? '✓ 使用中' : '立即换装'}</button>` : `<button class="btn sm soft" type="button" data-rpg-act="buy-shop" data-item-id="${esc(item.id)}">购置 (${priceTxt})</button>`}</div>`;
      }).join('')}</div>`;
    } else if (m === 'house') {
      title = `🏡 5 阶房产蓝图 & 买房扩建（当前 🪙 ${derived.coins} 喵币）`;
      bodyHtml = `<div class="rpg-sub mb-10">买新房 100% 保留已购与已摆放的全部家具，绝不清空心血。</div>${DATA.HOUSE_TIERS.map(ht => {
        const isCur = state.house.tier === ht.tier;
        const owned = state.house.tier >= ht.tier;
        const isNext = state.house.tier + 1 === ht.tier;
        return `<div class="rpg-card ${isCur ? 'is-cleared' : ''}" style="${isCur ? 'border-color:var(--rpg-emerald);background:var(--rpg-emerald-wash)' : ''}"><div class="row-spread" style="flex-wrap:wrap;gap:6px"><div><b>${esc(ht.name)}</b> <span class="rpg-chip">${ht.cols}×${ht.rows} 网格 · ${esc(ht.windowLabel)}</span></div>${isCur ? '<span class="rpg-chip emerald">当前居住中 ✓</span>' : owned ? '<span class="rpg-chip">已解锁</span>' : isNext ? `<button class="btn sm primary" type="button" data-rpg-act="upgrade-house">🏠 扩建 (${ht.priceCoins} 喵币)</button>` : `<span class="rpg-chip">${ht.priceCoins} 喵币（需先升级上一阶）</span>`}</div><div class="rpg-sub mt-4">${esc(ht.desc)}</div></div>`;
      }).join('')}`;
    }

    return `
      <div class="rpg-submodal-backdrop" data-rpg-backdrop="1" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="rpg-submodal-box ${sizeCls}">
          <div class="rpg-submodal-head">
            <h3>${title}</h3>
            <button type="button" class="rpg-hud-btn close-x" data-rpg-act="close-submodal" aria-label="关闭弹窗">✕</button>
          </div>
          ${tabsHtml ? `<div class="rpg-submodal-tabs">${tabsHtml}</div>` : ''}
          <div class="rpg-submodal-body">${bodyHtml}</div>
        </div>
      </div>`;
  }

  function renderBossCard(b, derived) {
    const cleared = isBossCleared(b, derived);
    const dmg = derived.damageMap[b.id] || 0;
    const remHp = cleared ? 0 : Math.max(0, b.maxHp - dmg);
    const manualTx = state.txLedger[`boss:clear:${b.id}`];

    if (b.mechanic === 'subchecks') {
      return `<div class="rpg-boss-item ${state.lockedTargetId === b.id ? 'is-locked-target' : ''} ${cleared ? 'is-cleared' : ''}"><div class="row-spread"><b>🚗 ${esc(b.name)}</b><span class="rpg-chip ${cleared ? 'emerald' : ''}">${cleared ? '已拿证 ✓' : esc(b.dateLabel)}</span></div><div class="grid-2 mt-8">${b.subItems.map(sub => `<label class="small inline-check-label"><input type="checkbox" data-rpg-driver="${sub.id}" ${state.driverSubChecks[sub.id] ? 'checked' : ''}> ${esc(sub.label)}</label>`).join('')}</div><div class="mt-8"><button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${b.id}">🎯 设为舞台目标</button></div></div>`;
    }
    if (b.mechanic === 'cet4_tower') {
      const starTxt = derived.cet4Stars > 0 ? '⭐'.repeat(derived.cet4Stars) : '待首战';
      return `<div class="rpg-boss-item ${state.lockedTargetId === b.id ? 'is-locked-target' : ''} ${cleared ? 'is-cleared' : ''}" style="grid-column:1 / -1"><div class="row-spread" style="flex-wrap:wrap;gap:6px"><div><b>🗼 ${esc(b.name)}</b> <span class="rpg-chip gold">${starTxt}</span></div><div class="flex-gap-sm"><span class="rpg-chip emerald">最高 ${derived.bestCet4Raw || '—'} → ${derived.bestCet4Converted || '—'}分</span><button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${b.id}">🎯 锁定</button></div></div><div class="rpg-cet4-grid">${b.sessions.map(s => {
        const rawVal = state.cet4Scores[s.id] ?? '';
        const conv = rawVal !== '' && Number(rawVal) > 0 ? +(Math.min(710, Number(rawVal)) * 0.17).toFixed(1) : '—';
        return `<div class="rpg-cet4-slot"><div class="small" style="font-weight:600">${esc(s.label)}</div><input type="number" class="mt-4" min="0" max="710" placeholder="原始分" value="${esc(rawVal)}" data-rpg-cet4="${s.id}"><div class="rpg-sub mt-4">×17%：<b>${conv}</b></div></div>`;
      }).join('')}</div></div>`;
    }
    return `<div class="rpg-boss-item ${state.lockedTargetId === b.id ? 'is-locked-target' : ''} ${cleared ? 'is-cleared' : ''}"><div class="row-spread"><b>${b.defaultCleared ? '🛡️ ' : ''}${esc(b.name)}</b><span class="rpg-chip ${cleared ? 'emerald' : ''}">${cleared ? '已通关 ✓' : esc(b.dateLabel)}</span></div><div class="rpg-sub mt-4">${esc(b.desc || '')}</div>${!b.defaultCleared ? `<div class="rpg-bar mt-6"><i style="width:${Math.round(remHp / Math.max(1, b.maxHp) * 100)}%"></i></div>` : ''}<div class="row-spread mt-8">${!b.defaultCleared ? `<button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${esc(b.id)}">🎯 锁定</button>` : '<span class="small">荣誉墙 1 号位常亮</span>'}<div class="flex-gap-sm">${b.custom ? `<button class="btn sm ghost" type="button" data-rpg-act="del-custom-boss" data-boss-id="${esc(b.id)}">删</button>` : ''}${!b.defaultCleared ? (manualTx && !manualTx.revoked ? `<button class="btn sm soft" type="button" data-rpg-act="undo-tx" data-tx-id="boss:clear:${esc(b.id)}">撤销</button>` : (!cleared ? `<button class="btn sm primary" type="button" data-rpg-act="clear-boss" data-boss-id="${esc(b.id)}">🏆 通关</button>` : '')) : ''}</div></div></div>`;
  }

  /* ===== 同步宿主外框：RPG 模式下全屏无头部杂讯，极简模式下恢复经典头部 ===== */
  function syncModalHeader() {
    const isRpg = state.settings.viewMode !== 'classic';
    const box = document.getElementById('learningModalBox');
    const classicHead = document.getElementById('learningClassicHead');
    const rpgRoot = document.getElementById('rpgWorldRoot');
    const classicRoot = document.getElementById('classicLearningRoot');

    if (box) box.classList.toggle('is-rpg-stage', isRpg);
    if (classicHead) classicHead.hidden = isRpg;
    if (rpgRoot) rpgRoot.hidden = !isRpg;
    if (classicRoot) classicRoot.hidden = isRpg;
  }

  function updateLiveFocusClockDom() {
    if (!host) return;
    const a = host.getLS()?.studyTimer?.active;
    if (!a) return;
    const clockEl = document.getElementById('rpgLiveClock');
    const settleBtn = document.getElementById('rpgSettleFocusBtn');
    if (!clockEl) return;

    const sec = host.activeFocusSec();
    const mode = a.rpgMode || 'icebreak';
    if (mode === 'flow') {
      clockEl.textContent = host.clockStr(sec);
      if (settleBtn) settleBtn.disabled = sec < 15 * 60;
    } else {
      const targetSec = (mode === 'deep' ? 45 : 25) * 60;
      const rem = targetSec - sec;
      clockEl.textContent = rem >= 0 ? host.clockStr(rem) : `+${host.clockStr(Math.abs(rem))}`;
      if (settleBtn) settleBtn.disabled = sec < 60;
    }
  }

  /* ===== 全局事件委托绑定 ===== */
  function bindDomEvents() {
    const modal = document.getElementById('learningModal');
    if (!modal || modal._rpgBound) return;
    modal._rpgBound = true;

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && WhiteNoise.isPlaying() && !host?.getLS()?.studyTimer?.active) WhiteNoise.stop();
      });
      // ESC 优先仅关闭内层 RPG 弹窗，保持全屏游戏舞台不退出
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && ui.activeModal && modal.classList.contains('show')) {
          e.stopImmediatePropagation();
          closeSubModal();
        }
      }, true);
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('pagehide', () => WhiteNoise.stop());
    }
    document.getElementById('closeLearning')?.addEventListener('click', () => {
      if (WhiteNoise.isPlaying() && !host?.getLS()?.studyTimer?.active) WhiteNoise.stop();
    });
    document.getElementById('rpgToggleViewModeBtn')?.addEventListener('click', () => {
      state.settings.viewMode = 'rpg';
      saveState();
      syncModalHeader();
      render();
    });

    const root = document.getElementById('rpgWorldRoot');
    if (!root) return;

    root.addEventListener('click', e => {
      // 点击遮罩空白处直接关闭居中弹窗，回到洁净游戏场景
      if (e.target.dataset && e.target.dataset.rpgBackdrop === '1') {
        closeSubModal();
        return;
      }

      // 房间网格点击（装修模式放置/移动）
      const cellEl = e.target.closest('[data-rpg-cell]');
      if (cellEl && ui.decorating) {
        const [gx, gy] = cellEl.dataset.rpgCell.split(',').map(Number);
        if (ui.movingPlacedUid) {
          const p = state.house.placed.find(x => x.uid === ui.movingPlacedUid);
          if (p && canPlaceAt(p.itemId, gx, gy, p.uid)) { p.x = gx; p.y = gy; ui.movingPlacedUid = ''; saveState(); render(); }
          else host?.toast('该位置超出房间边界或与其他家具重叠');
          return;
        }
        if (ui.placingItemId) {
          if (canPlaceAt(ui.placingItemId, gx, gy)) {
            state.house.placed.push({ uid: 'p-' + uid(), itemId: ui.placingItemId, x: gx, y: gy, flipX: false });
            if (!getUnplacedInventory().find(x => x.item.id === ui.placingItemId)) ui.placingItemId = '';
            saveState(); render();
          } else host?.toast('放不下啦：请预留足够的宽高空位');
          return;
        }
      }

      // 房间内家具点击（装修选中 / 日常直点互动）
      const placedEl = e.target.closest('[data-rpg-placed]');
      if (placedEl) {
        const pUid = placedEl.dataset.rpgPlaced;
        const p = state.house.placed.find(x => x.uid === pUid);
        if (!p) return;
        if (ui.decorating) {
          ui.selectedPlacedUid = ui.selectedPlacedUid === pUid ? '' : pUid;
          ui.placingItemId = ''; ui.movingPlacedUid = ''; render();
        } else {
          const item = DATA.SHOP_CATALOG.find(x => x.id === p.itemId);
          if (item?.interactiveType === 'keepsake') openSubModal('keepsake', 'cabinet');
          else if (item?.interactiveType === 'water') recordWaterCup();
          else if (['fireplace', 'audio', 'wind'].includes(item?.interactiveType)) openSubModal('weather');
          else if (item?.interactiveType === 'hajimi') openSubModal('hajimi', 'eval');
        }
        return;
      }

      const actEl = e.target.closest('[data-rpg-act]');
      if (!actEl) return;
      const act = actEl.dataset.rpgAct;

      switch (act) {
        case 'open-modal':
          openSubModal(actEl.dataset.modal, actEl.dataset.subtab || '');
          break;
        case 'close-submodal':
          closeSubModal();
          break;
        case 'modal-subtab':
          ui.modalSubTab = actEl.dataset.subtab || '';
          render();
          break;
        case 'go-scene':
          state.settings.activeScene = actEl.dataset.scene === 'cottage' ? 'cottage' : 'hall';
          ui.activeModal = '';
          ui.decorating = false;
          saveState();
          render();
          break;
        case 'toggle-eyecare':
          state.settings.eyeCareMode = !state.settings.eyeCareMode;
          WhiteNoise.setEyeCareMute(state.settings.eyeCareMode);
          saveState();
          render();
          host?.toast(state.settings.eyeCareMode ? '🌿 已开启护眼静音：动画关闭、白噪音静音' : '已恢复手绘微动效与柔和白噪音', true);
          break;
        case 'switch-classic':
          state.settings.viewMode = 'classic';
          ui.activeModal = '';
          if (WhiteNoise.isPlaying() && !host?.getLS()?.studyTimer?.active) WhiteNoise.stop();
          saveState();
          syncModalHeader();
          host?.refreshHostViews();
          break;
        case 'close-modal':
          ui.activeModal = '';
          if (WhiteNoise.isPlaying() && !host?.getLS()?.studyTimer?.active) WhiteNoise.stop();
          document.getElementById('learningModal')?.classList.remove('show');
          break;
        case 'orbit-artifact':
          state.activeArtifactSlot = actEl.dataset.slot;
          saveState();
          openSubModal('bag', 'artifacts');
          break;
        case 'undo-tx':
          if (revokeTx(actEl.dataset.txId)) host?.toast('↩ 已精准回滚对应的经验、货币与伤害', true);
          break;
        case 'select-artifact':
          state.activeArtifactSlot = actEl.dataset.slot;
          saveState(); render();
          break;
        case 'rename-artifact': {
          const slot = actEl.dataset.slot;
          const next = prompt('为这件随身法器自定义名称：', state.artifactNames[slot] || '');
          if (next && next.trim()) { state.artifactNames[slot] = next.trim(); saveState(); render(); }
          break;
        }
        case 'drink-water':
          recordWaterCup();
          break;
        case 'add-grit': {
          const inp = document.getElementById('rpgGritInput');
          recordGrit(inp?.value || '');
          if (inp) inp.value = '';
          break;
        }
        case 'add-wrong': {
          const subj = document.getElementById('rpgWrongSubj')?.value || '高数';
          const title = document.getElementById('rpgWrongTitle')?.value?.trim();
          if (!title) { host?.toast('请填写卡壳的错题知识点'); return; }
          state.wrongMonsters.unshift({ id: 'wrong-' + uid(), subject: subj, title, maxHp: 50, createdAt: new Date().toISOString() });
          saveState(); render();
          host?.toast('👾 已收入错题小怪笼！', true);
          break;
        }
        case 'slay-wrong': {
          const wm = state.wrongMonsters.find(x => x.id === actEl.dataset.wrongId);
          if (!wm) return;
          recordTx({ txId: `wrong:slay:${wm.id}`, type: 'wrong_monster', label: `斩杀错题小怪 · [${wm.subject}] ${wm.title}`, subject: wm.subject, deltas: { exp: 28, coins: 12, fish: 1, atk: wm.subject === '高数' ? 1 : 0, def: wm.subject === '财经' ? 1 : 0, spd: wm.subject === '英语' ? 1 : 0, skillPts: { math: wm.subject === '高数' ? 1 : 0, finance: wm.subject === '财经' ? 1 : 0, english: wm.subject === '英语' ? 1 : 0, fitness: 0 }, damages: [{ targetId: state.lockedTargetId || 'boss-transfer-2029', amount: 20 }] } });
          ui.hajimiMoodOverride = 'victory';
          state.hajimi.lastLine = pickHajimiQuote('focusEnd');
          saveState();
          host?.toast(`⚔️ 弄懂斩杀「${wm.title}」！`, true);
          render();
          break;
        }
        case 'pick-fmode':
          state.selectedFocusMode = actEl.dataset.fmode;
          saveState(); render();
          break;
        case 'start-focus': {
          const subj = document.getElementById('rpgFocusSubj')?.value || '高数';
          const targetId = document.getElementById('rpgFocusTarget')?.value || state.lockedTargetId;
          const note = document.getElementById('rpgFocusNote')?.value?.trim() || '';
          state.selectedFocusSubject = subj;
          state.lockedTargetId = targetId;
          ui.hajimiMoodOverride = '';
          ui.activeModal = ''; // 开始专注即自动收回弹窗，直奔绿老头挥笔战斗舞台！
          saveState();
          host?.startRpgFocus(subj, state.selectedFocusMode, targetId, note);
          if (state.settings.autoNoiseOnFocus && !state.settings.eyeCareMode) WhiteNoise.start(state.settings.noiseVolumes);
          render();
          break;
        }
        case 'toggle-pause-focus': {
          if (host?.togglePauseRpgFocus) {
            host.togglePauseRpgFocus();
          } else {
            const a = host?.getLS?.()?.studyTimer?.active;
            if (a) {
              const elapsed = Math.max(0, Math.floor((Date.now() - Date.parse(a.phaseStartedAt)) / 1000));
              if (a.phase === 'focus') { a.focusAccumSec = Number(a.focusAccumSec || 0) + elapsed; a.phase = 'break'; }
              else { a.breakAccumSec = Number(a.breakAccumSec || 0) + elapsed; a.phase = 'focus'; }
              a.phaseStartedAt = new Date().toISOString();
            }
          }
          const aNow = host?.getLS?.()?.studyTimer?.active;
          if (aNow) host?.toast(aNow.phase === 'focus' ? '▶ 继续挥笔专注！' : '⏸ 已暂停计时，喝口水歇会儿', true);
          render();
          break;
        }
        case 'settle-focus':
          host?.finishRpgFocus(false);
          if (WhiteNoise.isPlaying() && state.settings.autoNoiseOnFocus) WhiteNoise.stop();
          ui.activeModal = '';
          render();
          break;
        case 'cancel-focus':
          if (confirm('放弃本轮未结算计时？（零惩罚，不扣任何分数）')) {
            host?.finishRpgFocus(true);
            if (WhiteNoise.isPlaying() && state.settings.autoNoiseOnFocus) WhiteNoise.stop();
            ui.activeModal = '';
            render();
          }
          break;
        case 'quick-unit':
          host?.markUnitFromRpg(actEl.dataset.kind, actEl.dataset.id, true);
          break;
        case 'open-unit-drawer':
          ui.unitDrawer = ui.unitDrawer === actEl.dataset.kind ? '' : actEl.dataset.kind;
          render();
          break;
        case 'close-unit-drawer':
          ui.unitDrawer = '';
          render();
          break;
        case 'quick-en':
          logEnglishMinutes(Number(actEl.dataset.min) || 15, '快捷累计');
          break;
        case 'custom-en': {
          const v = prompt('输入本次英语学习时长（分钟，1-600）：', '25');
          if (!v) return;
          const n = Math.round(Number(v));
          if (!n || n <= 0 || n > 600) { host?.toast('请输入 1–600 之间的有效分钟数'); return; }
          logEnglishMinutes(n, '手动累计');
          break;
        }
        case 'fitness':
          checkInFitness(actEl.dataset.fmode);
          break;
        case 'lock-target':
          if (actEl.dataset.targetId) {
            state.lockedTargetId = actEl.dataset.targetId;
            saveState();
            ui.activeModal = ''; // 选好目标后丝滑切回舞台直面新怪物！
            render();
            host?.toast('🎯 已切换舞台锁定目标', true);
          }
          break;
        case 'slay-daily':
          slayDailyMonster();
          break;
        case 'slay-term': {
          const tm = DATA.TERM_MONSTERS_PRESETS.find(x => x.id === actEl.dataset.termId);
          if (!tm) return;
          recordTx({ txId: `term:slay:${tm.id}`, type: 'term_slay', label: `通关本学期期末怪 · ${tm.name}`, subject: tm.subject, deltas: { exp: tm.reward.exp, coins: tm.reward.coins, fish: tm.reward.fish, maxHp: tm.linkedBaduanjin ? 3 : 0, damages: [{ targetId: tm.id, amount: tm.maxHp }] } });
          ui.hajimiMoodOverride = 'victory';
          state.hajimi.lastLine = pickHajimiQuote('focusEnd');
          saveState();
          host?.toast(`🎉 恭喜斩杀期末怪「${tm.name}」！`, true);
          render();
          break;
        }
        case 'clear-boss': {
          const b = [...DATA.BOSS_PRESETS, ...state.customBosses].find(x => x.id === actEl.dataset.bossId);
          if (!b) return;
          recordTx({ txId: `boss:clear:${b.id}`, type: 'boss_clear', label: `通关里程碑 Boss · ${b.name}`, subject: b.subject || '综合', deltas: { exp: b.reward?.exp || 100, coins: b.reward?.coins || 50, fish: b.reward?.fish || 2, damages: [{ targetId: b.id, amount: b.maxHp }] } });
          ui.hajimiMoodOverride = 'victory';
          state.hajimi.lastLine = `重磅喜报！成功通关「${b.name}」，哈基米举绿旗欢呼喵🚩！`;
          saveState();
          host?.toast(`🏆 荣耀通关「${b.name}」！`, true);
          render();
          break;
        }
        case 'toggle-boss-form':
          ui.customBossFormOpen = !ui.customBossFormOpen;
          render();
          break;
        case 'create-custom-boss': {
          const name = document.getElementById('rpgNewBossName')?.value?.trim();
          const dateLabel = document.getElementById('rpgNewBossDate')?.value?.trim() || '自定义节点';
          const chap = Number(document.getElementById('rpgNewBossChap')?.value) === 2 ? 2 : 1;
          if (!name) { host?.toast('请填写 Boss 名称'); return; }
          state.customBosses.push({ id: 'cboss-' + uid(), custom: true, chapter: chap, name, dateLabel, subject: '综合', maxHp: 360, reward: { exp: 100, coins: 50, fish: 2 }, desc: '自定义进阶目标' });
          ui.customBossFormOpen = false;
          saveState(); render();
          host?.toast('已添加自定义 Boss', true);
          break;
        }
        case 'del-custom-boss':
          state.customBosses = state.customBosses.filter(x => x.id !== actEl.dataset.bossId);
          saveState(); render();
          break;
        case 'toggle-chap2':
          state.settings.chapter2Unlocked = !state.settings.chapter2Unlocked;
          saveState(); render();
          break;
        case 'touch-stele':
          host?.toast(DATA.FOCUS_STELE_NOTE, true);
          break;
        case 'do-side-quest': {
          const title = actEl.dataset.sqTitle || '课余支线';
          const coins = Number(actEl.dataset.coins) || 0, fish = Number(actEl.dataset.fish) || 0, grit = Number(actEl.dataset.grit) || 0;
          recordTx({ txId: `tavern:${uid()}`, type: 'side_quest', label: `小酒馆支线 · ${title}`, subject: '支线', deltas: { exp: 0, coins, fish, grit } });
          queueDopamineFx(`🍵 ${coins ? `+${coins} 喵币 ` : ''}${fish ? `+${fish} 🐟` : ''}`);
          host?.toast(`🍵 ${title} 打卡成功！`, true);
          render();
          break;
        }
        case 'add-side-quest': {
          const t = document.getElementById('rpgCustomSqTitle')?.value?.trim();
          if (!t) return;
          state.customSideQuests.push({ id: 'sq-' + uid(), title: t, coins: 20, fish: 1, grit: 0 });
          saveState(); render();
          break;
        }
        case 'del-side-quest':
          state.customSideQuests = state.customSideQuests.filter(x => x.id !== actEl.dataset.sqId);
          saveState(); render();
          break;
        case 'toggle-decorate':
          ui.decorating = !ui.decorating;
          ui.activeModal = '';
          ui.placingItemId = ''; ui.selectedPlacedUid = ''; ui.movingPlacedUid = '';
          render();
          break;
        case 'upgrade-house': {
          const curTier = getHouseTierObj();
          const nextT = DATA.HOUSE_TIERS.find(t => t.tier === curTier.tier + 1);
          if (!nextT) return;
          const d = getDerived();
          if (d.coins < nextT.priceCoins) { host?.toast(`喵币不足：扩建需 ${nextT.priceCoins} 喵币（当前 ${d.coins}）`); return; }
          recordTx({ txId: `house:upgrade:t${nextT.tier}:${uid()}`, type: 'house_upgrade', label: `买房扩建 · ${nextT.name}`, subject: '小屋', deltas: { coins: -nextT.priceCoins }, meta: { prevTier: curTier.tier, nextTier: nextT.tier } });
          state.house.tier = nextT.tier;
          ui.hajimiMoodOverride = 'victory';
          state.hajimi.lastLine = pickHajimiQuote('buyFurniture');
          queueDopamineFx(`🏠 乔迁之喜：${nextT.name}！`, true);
          ui.activeModal = '';
          saveState();
          host?.toast(`🏠 乔迁之喜！已扩建至「${nextT.name}」，家具 100% 保留！`, true);
          render();
          break;
        }
        case 'pick-place-item':
          ui.placingItemId = ui.placingItemId === actEl.dataset.itemId ? '' : actEl.dataset.itemId;
          ui.selectedPlacedUid = ''; ui.movingPlacedUid = '';
          render();
          break;
        case 'start-move-placed':
          ui.movingPlacedUid = ui.selectedPlacedUid;
          render();
          break;
        case 'flip-placed': {
          const p = state.house.placed.find(x => x.uid === ui.selectedPlacedUid);
          if (p) { p.flipX = !p.flipX; saveState(); render(); }
          break;
        }
        case 'store-placed':
          state.house.placed = state.house.placed.filter(x => x.uid !== ui.selectedPlacedUid);
          ui.selectedPlacedUid = ''; ui.movingPlacedUid = '';
          saveState(); render();
          break;
        case 'shop-cat':
          ui.selectedShopCat = actEl.dataset.cat;
          render();
          break;
        case 'apply-hard-style': {
          const item = DATA.SHOP_CATALOG.find(x => x.id === actEl.dataset.itemId);
          if (!item) return;
          if (item.category === 'wallpaper') state.house.wallpaperId = item.styleTargetId;
          else if (item.category === 'floor') state.house.floorId = item.styleTargetId;
          saveState(); render();
          host?.toast(`🎨 已换上「${item.name}」`, true);
          break;
        }
        case 'buy-shop': {
          const item = DATA.SHOP_CATALOG.find(x => x.id === actEl.dataset.itemId);
          if (!item) return;
          const d = getDerived();
          if (d.coins < (item.priceCoins || 0) || d.fish < (item.priceFish || 0)) { host?.toast('喵币或小鱼干不足，再去冒险赚一点吧～'); return; }
          recordTx({ txId: `shop:buy:${item.id}:${uid()}`, type: 'shop_buy', label: `小屋置办 · ${item.name}`, subject: '小屋', deltas: { coins: -(item.priceCoins || 0), fish: -(item.priceFish || 0) }, meta: { itemId: item.id } });
          if (item.category === 'wallpaper') {
            if (!state.house.unlockedWallpapers.includes(item.styleTargetId)) state.house.unlockedWallpapers.push(item.styleTargetId);
            state.house.wallpaperId = item.styleTargetId;
          } else if (item.category === 'floor') {
            if (!state.house.unlockedFloors.includes(item.styleTargetId)) state.house.unlockedFloors.push(item.styleTargetId);
            state.house.floorId = item.styleTargetId;
          } else {
            state.house.ownedCounts[item.id] = (state.house.ownedCounts[item.id] || 0) + 1;
          }
          ui.hajimiMoodOverride = 'victory';
          state.hajimi.lastLine = pickHajimiQuote('buyFurniture');
          queueDopamineFx(`🛋️ 入手：${item.name}`);
          saveState();
          host?.toast(`🛒 已购入「${item.name}」！`, true);
          render();
          break;
        }
        case 'add-keepsake': {
          const title = document.getElementById('rpgKsTitle')?.value?.trim();
          const date = document.getElementById('rpgKsDate')?.value || todayKey();
          const story = document.getElementById('rpgKsStory')?.value?.trim();
          if (!title || !story) { host?.toast('请填写纪念物名称与存档文字'); return; }
          state.house.keepsakes.unshift({ id: 'ks-' + uid(), title, date, story });
          saveState(); render();
          host?.toast('📿 已珍藏进展示柜存档簿', true);
          break;
        }
        case 'del-keepsake':
          state.house.keepsakes = state.house.keepsakes.filter(x => x.id !== actEl.dataset.ksId);
          saveState(); render();
          break;
        case 'pat-hajimi':
          state.hajimi.lastLine = pickHajimiQuote('context');
          saveState(); render();
          break;
        case 'preview-mood':
          ui.hajimiMoodOverride = actEl.dataset.mood;
          if (actEl.dataset.mood === 'saturday') state.hajimi.lastLine = pickHajimiQuote('saturday');
          else if (actEl.dataset.mood === 'fitness') state.hajimi.lastLine = pickHajimiQuote('fitness');
          else if (actEl.dataset.mood === 'victory') state.hajimi.lastLine = pickHajimiQuote('focusEnd');
          else state.hajimi.lastLine = pickHajimiQuote('context');
          saveState(); render();
          break;
        case 'feed-hajimi': {
          if (getDerived().fish < 1) { host?.toast('小鱼干吃光啦，专注或打怪即可掉落🐟'); return; }
          recordTx({ txId: `hajimi:feed:${uid()}`, type: 'feed_cat', label: '投喂哈基米小鱼干', subject: '小屋', deltas: { fish: -1, intimacy: 5 } });
          ui.hajimiMoodOverride = 'victory';
          state.hajimi.lastLine = pickHajimiQuote('feed');
          saveState(); render();
          break;
        }
        case 'send-hajimi-chat': {
          const txt = document.getElementById('rpgQuickChatInput')?.value?.trim();
          if (!txt) return;
          const reply = pickHajimiQuote('context');
          state.hajimi.lastLine = reply;
          state.hajimi.chatLogs.unshift({ id: 'chat-' + uid(), at: new Date().toISOString(), dateKey: todayKey(), userText: txt, catReply: reply, appendedToReflect: false });
          saveState(); render();
          break;
        }
        case 'append-reflect': {
          const log = state.hajimi.chatLogs.find(x => x.id === actEl.dataset.logId);
          if (!log || !host) return;
          host.appendToDailyReflection(log.userText);
          log.appendedToReflect = true;
          saveState(); render();
          host.toast('📌 已追加到今日「每日三问 · 值得记住的小事」', true);
          break;
        }
        case 'run-ai-eval':
          evaluateReportWithHajimi(document.getElementById('rpgAiReportInput')?.value || '', document.getElementById('rpgAiMinInput')?.value || '');
          break;
        case 'confirm-ai-eval':
          confirmPendingAiEval();
          break;
        case 'cancel-ai-eval':
          ui.pendingAiEval = null;
          render();
          break;
        case 'open-ai-cfg':
          host?.openAiModal();
          break;
        case 'toggle-noise':
          if (state.settings.eyeCareMode) { host?.toast('当前已开启护眼静音，请先点顶栏 🔇 关闭静音'); return; }
          WhiteNoise.toggle(state.settings.noiseVolumes);
          render();
          break;
        case 'set-weather': {
          const nextW = actEl.dataset.weather;
          state.weather.current = nextW;
          if (nextW === 'drizzle' || nextW === 'storm') state.hajimi.lastLine = pickHajimiQuote('rain');
          else if (nextW === 'snow') state.hajimi.lastLine = pickHajimiQuote('snow');
          saveState(); render();
          break;
        }
        case 'draw-blindbox':
          drawBlindBox();
          break;
        case 'edit-coupon': {
          const cp = state.blindBox.restCoupons.find(x => x.id === actEl.dataset.cpId);
          if (!cp) return;
          const nv = prompt('自定义免罪休息券文案：', cp.text);
          if (nv && nv.trim()) { cp.text = nv.trim(); saveState(); render(); }
          break;
        }
        case 'toggle-coupon': {
          const cp = state.blindBox.restCoupons.find(x => x.id === actEl.dataset.cpId);
          if (!cp) return;
          cp.used = !cp.used;
          saveState(); render();
          if (cp.used) host?.toast('🌿 已安心使用休息券，好好放松充电吧！', true);
          break;
        }
      }
    });

    root.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'rpgAutoNoiseChk') { state.settings.autoNoiseOnFocus = t.checked; saveState(); return; }
      if (t.id === 'rpgLocalAiChk') { state.settings.localAiOnly = t.checked; saveState(); return; }
      if (t.id === 'rpgWallSelect') { state.house.wallpaperId = t.value; saveState(); render(); return; }
      if (t.id === 'rpgFloorSelect') { state.house.floorId = t.value; saveState(); render(); return; }
      if (t.dataset.rpgUnit) { host?.markUnitFromRpg(t.dataset.rpgUnit, t.dataset.unitId, t.checked); return; }
      if (t.dataset.rpgDriver) {
        const subId = t.dataset.rpgDriver;
        const sub = DATA.BOSS_PRESETS.find(b => b.id === 'boss-driver-c2')?.subItems?.find(s => s.id === subId);
        state.driverSubChecks[subId] = t.checked;
        const txId = `driver:c2:${subId}`;
        if (t.checked && sub) {
          recordTx({ txId, type: 'driver_sub', label: `驾照 C2 · 通过${sub.label}`, subject: '综合', deltas: { exp: sub.exp, coins: sub.coins, fish: sub.fish, damages: [{ targetId: 'boss-driver-c2', amount: 100 }] }, meta: { subId } });
          host?.toast(`🚗 驾照${sub.label}打卡完成！`, true);
        } else revokeTx(txId, true);
        saveState(); render();
        return;
      }
      if (t.dataset.rpgCet4) {
        const slotId = t.dataset.rpgCet4, rawStr = t.value.trim(), txId = `cet4:slot:${slotId}`;
        if (!rawStr) { state.cet4Scores[slotId] = ''; revokeTx(txId, true); saveState(); host?.refreshHostViews(); render(); return; }
        const rawScore = clamp(Math.round(Number(rawStr)), 0, 710);
        state.cet4Scores[slotId] = rawScore;
        const conv = +(rawScore * 0.17).toFixed(1);
        recordTx({ txId, allowReplace: true, type: 'cet4_score', label: `CET-4 刷分录入（${slotId}）· 原始分 ${rawScore} / 折算 ${conv}`, subject: '英语', deltas: { exp: rawScore >= 425 ? 80 : 30, coins: rawScore >= 425 ? 45 : 15, fish: rawScore >= 500 ? 3 : 1, spd: rawScore >= 425 ? 3 : 1, skillPts: { english: rawScore >= 425 ? 2 : 1 }, damages: [{ targetId: 'boss-cet4-tower', amount: rawScore }] }, meta: { slotId, rawScore } });
        saveState(); host?.refreshHostViews(); host?.toast(`🏆 已记录 CET-4 ${rawScore} 分 → 折算 ${conv} 分！`, true); render();
        return;
      }
      if (t.dataset.rpgTargetCore) {
        const key = t.dataset.rpgTargetCore;
        if (key === 'math') state.transferTargets.math = clamp(t.value, 0, 150);
        else if (key === 'finance') state.transferTargets.finance = clamp(t.value, 0, 230);
        else if (key === 'englishRaw') { const raw = clamp(Math.round(t.value), 0, 710); state.transferTargets.englishRaw = raw; state.transferTargets.english = Math.min(120, +(raw * 0.17).toFixed(1)); }
        else if (key === 'english') { const conv = clamp(+Number(t.value).toFixed(1), 0, 120); state.transferTargets.english = conv; state.transferTargets.englishRaw = Math.min(710, Math.round(conv / 0.17)); }
        saveState(); render();
        return;
      }
      if (t.dataset.rpgMockCore) {
        const key = t.dataset.rpgMockCore, raw = t.value.trim();
        state.transferMockOverrides[key] = raw === '' ? '' : clamp(Math.round(Number(raw)), 0, key === 'math' ? 150 : 230);
        saveState(); render();
      }
    });

    root.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.rpgVol) {
        const ch = t.dataset.rpgVol;
        state.settings.noiseVolumes[ch] = clamp(t.value, 0, 100);
        WhiteNoise.setVolumes(state.settings.noiseVolumes);
        const label = t.nextElementSibling;
        if (label) label.textContent = `${state.settings.noiseVolumes[ch]}%`;
        saveState();
      }
    });
  }

  /* ===== 对外模块接口（100% 保持兼容） ===== */
  global.SuiwindRPG = {
    init(hostBridge, rawRpgState, LS) {
      host = hostBridge;
      state = normalizeRpgState(rawRpgState);
      WhiteNoise.setEyeCareMute(state.settings.eyeCareMode);
      WhiteNoise.setVolumes(state.settings.noiseVolumes);
      reconcileWithLegacyLS(LS);
      bindDomEvents();
      syncModalHeader();
    },
    getState: () => state,
    loadSnapshotState(rawRpgState, LS) {
      state = normalizeRpgState(rawRpgState);
      WhiteNoise.setEyeCareMute(state.settings.eyeCareMode);
      WhiteNoise.setVolumes(state.settings.noiseVolumes);
      reconcileWithLegacyLS(LS);
      syncModalHeader();
      render();
    },
    getDerived,
    getTransferScores,
    isSaturday,
    getTodayDailyMonster() {
      if (isSaturday()) return null;
      ensureTodayDailyMonster(true);
      const tk = todayKey(), dm = state.dailyMonsters[tk];
      if (!dm) return null;
      const derived = getDerived();
      const slain = !!(state.txLedger[`daily:slay:${tk}`] && !state.txLedger[`daily:slay:${tk}`].revoked) || (derived.damageMap[dm.id] || 0) >= dm.maxHp;
      return { ...dm, slain };
    },
    syncUnitCheck,
    recordFocusSessionTx(sess) {
      const min = Math.max(1, Math.round((Number(sess.focusSeconds) || 0) / 60));
      recordTx(buildFocusTxPayload(sess.id, sess.subject || '综合', min, sess.rpgMode || 'normal', sess.targetBossId || state.lockedTargetId, sess.dateKey || todayKey(), sess.note || ''));
      if (!sess.manual) { ui.hajimiMoodOverride = 'victory'; state.hajimi.lastLine = pickHajimiQuote('focusEnd'); saveState(); }
    },
    revokeFocusSessionTx(sessionId) { revokeTx(`focus:session:${sessionId}`, true); },
    logEnglishMinutes,
    slayDailyMonster,
    setCet4Score(slotId, score) {
      if (score === '' || score == null) { state.cet4Scores[slotId] = ''; revokeTx(`cet4:slot:${slotId}`, true); }
      else {
        const raw = clamp(Math.round(Number(score)), 0, 710);
        state.cet4Scores[slotId] = raw;
        recordTx({ txId: `cet4:slot:${slotId}`, allowReplace: true, type: 'cet4_score', label: `CET-4 刷分录入（${slotId}）· 原始分 ${raw}`, subject: '英语', deltas: { exp: raw >= 425 ? 80 : 30, coins: raw >= 425 ? 45 : 15, fish: raw >= 500 ? 3 : 1, spd: raw >= 425 ? 3 : 1, skillPts: { english: raw >= 425 ? 2 : 1 }, damages: [{ targetId: 'boss-cet4-tower', amount: raw }] }, meta: { slotId, rawScore: raw } });
      }
      saveState(); render();
    },
    hasStudyActivityOn(dateKey) { return Object.values(state.txLedger).some(tx => tx && !tx.revoked && tx.dateKey === dateKey && ['focus', 'daily_monster', 'wrong_monster', 'fitness', 'ai_eval', 'term_slay'].includes(tx.type)); },
    completionsSummaryOn(dateKey) { return Object.values(state.txLedger).filter(tx => tx && !tx.revoked && tx.dateKey === dateKey && ['focus', 'daily_monster', 'wrong_monster', 'fitness', 'ai_eval', 'term_slay'].includes(tx.type)).map(tx => tx.label); },
    openModal(preferTab) {
      ui.activeModal = '';
      ui.decorating = false;
      if (preferTab === 'cottage') state.settings.activeScene = 'cottage';
      else if (preferTab === 'hall' || preferTab === 'today' || preferTab === 'timer') state.settings.activeScene = 'hall';
      syncModalHeader();
      if (state.settings.viewMode !== 'classic') render();
    },
    onTick() { updateLiveFocusClockDom(); },
    render
  };
})(window);
