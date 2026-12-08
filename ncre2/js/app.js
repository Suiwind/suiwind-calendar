import { MILESTONES, REGISTRATION_WINDOW, TARGET_BREAKDOWN, PHASES, RESOURCES } from './data/roadmap.js';
import { MCQ_BANK } from './data/mcq-bank.js';
import { MS_SETS, WPS_SETS, SET_MODULES } from './data/practice-sets.js';
import { CHEATSHEETS, RUBRIC_CHECKLIST } from './data/cheatsheets.js';
import { StudyStore, getHostBridge } from './store.js';

const store = new StudyStore();

const ui = {
  tab: 'dashboard',
  onlyPendingTasks: false,
  selectedPhase: '',
  mcqMode: 'daily10',
  mcqTopic: '全部',
  mcqQueue: [],
  mcqIndex: 0,
  mcqPicked: null,
  mcqSessionCorrect: 0,
  mcqSessionAnswered: 0,
  practiceSub: 'wps',
  rubricFilter: 'word',
  refSub: 'cheats',
  cheatQuery: '',
  mistakeFilter: 'all',
  timer: {
    phases: [
      { name: '选择题', minutes: 15 },
      { name: 'WPS 演示', minutes: 20 },
      { name: 'WPS 文字', minutes: 30 },
      { name: 'WPS 表格', minutes: 45 },
      { name: '验卷保存', minutes: 10 },
    ],
    running: false,
    phaseIdx: 0,
    phaseStartMs: 0,
    elapsedBeforePauseMs: 0,
    intervalId: null,
  },
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysBetween(targetIso) {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = targetIso.split('-').map(Number);
  const targetMidnight = new Date(y, m - 1, d).getTime();
  return Math.round((targetMidnight - todayMidnight) / 86400000);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function getAllQuestions() {
  const custom = Object.entries(store.state.customMcq || {})
    .filter(([, v]) => v && !v.deleted)
    .map(([id, v]) => ({ ...v, id }));
  return [...MCQ_BANK, ...custom];
}

function getWrongQuestions() {
  const all = getAllQuestions();
  return all.filter((q) => {
    const rec = store.state.mcq[q.id];
    return rec && !rec.mastered && rec.wrongCount > 0;
  });
}

function getAllWpsSets() {
  const custom = Object.entries(store.state.customSets || {})
    .filter(([, v]) => v && !v.deleted)
    .map(([id, v]) => ({ id, title: v.title, tier: v.tier || '自定义', focus: v.focus || '自定义真题' }));
  return [...WPS_SETS, ...custom];
}

function getDueSecondPassItems() {
  const now = Date.now();
  const twoDaysMs = 48 * 3600 * 1000;
  const due = [];
  for (const s of getAllWpsSets()) {
    const rec = store.state.sets[s.id] || {};
    for (const m of SET_MODULES) {
      const mod = rec[m.key];
      if (mod && mod.pass1At && !mod.pass2Done) {
        due.push({
          setId: s.id,
          setTitle: s.title,
          modKey: m.key,
          modLabel: m.label,
          pass1At: mod.pass1At,
          ready: now - mod.pass1At >= twoDaysMs,
        });
      }
    }
  }
  return due;
}

function getEffectiveNcre() {
  const priv = getHostBridge()?.getPrivateProfile?.()?.ncre;
  return {
    milestones: Array.isArray(priv?.MILESTONES) && priv.MILESTONES.length ? priv.MILESTONES : MILESTONES,
    regWindow: priv?.REGISTRATION_WINDOW || REGISTRATION_WINDOW,
    targetBreakdown: priv?.TARGET_BREAKDOWN || TARGET_BREAKDOWN,
    phases: Array.isArray(priv?.PHASES) && priv.PHASES.length ? priv.PHASES : PHASES,
    msSets: Array.isArray(priv?.MS_SETS) ? priv.MS_SETS : MS_SETS,
  };
}

function getAllTasksFlat() {
  const { phases } = getEffectiveNcre();
  const base = phases.flatMap((p) => p.tasks.map((t) => ({ ...t, phaseId: p.id })));
  const custom = Object.entries(store.state.customTasks || {})
    .filter(([, v]) => v && !v.deleted)
    .map(([id, v]) => ({
      id,
      date: v.date || '自定义',
      title: v.title,
      note: v.note || '',
      tag: v.tag || '自定义',
      phaseId: v.phaseId || phases[0]?.id || 'phase-01',
      isCustom: true,
    }));
  return [...base, ...custom];
}

function getCurrentPhase() {
  const today = todayIso();
  const { phases } = getEffectiveNcre();
  return phases.find((p) => today >= p.startDate && today <= p.endDate) || phases[0];
}

function getPaceMode() {
  const m = store.state.meta?.paceMode;
  return m === 'easy' || m === 'sprint' ? m : 'normal';
}

function isRestedToday() {
  return store.state.meta?.restedDate === todayIso();
}

function computeMsPace() {
  const { msSets } = getEffectiveNcre();
  if (!msSets || msSets.length === 0) {
    return { total: 0, doneCount: 0, remaining: [], nextSet: null, paceText: '', active: false, msSets: [] };
  }
  const today = todayIso();
  const doneCount = msSets.filter((s) => store.state.sets[s.id]?.done).length;
  const remaining = msSets.filter((s) => !store.state.sets[s.id]?.done);
  const daysToExam1 = Math.max(1, daysBetween('2026-12-21'));
  const daysToExam2 = Math.max(1, daysBetween('2026-12-28'));
  const targetDays = today <= '2026-12-21' ? daysToExam1 : daysToExam2;
  const effectiveDays = isRestedToday() ? Math.max(1, targetDays - 1) : targetDays;
  const perSetDays = remaining.length > 0 ? Math.max(1, Math.floor(effectiveDays / remaining.length)) : 0;
  const paceText =
    remaining.length === 0
      ? '期末套题已全部完成！考前按错题本复盘即可'
      : perSetDays >= 2
      ? `剩余 ${remaining.length} 套 · 约每 ${perSetDays} 天做 1 套即可，完全不用天天做`
      : `剩余 ${remaining.length} 套 · 约 ${effectiveDays} 天内消化，做不完优先挑高频函数/透视表套`;
  return {
    total: msSets.length,
    doneCount,
    remaining,
    nextSet: remaining[0] || null,
    paceText,
    active: today <= '2026-12-28',
    msSets,
  };
}

function computeWpsPace() {
  const today = todayIso();
  const total = WPS_SETS.length;
  const pass2DoneCount = WPS_SETS.filter((s) =>
    SET_MODULES.every((m) => store.state.sets[s.id]?.[m.key]?.pass2Done)
  ).length;
  const remaining = total - pass2DoneCount;
  const startRef = today > '2027-01-02' ? today : '2027-01-02';
  const rawDays = Math.max(1, Math.round((new Date('2027-03-20T12:00:00') - new Date(`${startRef}T12:00:00`)) / 86400000));
  const cnyBuffer = today <= '2027-02-05' ? 8 : today <= '2027-02-12' ? Math.max(0, daysBetween('2027-02-13')) : 0;
  const effectiveDays = Math.max(1, rawDays - cnyBuffer - (isRestedToday() ? 1 : 0));
  const perSetDays = remaining > 0 ? (effectiveDays / remaining).toFixed(1) : '0';
  const paceText =
    remaining === 0
      ? '15 套真题二刷已全部通关！'
      : `剩余 ${remaining} 套（已扣春节 8 天缓冲）· 平均每 ${perSetDays} 天吃透 1 套就稳冲 80+`;
  return { total, pass2DoneCount, remaining, paceText };
}

function syncStyleAndThemeFromCalendar() {
  const root = document.documentElement;
  try {
    const pDoc = window.parent && window.parent !== window ? window.parent.document.documentElement : null;
    if (pDoc) {
      const pStyle = pDoc.getAttribute('data-style') || 'emerald';
      const pTheme = pDoc.getAttribute('data-theme') || 'light';
      root.setAttribute('data-style', pStyle);
      root.setAttribute('data-theme', pTheme);
      return;
    }
  } catch {
    // ignore
  }
  const savedTheme = localStorage.getItem('zx_theme') || (store.state.settings?.theme === 'dark' ? 'dark' : 'light');
  const savedStyle = localStorage.getItem('zx_style') || 'emerald';
  root.setAttribute('data-style', savedStyle);
  root.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
  const bridge = getHostBridge();
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const next = isDark ? 'light' : 'dark';
  if (bridge?.applyTheme) {
    bridge.applyTheme(next);
    syncStyleAndThemeFromCalendar();
  } else {
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('zx_theme', next); } catch {}
    store.mutate((s, now) => {
      s.settings.theme = next;
      s.settings.updatedAt = now;
    });
  }
}

function updateNavBadges() {
  const wrongCount = getWrongQuestions().length;
  const dueReady = getDueSecondPassItems().filter((x) => x.ready).length;

  const navWrong = document.getElementById('navWrongBadge');
  const mobWrong = document.getElementById('mobWrongDot');
  if (navWrong) {
    navWrong.hidden = wrongCount === 0;
    navWrong.textContent = String(wrongCount);
  }
  if (mobWrong) mobWrong.hidden = wrongCount === 0;

  const navReview = document.getElementById('navReviewBadge');
  const mobReview = document.getElementById('mobReviewDot');
  if (navReview) {
    navReview.hidden = dueReady === 0;
    navReview.textContent = String(dueReady);
  }
  if (mobReview) mobReview.hidden = dueReady === 0;

  const sideChip = document.getElementById('sideSyncChip');
  const mobChip = document.getElementById('mobileSyncChip');
  if (sideChip) {
    sideChip.className = `sync-chip ${store.syncStatus.mode}`;
    sideChip.querySelector('.sync-chip-text').textContent = store.syncStatus.message;
  }
  if (mobChip) {
    mobChip.className = `sync-chip-inline ${store.syncStatus.mode}`;
    mobChip.textContent = store.syncStatus.mode === 'connected' ? '云同步' : '仅本地';
  }
}

function setActiveTab(tab) {
  ui.tab = tab;
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ==================== TAB 1: DASHBOARD ==================== */
function renderDashboard() {
  const currentPhase = getCurrentPhase();
  if (!ui.selectedPhase) ui.selectedPhase = currentPhase.id;

  const allTasks = getAllTasksFlat();
  const doneCount = allTasks.filter((t) => store.state.tasks[t.id]?.done).length;
  const pct = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;

  const wrongList = getWrongQuestions();
  const dueList = getDueSecondPassItems();
  const dueReady = dueList.filter((d) => d.ready);
  const pendingPhaseTasks = allTasks.filter((t) => t.phaseId === currentPhase.id && !store.state.tasks[t.id]?.done);

  const paceMode = getPaceMode();
  const rested = isRestedToday();
  const msPace = computeMsPace();
  const wpsPace = computeWpsPace();

  const recommended = [];
  if (rested) {
    recommended.push({
      badge: '今日已无痛顺延',
      badgeCls: 'badge-success',
      title: '今天好好休息，剩余任务已自动平摊到后续天数',
      sub: '实在想动一下，睡前用手机看 3–5 道选择题就好，不刷也完全没关系',
      actionLabel: '看 5 题',
    });
  } else if (paceMode === 'easy') {
    recommended.push({
      badge: '轻装模式',
      badgeCls: 'badge-primary',
      title: wrongList.length > 0 ? `只清 ${Math.min(5, wrongList.length)} 道错题即可` : '手机速刷 5 道真题选择题（3 分钟）',
      sub: '忙碌日不开电脑、不做整套题，保持不断线就是胜利',
      actionLabel: '去刷 5 题',
    });
  } else {
    if (dueReady.length > 0) {
      recommended.push({
        badge: '48h二刷到期',
        badgeCls: 'badge-amber',
        title: `脱视频独立二刷：${dueReady[0].setTitle} · ${dueReady[0].modLabel}`,
        sub: '48 小时记忆临界点已到，不看视频独立做完才算真拿分',
        actionLabel: '去二刷',
      });
    }
    if (msPace.active && msPace.nextSet) {
      recommended.push({
        badge: '下一套期末题',
        badgeCls: 'badge-primary',
        title: `只需看这一套：${msPace.nextSet.title}`,
        sub: `${msPace.nextSet.focus}（做完点右侧打卡，自动算下一套）`,
        actionLabel: '打卡完成',
      });
    } else if (wrongList.length > 0) {
      recommended.push({
        badge: `待清错题 ${wrongList.length} 道`,
        badgeCls: 'badge-danger',
        title: '手机速刷选择题错题池（连对 2 次自动移出）',
        sub: '利用碎片时间把公共基础与 WPS 盲区彻底消灭',
        actionLabel: '刷错题',
      });
    } else {
      recommended.push({
        badge: '每日 5 分钟',
        badgeCls: 'badge-primary',
        title: '刷 10 道计算机二级真题选择题',
        sub: '12月先攻公共基础（二叉树/队列/数据库），1月起加 WPS 专项',
        actionLabel: '开始速刷',
      });
    }
    if (pendingPhaseTasks.length > 0 && recommended.length < 3) {
      const nextTask = pendingPhaseTasks[0];
      recommended.push({
        badge: currentPhase.code + '阶段主线',
        badgeCls: 'badge-primary',
        title: `${nextTask.date} · ${nextTask.title}`,
        sub: nextTask.note || currentPhase.strategyTip,
        actionLabel: store.state.tasks[nextTask.id]?.done ? '已完成' : '打卡完成',
      });
    }
  }

  const { milestones, regWindow, targetBreakdown, phases } = getEffectiveNcre();
  const regDone = Boolean(store.state.meta?.registered);
  const activePhase = phases.find((p) => p.id === ui.selectedPhase) || currentPhase;
  const phaseTasks = allTasks.filter((t) => t.phaseId === activePhase.id);
  const visibleTasks = ui.onlyPendingTasks
    ? phaseTasks.filter((t) => !store.state.tasks[t.id]?.done)
    : phaseTasks;
  const phaseDone = phaseTasks.filter((t) => store.state.tasks[t.id]?.done).length;

  return `
    <div class="page-head">
      <div>
        <h2>WPS 备考驾驶舱</h2>
        <p>${todayIso()} · 目标：总分 80+ 良好/优秀（保 84 冲 90）</p>
      </div>
      <div class="head-actions">
        <span class="badge badge-primary">总进度 ${doneCount}/${allTasks.length} (${pct}%)</span>
        <button class="btn btn-soft btn-sm mobile-only-inline" id="openSyncBtnInline">云同步 / 日历联动</button>
      </div>
    </div>

    <div class="grid-3">
      ${milestones.map((m) => {
        const diff = daysBetween(m.date);
        const text = diff > 0 ? `还剩 ${diff} 天` : diff === 0 ? '就是今天！' : `已过 ${Math.abs(diff)} 天`;
        return `
          <div class="stat-card">
            <div class="stat-label">${esc(m.label)}</div>
            <div class="stat-value ${m.tone === 'amber' ? 'amber' : 'primary'}">${esc(text)}</div>
            <div class="muted">${esc(m.date)}</div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="reg-banner ${regDone ? 'done' : ''}">
      <div>
        <strong>${regDone ? '已确认完成 2027 年 3 月 NCRE 网上报名' : '红牌提醒：2027年3月 NCRE 报名窗口（2026年12月下旬—2027年1月中旬）'}</strong>
        <span class="muted">各省仅开放 1–2 周！确认科目代码 67（WPS Office），切勿错过报名。</span>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <a class="btn btn-sm" href="${regWindow.url}" target="_blank" rel="noopener noreferrer">官网查通知</a>
        <button class="btn btn-sm ${regDone ? 'btn-soft' : 'btn-primary'}" id="toggleRegBtn">
          ${regDone ? '✓ 已完成报名' : '标记我已报名'}
        </button>
      </div>
    </div>

    <div class="card pace-card">
      <div class="card-head">
        <div>
          <h3 class="card-title">防焦虑 · 动态配速卡</h3>
          <span class="muted">不锁死日期、不堆积逾期，按今天真实精力动态排布</span>
        </div>
        <button class="btn btn-sm ${rested ? 'btn-primary' : 'btn-amber'}" id="toggleRestTodayBtn">
          ${rested ? '✓ 今日已顺延（点此恢复）' : '今天没空，无痛顺延'}
        </button>
      </div>

      <div class="seg-bar pace-pills">
        <button class="seg-btn ${paceMode === 'easy' ? 'active' : ''}" data-pace-mode="easy">今天很忙(轻装)</button>
        <button class="seg-btn ${paceMode === 'normal' ? 'active' : ''}" data-pace-mode="normal">正常节奏</button>
        <button class="seg-btn ${paceMode === 'sprint' ? 'active' : ''}" data-pace-mode="sprint">有空冲刺</button>
      </div>

      <div class="pace-summary-grid" style="${msPace.total === 0 ? 'grid-template-columns:1fr;' : ''}">
        ${
          msPace.total > 0
            ? `<div class="pace-box">
                <div class="pace-box-head">
                  <strong>期末 MS Excel 专项套题</strong>
                  <span class="badge badge-primary">${msPace.doneCount} / ${msPace.total}</span>
                </div>
                <div class="muted" style="margin:4px 0 8px;">${esc(msPace.paceText)}</div>
                <div class="ms-pill-grid">
                  ${msPace.msSets
                    .map((s) => {
                      const done = Boolean(store.state.sets[s.id]?.done);
                      const isNext = !done && msPace.nextSet?.id === s.id;
                      const num = s.id.replace('ms', '');
                      return `<button type="button" class="ms-pill ${done ? 'done' : isNext ? 'next' : ''}" data-ms-pill="${esc(s.id)}" title="${esc(s.title)}：${esc(s.focus)}">${done ? '✓' : ''}${esc(num)}</button>`;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <div class="pace-box">
          <div class="pace-box-head">
            <strong>二级 WPS 真题 1–15 套</strong>
            <span class="badge badge-primary">${wpsPace.pass2DoneCount} / ${wpsPace.total}</span>
          </div>
          <div class="muted" style="margin:4px 0 6px;">${esc(wpsPace.paceText)}</div>
          <div class="progress-track" style="margin-bottom:8px;"><div class="progress-fill" style="width:${Math.round((wpsPace.pass2DoneCount / wpsPace.total) * 100)}%"></div></div>
          <div class="ms-pill-grid">
            ${WPS_SETS.map((s, idx) => {
              const rec = store.state.sets[s.id] || {};
              const p2All = SET_MODULES.every((m) => rec[m.key]?.pass2Done);
              const p1Any = SET_MODULES.some((m) => rec[m.key]?.pass1At);
              const num = String(idx + 1).padStart(2, '0');
              return `<button type="button" class="ms-pill ${p2All ? 'done' : p1Any ? 'next' : ''}" data-go-wps-set="${esc(s.id)}" title="${esc(s.title)}：${esc(s.focus)}">${p2All ? '✓' : ''}${num}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">${rested ? '今日已开启防焦虑模式' : '今日推荐'}</h3>
        <span class="badge badge-primary">${esc(currentPhase.title)}</span>
      </div>
      <div>
        ${recommended
          .map(
            (r, idx) => `
          <div class="task-row">
            <span class="badge ${r.badgeCls}">${esc(r.badge)}</span>
            <div class="task-body">
              <div class="task-title">${esc(r.title)}</div>
              <div class="task-note">${esc(r.sub)}</div>
            </div>
            <button class="btn btn-soft btn-sm" data-rec-idx="${idx}">${esc(r.actionLabel)}</button>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">80+ 拿分拆解模型</h3>
        <span class="badge badge-success">总目标 ${targetBreakdown.total} 分</span>
      </div>
      <div class="grid-4">
        ${targetBreakdown.modules
          .map(
            (m) => `
          <div style="padding:10px 12px;border-radius:12px;background:var(--bg-soft);">
            <div class="muted">${esc(m.label)}</div>
            <div style="font-size:20px;font-weight:800;margin:2px 0;">${m.target} <span class="muted">/ ${m.max}</span></div>
            <div class="muted" style="font-size:11.5px;">${esc(m.note)}</div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">五阶段备考路线图</h3>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="onlyPendingChk" ${ui.onlyPendingTasks ? 'checked' : ''} />
            仅看待办
          </label>
          <button class="btn btn-soft btn-sm" id="addCustomTaskBtn">+ 自定义任务</button>
        </div>
      </div>

      <div class="seg-bar">
        ${phases.map(
          (p) => `
          <button class="seg-btn ${p.id === activePhase.id ? 'active' : ''}" data-phase="${p.id}">
            ${esc(p.code)} · ${esc(p.dateRange.split('—')[0].trim())}
          </button>
        `
        ).join('')}
      </div>

      <div style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
          <strong>${esc(activePhase.title)}</strong>
          <span class="muted">${phaseDone}/${phaseTasks.length} 已完成</span>
        </div>
        <p class="muted" style="margin:0 0 8px;">${esc(activePhase.subtitle)}（${esc(activePhase.strategyTip)}）</p>
        <div class="progress-track"><div class="progress-fill" style="width:${phaseTasks.length ? Math.round((phaseDone / phaseTasks.length) * 100) : 0}%"></div></div>
      </div>

      <div>
        ${
          visibleTasks.length
            ? visibleTasks
                .map((t) => {
                  const done = Boolean(store.state.tasks[t.id]?.done);
                  return `
                    <div class="task-row ${done ? 'done' : ''}">
                      <input class="task-check" type="checkbox" data-task-id="${esc(t.id)}" ${done ? 'checked' : ''} />
                      <div class="task-body">
                        <div class="task-top">
                          <span class="badge">${esc(t.date)}</span>
                          <span class="badge badge-primary">${esc(t.tag)}</span>
                          <span class="task-title">${esc(t.title)}</span>
                        </div>
                        ${t.note ? `<div class="task-note">${esc(t.note)}</div>` : ''}
                      </div>
                      ${t.isCustom ? `<button class="btn btn-ghost btn-xs" data-del-task="${esc(t.id)}">删除</button>` : ''}
                    </div>
                  `;
                })
                .join('')
            : '<p class="muted">本阶段任务已全部完成！</p>'
        }
      </div>
    </div>
  `;
}

/* ==================== TAB 2: MCQ ARENA ==================== */
function buildMcqQueue() {
  const all = getAllQuestions();
  let pool = [];
  if (ui.mcqMode === 'daily10') {
    const unseen = all.filter((q) => !store.state.mcq[q.id]);
    const source = unseen.length >= 10 ? unseen : all;
    pool = [...source].sort(() => Math.random() - 0.5).slice(0, 10);
  } else if (ui.mcqMode === 'mock20') {
    const pub = all.filter((q) => q.category === 'public').sort(() => Math.random() - 0.5).slice(0, 10);
    const wps = all.filter((q) => q.category === 'wps').sort(() => Math.random() - 0.5).slice(0, 10);
    pool = [...pub, ...wps];
  } else if (ui.mcqMode === 'wrong') {
    pool = getWrongQuestions();
  } else {
    pool = ui.mcqTopic === '全部' ? [...all] : all.filter((q) => q.topic === ui.mcqTopic);
  }
  return pool.map((q) => q.id);
}

function startMcqSession() {
  ui.mcqQueue = buildMcqQueue();
  ui.mcqIndex = 0;
  ui.mcqPicked = null;
  ui.mcqSessionCorrect = 0;
  ui.mcqSessionAnswered = 0;
}

function renderMcq() {
  const all = getAllQuestions();
  if (ui.mcqQueue.length === 0 && ui.mcqMode !== 'wrong') {
    ui.mcqQueue = buildMcqQueue();
  }

  const topics = ['全部', ...new Set(all.map((q) => q.topic))];
  const answeredTotal = Object.keys(store.state.mcq).filter((id) => store.state.mcq[id]?.attempts > 0).length;
  const wrongTotal = getWrongQuestions().length;
  const masteredTotal = Object.values(store.state.mcq).filter((r) => r?.mastered).length;

  const qMap = new Map(all.map((q) => [q.id, q]));
  const currentQ = qMap.get(ui.mcqQueue[ui.mcqIndex]);
  const letters = ['A', 'B', 'C', 'D'];

  return `
    <div class="page-head">
      <div>
        <h2>选择题特训营</h2>
        <p>精选 ${all.length} 道历年真题 / 官方样题 / 考纲高频题 · 错题连对 2 次自动掌握</p>
      </div>
      <div class="head-actions">
        <button class="btn btn-soft btn-sm" id="importMcqBtn">+ 导入JSON题库</button>
        <button class="btn btn-primary btn-sm" id="restartMcqBtn">重新抽题</button>
      </div>
    </div>

    <div class="grid-3">
      <div class="stat-card">
        <div class="stat-label">累计已刷题数</div>
        <div class="stat-value primary">${answeredTotal} / ${all.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已掌握题数</div>
        <div class="stat-value">${masteredTotal}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">错题待复刷</div>
        <div class="stat-value amber">${wrongTotal}</div>
      </div>
    </div>

    <div class="card">
      <div class="seg-bar">
        <button class="seg-btn ${ui.mcqMode === 'daily10' ? 'active' : ''}" data-mcq-mode="daily10">每日速刷 10 题</button>
        <button class="seg-btn ${ui.mcqMode === 'mock20' ? 'active' : ''}" data-mcq-mode="mock20">20题全真小测 (10公基+10WPS)</button>
        <button class="seg-btn ${ui.mcqMode === 'wrong' ? 'active' : ''}" data-mcq-mode="wrong">错题复刷 (${wrongTotal})</button>
        <button class="seg-btn ${ui.mcqMode === 'topic' ? 'active' : ''}" data-mcq-mode="topic">按专题刷</button>
      </div>

      ${
        ui.mcqMode === 'topic'
          ? `<div style="margin-bottom:14px;">
              <select class="select" id="mcqTopicSelect">
                ${topics.map((t) => `<option value="${esc(t)}" ${t === ui.mcqTopic ? 'selected' : ''}>${esc(t)}</option>`).join('')}
              </select>
            </div>`
          : ''
      }

      ${
        !currentQ
          ? `<div style="text-align:center;padding:28px 12px;">
              <h3>${ui.mcqMode === 'wrong' ? '太棒啦！当前没有待复刷的错题！' : '本组题目已全部刷完！'}</h3>
              <p class="muted">本轮作答 ${ui.mcqSessionAnswered} 题，答对 ${ui.mcqSessionCorrect} 题。</p>
              <button class="btn btn-primary" id="emptyRestartBtn">再来一组</button>
            </div>`
          : `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <span class="badge badge-primary">${esc(currentQ.topic)}</span>
                <span class="badge badge-amber">${esc(currentQ.source)}</span>
              </div>
              <span class="muted">第 ${ui.mcqIndex + 1} / ${ui.mcqQueue.length} 题 · 本轮对 ${ui.mcqSessionCorrect}/${ui.mcqSessionAnswered}</span>
            </div>

            <div class="mcq-stem">${esc(currentQ.stem)}</div>

            <div class="mcq-options">
              ${currentQ.options
                .map((opt, idx) => {
                  let cls = '';
                  if (ui.mcqPicked !== null) {
                    if (idx === currentQ.answer) cls = 'correct';
                    else if (idx === ui.mcqPicked) cls = 'wrong';
                  }
                  return `
                    <button class="mcq-opt ${cls}" data-opt-idx="${idx}" ${ui.mcqPicked !== null ? 'disabled' : ''}>
                      <span class="opt-letter">${letters[idx]}</span>
                      <span>${esc(opt)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>

            ${
              ui.mcqPicked !== null
                ? `
                  <div class="mcq-explain">
                    <strong>${ui.mcqPicked === currentQ.answer ? '✓ 回答正确！' : `✕ 正确答案是 ${letters[currentQ.answer]}`}</strong>
                    <p style="margin:6px 0 0;">${esc(currentQ.explanation)}</p>
                    <div class="mcq-tip">秒杀口诀：${esc(currentQ.tip)}</div>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;gap:10px;flex-wrap:wrap;">
                    <button class="btn btn-soft btn-sm" id="addMcqMistakeBtn">记入错题复盘本</button>
                    <button class="btn btn-primary" id="nextMcqBtn">
                      ${ui.mcqIndex + 1 < ui.mcqQueue.length ? '下一题 →' : '完成本轮 →'}
                    </button>
                  </div>
                `
                : ''
            }
          `
      }
    </div>
  `;
}

/* ==================== TAB 3: PRACTICE & RUBRIC ==================== */
function renderPractice() {
  const dueList = getDueSecondPassItems();
  const readyCount = dueList.filter((d) => d.ready).length;
  const allWpsSets = getAllWpsSets();

  const rubricAll = [...RUBRIC_CHECKLIST.word, ...RUBRIC_CHECKLIST.excel, ...RUBRIC_CHECKLIST.ppt];
  const rubricMax = rubricAll.reduce((a, b) => a + b.pts, 0);
  const rubricGot = rubricAll.reduce((a, b) => a + (store.state.rubricChecks[b.id]?.checked ? b.pts : 0), 0);

  return `
    <div class="page-head">
      <div>
        <h2>真题二刷闭环 & 80分验卷自查</h2>
        <p>每套拆成「演示 → 文字 → 表格」，跟练 1 遍后 48 小时脱视频独立二刷</p>
      </div>
      <div class="badge ${readyCount ? 'badge-amber' : 'badge-primary'}">
        待二刷 ${dueList.length} 项（已满 48h：${readyCount} 项）
      </div>
    </div>

    ${
      readyCount > 0
        ? `<div class="reg-banner">
            <div>
              <strong>有 ${readyCount} 个模块已满 48 小时，快脱视频独立重做！</strong>
              <span class="muted">${esc(dueList.filter((d) => d.ready).slice(0, 3).map((d) => `${d.setTitle}·${d.modLabel}`).join('、'))}</span>
            </div>
          </div>`
        : ''
    }

    <div class="seg-bar">
      <button class="seg-btn ${ui.practiceSub === 'wps' || (ui.practiceSub === 'ms' && !getEffectiveNcre().msSets.length) ? 'active' : ''}" data-prac-sub="wps">WPS 真题 1–15 套</button>
      ${getEffectiveNcre().msSets.length ? `<button class="seg-btn ${ui.practiceSub === 'ms' ? 'active' : ''}" data-prac-sub="ms">MS 期末 60–70 套</button>` : ''}
      <button class="seg-btn ${ui.practiceSub === 'rubric' ? 'active' : ''}" data-prac-sub="rubric">80分免费验卷自查 (${rubricGot}/${rubricMax})</button>
    </div>

    ${
      (ui.practiceSub === 'wps' || (ui.practiceSub === 'ms' && !getEffectiveNcre().msSets.length))
        ? `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:10px;flex-wrap:wrap;">
            <span class="muted">先点「跟练1遍」记录时间，满 48 小时按钮会亮黄提醒，再独立重做点「48h二刷」</span>
            <button class="btn btn-soft btn-sm" id="addCustomSetBtn">+ 新增套题</button>
          </div>
          ${allWpsSets
            .map((s) => {
              const rec = store.state.sets[s.id] || {};
              const completedMods = SET_MODULES.filter((m) => rec[m.key]?.pass2Done).length;
              return `
                <div class="set-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <div>
                      <strong>${esc(s.title)}</strong>
                      <span class="badge badge-primary" style="margin-left:6px;">${esc(s.tier)}</span>
                      <div class="muted">${esc(s.focus)}</div>
                    </div>
                    <div style="display:flex;gap:8px;align-items:center;">
                      <span class="badge ${completedMods === 3 ? 'badge-success' : ''}">二刷完成 ${completedMods}/3</span>
                      <button class="btn btn-ghost btn-xs" data-note-set="${esc(s.id)}">记耗时/卡点</button>
                    </div>
                  </div>
                  ${rec.note ? `<div class="task-note" style="margin-top:6px;">备注：${esc(rec.note)}</div>` : ''}
                  <div class="set-modules">
                    ${SET_MODULES.map((m) => {
                      const mod = rec[m.key] || {};
                      const p1 = Boolean(mod.pass1At);
                      const p2 = Boolean(mod.pass2Done);
                      const isDue = p1 && !p2 && Date.now() - mod.pass1At >= 48 * 3600 * 1000;
                      return `
                        <div class="mod-box">
                          <div class="mod-box-title">${esc(m.label)}</div>
                          <div class="pass-pills">
                            <button class="pass-btn ${p1 ? 'done' : ''}" data-pass="1" data-set="${esc(s.id)}" data-mod="${m.key}">
                              ${p1 ? '✓ 跟练' : '跟练1遍'}
                            </button>
                            <button class="pass-btn ${p2 ? 'done' : isDue ? 'due' : ''}" data-pass="2" data-set="${esc(s.id)}" data-mod="${m.key}">
                              ${p2 ? '✓ 二刷' : isDue ? '到期二刷!' : '48h二刷'}
                            </button>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            })
            .join('')}
        `
        : ui.practiceSub === 'ms'
        ? `
          <div class="card">
            <div class="card-head">
              <h3 class="card-title">MS Excel 专项巩固（直迁二级表格打底）</h3>
            </div>
            ${getEffectiveNcre().msSets.map((s) => {
              const rec = store.state.sets[s.id] || {};
              const done = Boolean(rec.done);
              const redo = Boolean(rec.redo);
              return `
                <div class="task-row ${done ? 'done' : ''}">
                  <input class="task-check" type="checkbox" data-ms-done="${esc(s.id)}" ${done ? 'checked' : ''} />
                  <div class="task-body">
                    <div class="task-top">
                      <span class="task-title">${esc(s.title)}</span>
                      <span class="badge badge-primary">${esc(s.transfer)}</span>
                    </div>
                    <div class="task-note">${esc(s.focus)}</div>
                  </div>
                  <button class="btn btn-xs ${redo ? 'btn-primary' : 'btn-soft'}" data-ms-redo="${esc(s.id)}">
                    ${redo ? '✓ 已脱提示重做' : '标记重做'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `
        : `
          <div class="card">
            <div class="card-head">
              <h3 class="card-title">免费替代自动评分：三大模块 80 分验卷自查清单</h3>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-soft btn-xs" id="exportUncheckedMistakesBtn">把未勾项记入错题本</button>
                <button class="btn btn-ghost btn-xs" id="resetRubricBtn">清空本次勾选</button>
              </div>
            </div>
            <div class="seg-bar">
              <button class="seg-btn ${ui.rubricFilter === 'word' ? 'active' : ''}" data-rubric-mod="word">WPS 文字 (30分)</button>
              <button class="seg-btn ${ui.rubricFilter === 'excel' ? 'active' : ''}" data-rubric-mod="excel">WPS 表格 (30分)</button>
              <button class="seg-btn ${ui.rubricFilter === 'ppt' ? 'active' : ''}" data-rubric-mod="ppt">WPS 演示 (20分)</button>
            </div>
            ${RUBRIC_CHECKLIST[ui.rubricFilter]
              .map((item) => {
                const checked = Boolean(store.state.rubricChecks[item.id]?.checked);
                return `
                  <div class="task-row ${checked ? 'done' : ''}">
                    <input class="task-check" type="checkbox" data-rubric-id="${item.id}" ${checked ? 'checked' : ''} />
                    <div class="task-body">
                      <div class="task-title">${esc(item.text)}</div>
                    </div>
                    <span class="badge badge-primary">${item.pts} 分</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
    }
  `;
}

/* ==================== TAB 4: REFERENCE & MISTAKES ==================== */
function renderReference() {
  const q = ui.cheatQuery.trim().toLowerCase();
  const mistakes = Object.entries(store.state.mistakes || {})
    .filter(([, v]) => v && !v.deleted)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const filteredMistakes =
    ui.mistakeFilter === 'all'
      ? mistakes
      : ui.mistakeFilter === 'pending'
      ? mistakes.filter((m) => !m.resolved)
      : mistakes.filter((m) => m.module === ui.mistakeFilter);

  return `
    <div class="page-head">
      <div>
        <h2>速查宝典 & 错题复盘本</h2>
        <p>公式拆解、MS→WPS 菜单差异、秒杀口诀手机随翻随查</p>
      </div>
      <button class="btn btn-primary btn-sm" id="addMistakeBtn">+ 记一条错题</button>
    </div>

    <div class="seg-bar">
      <button class="seg-btn ${ui.refSub === 'cheats' ? 'active' : ''}" data-ref-sub="cheats">4 大高频速查宝典</button>
      <button class="seg-btn ${ui.refSub === 'mistakes' ? 'active' : ''}" data-ref-sub="mistakes">我的错题复盘本 (${mistakes.length})</button>
    </div>

    ${
      ui.refSub === 'cheats'
        ? `
          <div style="margin-bottom:14px;">
            <input class="input" id="cheatSearchInput" type="search" placeholder="搜索公式、错误值或操作（如 VLOOKUP、分节符、#N/A、母版、二叉树）" value="${esc(ui.cheatQuery)}" />
          </div>
          ${CHEATSHEETS.map((deck) => {
            const matched = deck.items.filter(
              (it) =>
                !q ||
                it.name.toLowerCase().includes(q) ||
                it.summary.toLowerCase().includes(q) ||
                it.detail.toLowerCase().includes(q)
            );
            if (matched.length === 0) return '';
            return `
              <div class="card">
                <div class="card-head">
                  <h3 class="card-title">${esc(deck.title)}</h3>
                  <span class="badge badge-primary">${esc(deck.badge)}</span>
                </div>
                ${matched
                  .map(
                    (it) => `
                  <div class="task-row">
                    <div class="task-body">
                      <div class="task-title">${esc(it.name)}</div>
                      <div class="code-box" style="margin:6px 0;">${esc(it.summary)}</div>
                      <div class="task-note">${esc(it.detail)}</div>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `;
          }).join('')}
        `
        : `
          <div class="card">
            <div class="seg-bar">
              <button class="seg-btn ${ui.mistakeFilter === 'all' ? 'active' : ''}" data-m-filter="all">全部</button>
              <button class="seg-btn ${ui.mistakeFilter === 'pending' ? 'active' : ''}" data-m-filter="pending">待独立重做</button>
              <button class="seg-btn ${ui.mistakeFilter === '表格' ? 'active' : ''}" data-m-filter="表格">表格</button>
              <button class="seg-btn ${ui.mistakeFilter === '文字' ? 'active' : ''}" data-m-filter="文字">文字</button>
              <button class="seg-btn ${ui.mistakeFilter === '演示' ? 'active' : ''}" data-m-filter="演示">演示</button>
              <button class="seg-btn ${ui.mistakeFilter === '选择' ? 'active' : ''}" data-m-filter="选择">选择</button>
            </div>
            ${
              filteredMistakes.length === 0
                ? '<p class="muted">暂无符合条件的错题记录，点右上角「+ 记一条错题」或做选择题/验卷清单时一键加入。</p>'
                : filteredMistakes
                    .map(
                      (m) => `
                    <div class="task-row ${m.resolved ? 'done' : ''}">
                      <input class="task-check" type="checkbox" data-resolve-mistake="${esc(m.id)}" ${m.resolved ? 'checked' : ''} />
                      <div class="task-body">
                        <div class="task-top">
                          <span class="badge badge-primary">${esc(m.module || '综合')}</span>
                          <span class="task-title">${esc(m.title)}</span>
                        </div>
                        ${m.reason ? `<div class="task-note">错因：${esc(m.reason)}</div>` : ''}
                        ${m.fix ? `<div class="task-note" style="color:var(--primary);">正解：${esc(m.fix)}</div>` : ''}
                      </div>
                      <button class="btn btn-ghost btn-xs" data-del-mistake="${esc(m.id)}">删除</button>
                    </div>
                  `
                    )
                    .join('')
            }
          </div>
        `
    }
  `;
}

/* ==================== TAB 5: EXAM TIMER & MOCKS ==================== */
function getTimerSnapshot() {
  const t = ui.timer;
  const curPhase = t.phases[t.phaseIdx];
  const targetMs = curPhase.minutes * 60 * 1000;
  const elapsed = t.elapsedBeforePauseMs + (t.running ? Date.now() - t.phaseStartMs : 0);
  const remainMs = Math.max(0, targetMs - elapsed);
  return { curPhase, targetMs, elapsed, remainMs };
}

function formatClock(ms) {
  const sec = Math.ceil(ms / 1000);
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function playBeep() {
  if (!store.state.settings?.soundOn) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // ignore audio block
  }
}

function tickTimer() {
  if (!ui.timer.running) return;
  const snap = getTimerSnapshot();
  if (snap.remainMs <= 0) {
    playBeep();
    if (ui.timer.phaseIdx < ui.timer.phases.length - 1) {
      ui.timer.phaseIdx += 1;
      ui.timer.elapsedBeforePauseMs = 0;
      ui.timer.phaseStartMs = Date.now();
      showToast(`进入下一环节：${ui.timer.phases[ui.timer.phaseIdx].name}`);
    } else {
      ui.timer.running = false;
      clearInterval(ui.timer.intervalId);
      ui.timer.intervalId = null;
      showToast('120 分钟模考时间到，立刻保存关闭所有文件交卷！');
    }
    if (ui.tab === 'exam') render();
    return;
  }
  const clockEl = document.getElementById('timerClockText');
  const ringEl = document.getElementById('timerRingProgress');
  if (clockEl) clockEl.textContent = formatClock(snap.remainMs);
  if (ringEl) {
    const circ = 2 * Math.PI * 76;
    const ratio = snap.targetMs > 0 ? snap.remainMs / snap.targetMs : 0;
    ringEl.setAttribute('stroke-dashoffset', String(circ * (1 - ratio)));
  }
}

function renderMockSvgChart(mocks) {
  if (mocks.length === 0) {
    return '<p class="muted">录入第 1 次模考成绩后，这里会自动生成 60 分及格线与 80 分良好线趋势图。</p>';
  }
  const w = 560;
  const h = 210;
  const padL = 38;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const yOf = (score) => padT + plotH * (1 - Math.max(0, Math.min(100, score)) / 100);
  const xOf = (idx) => (mocks.length === 1 ? padL + plotW / 2 : padL + (idx * plotW) / (mocks.length - 1));
  const pts = mocks.map((m, i) => `${xOf(i).toFixed(1)},${yOf(m.total).toFixed(1)}`).join(' ');

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;height:auto;display:block;">
        <line x1="${padL}" y1="${yOf(80)}" x2="${w - padR}" y2="${yOf(80)}" stroke="var(--primary)" stroke-dasharray="4 4" stroke-width="1.5"/>
        <text x="${padL + 4}" y="${yOf(80) - 5}" fill="var(--primary)" font-size="11" font-weight="700">80分 良好冲刺线</text>

        <line x1="${padL}" y1="${yOf(60)}" x2="${w - padR}" y2="${yOf(60)}" stroke="var(--amber)" stroke-dasharray="4 4" stroke-width="1.5"/>
        <text x="${padL + 4}" y="${yOf(60) - 5}" fill="var(--amber)" font-size="11" font-weight="700">60分 合格线</text>

        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="var(--border)"/>
        <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="var(--border)"/>

        ${mocks.length > 1 ? `<polyline fill="none" stroke="var(--primary)" stroke-width="3" points="${pts}" />` : ''}

        ${mocks
          .map((m, i) => {
            const cx = xOf(i);
            const cy = yOf(m.total);
            return `
              <circle cx="${cx}" cy="${cy}" r="5.5" fill="var(--bg-elevated)" stroke="var(--primary)" stroke-width="3"/>
              <text x="${cx}" y="${cy - 10}" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">${m.total}</text>
              <text x="${cx}" y="${h - 12}" text-anchor="middle" fill="var(--text-muted)" font-size="11">${esc(m.label)}</text>
            `;
          })
          .join('')}
      </svg>
    </div>
  `;
}

function renderExam() {
  const snap = getTimerSnapshot();
  const circ = 2 * Math.PI * 76;
  const ratio = snap.targetMs > 0 ? snap.remainMs / snap.targetMs : 0;

  const mocks = Object.entries(store.state.mocks || {})
    .filter(([, v]) => v && !v.deleted)
    .map(([id, v]) => ({
      id,
      ...v,
      total: Number(v.mcq || 0) + Number(v.ppt || 0) + Number(v.word || 0) + Number(v.excel || 0),
    }))
    .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));

  return `
    <div class="page-head">
      <div>
        <h2>120 分钟考场配时计时器 & 模考曲线</h2>
        <p>电脑上做题时，把手机打开日历点进「WPS备考」当作分段秒表</p>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">考场五段式配时倒计时</h3>
        <button class="btn btn-ghost btn-xs" id="toggleSoundBtn">
          ${store.state.settings?.soundOn ? '🔔 提示音：开' : '🔕 提示音：关'}
        </button>
      </div>

      <div class="timer-wrap">
        <div class="timer-ring">
          <svg viewBox="0 0 180 180" width="180" height="180">
            <circle cx="90" cy="90" r="76" fill="none" stroke="var(--bg-soft)" stroke-width="10"/>
            <circle id="timerRingProgress" cx="90" cy="90" r="76" fill="none" stroke="var(--primary)" stroke-width="10"
              stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - ratio)}"
              transform="rotate(-90 90 90)"/>
          </svg>
          <div class="timer-center">
            <span class="badge badge-primary">${esc(snap.curPhase.name)}</span>
            <div class="timer-clock" id="timerClockText">${formatClock(snap.remainMs)}</div>
            <span class="muted">本段 ${snap.curPhase.minutes} 分钟</span>
          </div>
        </div>

        <div style="flex:1;min-width:220px;">
          <div class="seg-bar">
            ${ui.timer.phases
              .map(
                (p, idx) => `
              <button class="seg-btn ${idx === ui.timer.phaseIdx ? 'active' : ''}" data-timer-phase="${idx}">
                ${esc(p.name)} (${p.minutes}m)
              </button>
            `
              )
              .join('')}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
            <button class="btn btn-primary" id="timerStartPauseBtn">${ui.timer.running ? '暂停计时' : '开始计时'}</button>
            <button class="btn btn-soft" id="timerResetPhaseBtn">重置本段</button>
            <button class="btn btn-ghost" id="timerResetAllBtn">重置全部 120m</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">录入模考分项成绩（冲击 80+）</h3>
      </div>
      <form id="mockForm" class="form-row">
        <div>
          <label class="muted">模考名称</label>
          <input class="input" name="label" placeholder="如：3月模考1" required />
        </div>
        <div>
          <label class="muted">选择 (0–20)</label>
          <input class="input" name="mcq" type="number" min="0" max="20" step="1" required />
        </div>
        <div>
          <label class="muted">演示 (0–20)</label>
          <input class="input" name="ppt" type="number" min="0" max="20" step="1" required />
        </div>
        <div>
          <label class="muted">文字 (0–30)</label>
          <input class="input" name="word" type="number" min="0" max="30" step="1" required />
        </div>
        <div>
          <label class="muted">表格 (0–30)</label>
          <input class="input" name="excel" type="number" min="0" max="30" step="1" required />
        </div>
        <div style="display:flex;align-items:flex-end;">
          <button class="btn btn-primary" type="submit" style="width:100%;">保存成绩</button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">模考提分趋势与短板诊断</h3>
      </div>
      ${renderMockSvgChart(mocks)}
      ${
        mocks.length > 0
          ? `<div style="margin-top:14px;">
              ${mocks
                .map(
                  (m) => `
                <div class="task-row">
                  <div class="task-body">
                    <div class="task-top">
                      <strong>${esc(m.label)}</strong>
                      <span class="badge ${m.total >= 80 ? 'badge-success' : m.total >= 60 ? 'badge-primary' : 'badge-danger'}">总分 ${m.total}</span>
                    </div>
                    <div class="task-note">选择 ${m.mcq}/20 · 演示 ${m.ppt}/20 · 文字 ${m.word}/30 · 表格 ${m.excel}/30</div>
                  </div>
                  <button class="btn btn-ghost btn-xs" data-del-mock="${esc(m.id)}">删除</button>
                </div>
              `
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;
}

/* ==================== SYNC & CALENDAR SYNERGY MODAL ==================== */
function openModal(title, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalBackdrop').hidden = false;
}

function closeModal() {
  document.getElementById('modalBackdrop').hidden = true;
}

function openSyncModal() {
  store.refreshCloudStatus();
  const bridge = getHostBridge();
  const cloud = bridge?.ncreCloudStatus?.() || { loggedIn: false, email: '', status: '仅本地' };

  openModal(
    'Supabase 云同步 & 日历联动',
    `
      <div style="padding:14px;border-radius:14px;background:var(--bg-soft);margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <strong>${cloud.loggedIn ? `已连接账号：${esc(cloud.email || 'Supabase')}` : '当前未登录日历云端账号'}</strong>
          <span class="badge ${cloud.loggedIn ? 'badge-success' : 'badge-amber'}">${esc(cloud.status)}</span>
        </div>
        <p class="muted" style="margin:0 0 10px;">
          ${
            cloud.loggedIn
              ? '你在手机和电脑上的刷题、二刷、错题、模考记录都会自动在 2 秒内增量合并同步到 Supabase，互不覆盖！'
              : '只要在苏伊温德日历顶栏登录一次你的 Supabase 私人账号，手机和电脑打开日历就会自动同步 WPS 备考进度。'
          }
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${
            bridge
              ? `
                <button class="btn btn-primary btn-sm" id="modalUploadCloudBtn" ${cloud.loggedIn ? '' : 'disabled'}>立即上传合并</button>
                <button class="btn btn-soft btn-sm" id="modalDownloadCloudBtn" ${cloud.loggedIn ? '' : 'disabled'}>从云端拉取</button>
                <button class="btn btn-soft btn-sm" id="modalOpenCalCloudBtn">打开日历云登录</button>
              `
              : '<span class="muted">提示：从日历首页点击「WPS备考」打开即可启用自动云同步。</span>'
          }
        </div>
      </div>

      ${
        bridge
          ? `
            <div style="padding:14px;border-radius:14px;background:var(--bg-soft);margin-bottom:14px;">
              <strong>把考试关键节点写入日历「任务期限」</strong>
              <p class="muted" style="margin:4px 0 10px;">一键添加 12/21 MS一考、12/28 MS二考、01/05 NCRE报名提醒、03/27 二级开考到主日历视图。</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" id="syncDeadlinesAddBtn">一键写入日历期限</button>
                <button class="btn btn-ghost btn-sm" id="syncDeadlinesRmBtn">移除日历提醒</button>
              </div>
            </div>
          `
          : ''
      }

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <button class="btn btn-soft btn-sm" id="genSyncCodeBtn">生成短同步码</button>
        <button class="btn btn-soft btn-sm" id="applySyncCodeBtn">粘贴同步码合并</button>
        <button class="btn btn-soft btn-sm" id="exportJsonBtn">导出 JSON 备份</button>
        <label class="btn btn-soft btn-sm" style="margin:0;">
          导入 JSON 备份
          <input type="file" id="importJsonInput" accept=".json,application/json" hidden />
        </label>
      </div>
      <div id="syncCodeArea" hidden style="margin-bottom:12px;">
        <textarea class="textarea" id="syncCodeBox" rows="3" readonly></textarea>
      </div>

      <hr class="divider" />
      <h4 style="margin:0 0 8px;">已核验免费资源导航</h4>
      ${RESOURCES.map(
        (r) => `
        <div style="padding:8px 0;border-top:1px solid var(--border);">
          <span class="badge badge-primary">${esc(r.tag)}</span>
          <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" style="display:block;font-weight:650;margin:3px 0;">${esc(r.title)}</a>
          <div class="muted" style="font-size:12px;">${esc(r.desc)}</div>
        </div>
      `
      ).join('')}
    `
  );

  document.getElementById('modalUploadCloudBtn')?.addEventListener('click', async () => {
    await store.uploadCloudNow();
    showToast('已触发云端合并同步！');
    openSyncModal();
  });

  document.getElementById('modalDownloadCloudBtn')?.addEventListener('click', async () => {
    await store.downloadCloudNow();
    openSyncModal();
  });

  document.getElementById('modalOpenCalCloudBtn')?.addEventListener('click', () => {
    closeModal();
    bridge?.openCloudModal?.();
  });

  document.getElementById('syncDeadlinesAddBtn')?.addEventListener('click', () => {
    const added = store.syncDeadlinesToCalendar(false);
    showToast(added ? `已向日历写入 ${added} 条考试期限提醒！` : '考试节点已在日历期限中');
  });

  document.getElementById('syncDeadlinesRmBtn')?.addEventListener('click', () => {
    const removed = store.syncDeadlinesToCalendar(true);
    showToast(removed ? `已从日历移除 ${removed} 条备考提醒` : '日历中暂无备考提醒');
  });

  document.getElementById('genSyncCodeBtn')?.addEventListener('click', async () => {
    const code = store.generateSyncCode();
    const area = document.getElementById('syncCodeArea');
    const box = document.getElementById('syncCodeBox');
    area.hidden = false;
    box.value = code;
    try {
      await navigator.clipboard.writeText(code);
      showToast('短同步码已生成并复制到剪贴板！');
    } catch {
      showToast('短同步码已生成，请全选复制');
    }
  });

  document.getElementById('applySyncCodeBtn')?.addEventListener('click', () => {
    const code = window.prompt('请粘贴另一台设备生成的 NCRE2:... 短同步码：');
    if (!code) return;
    try {
      store.applySyncCode(code);
      showToast('同步码已合并！');
      openSyncModal();
    } catch (err) {
      showToast('同步码无效：' + err.message);
    }
  });

  document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
    const blob = new Blob([store.exportJsonString()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WPS备考_备份_${todayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.getElementById('importJsonInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      store.importFromObject(parsed);
      showToast('备份已合并导入！');
      openSyncModal();
    } catch (err) {
      showToast('导入失败：' + err.message);
    }
  });
}

/* ==================== RENDER & EVENT BINDING ==================== */
function render() {
  syncStyleAndThemeFromCalendar();
  updateNavBadges();
  const host = document.getElementById('appContent');
  if (!host) return;

  if (ui.tab === 'dashboard') host.innerHTML = renderDashboard();
  else if (ui.tab === 'mcq') host.innerHTML = renderMcq();
  else if (ui.tab === 'practice') host.innerHTML = renderPractice();
  else if (ui.tab === 'reference') host.innerHTML = renderReference();
  else if (ui.tab === 'exam') host.innerHTML = renderExam();

  bindViewEvents();
}

function bindViewEvents() {
  document.getElementById('openSyncBtnInline')?.addEventListener('click', openSyncModal);

  document.getElementById('toggleRestTodayBtn')?.addEventListener('click', () => {
    const today = todayIso();
    store.mutate((s, now) => {
      s.meta.restedDate = s.meta.restedDate === today ? '' : today;
      s.meta.updatedAt = now;
    });
    showToast(isRestedToday() ? '今天安心休息，剩余套题已自动重新平摊！' : '已恢复今日正常推进');
  });

  document.querySelectorAll('[data-pace-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.paceMode;
      store.mutate((s, now) => {
        s.meta.paceMode = mode;
        s.meta.updatedAt = now;
      });
    });
  });

  document.querySelectorAll('[data-ms-pill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.msPill;
      store.mutate((s, now) => {
        const prev = s.sets[id] || {};
        s.sets[id] = { ...prev, done: !prev.done, updatedAt: now };
      });
    });
  });

  document.querySelectorAll('[data-go-wps-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.practiceSub = 'wps';
      setActiveTab('practice');
    });
  });

  document.getElementById('toggleRegBtn')?.addEventListener('click', () => {
    store.mutate((s, now) => {
      s.meta.registered = !s.meta.registered;
      s.meta.updatedAt = now;
    });
  });

  document.getElementById('onlyPendingChk')?.addEventListener('change', (e) => {
    ui.onlyPendingTasks = e.target.checked;
    render();
  });

  document.querySelectorAll('[data-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.selectedPhase = btn.dataset.phase;
      render();
    });
  });

  document.querySelectorAll('[data-task-id]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.taskId;
      store.mutate((s, now) => {
        s.tasks[id] = { done: chk.checked, updatedAt: now };
      });
    });
  });

  document.querySelectorAll('[data-del-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delTask;
      store.mutate((s, now) => {
        s.customTasks[id] = { deleted: true, updatedAt: now };
      });
    });
  });

  document.querySelectorAll('[data-rec-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.recIdx);
      const rested = isRestedToday();
      const paceMode = getPaceMode();
      if (rested || paceMode === 'easy') {
        ui.mcqMode = getWrongQuestions().length > 0 ? 'wrong' : 'daily10';
        startMcqSession();
        setActiveTab('mcq');
        return;
      }

      const dueReady = getDueSecondPassItems().filter((d) => d.ready);
      const msPace = computeMsPace();
      const wrongList = getWrongQuestions();
      const currentPhase = getCurrentPhase();
      const allTasks = getAllTasksFlat();
      const pending = allTasks.filter((t) => t.phaseId === currentPhase.id && !store.state.tasks[t.id]?.done);

      const actions = [];
      if (dueReady.length > 0) actions.push(() => setActiveTab('practice'));
      if (msPace.active && msPace.nextSet) {
        actions.push(() => {
          const id = msPace.nextSet.id;
          store.mutate((s, now) => {
            s.sets[id] = { ...(s.sets[id] || {}), done: true, updatedAt: now };
          });
          showToast(`已完成 ${msPace.nextSet.title}，配速已自动重算！`);
        });
      } else if (wrongList.length > 0) {
        actions.push(() => {
          ui.mcqMode = 'wrong';
          startMcqSession();
          setActiveTab('mcq');
        });
      } else {
        actions.push(() => {
          ui.mcqMode = 'daily10';
          startMcqSession();
          setActiveTab('mcq');
        });
      }
      if (pending.length > 0 && actions.length < 3) {
        actions.push(() => {
          store.mutate((s, now) => {
            s.tasks[pending[0].id] = { done: true, updatedAt: now };
          });
          showToast('已完成今日主线打卡！');
        });
      }
      actions[idx]?.();
    });
  });

  document.getElementById('addCustomTaskBtn')?.addEventListener('click', () => {
    openModal(
      '新增自定义备考任务',
      `
        <form id="customTaskForm" style="display:flex;flex-direction:column;gap:10px;">
          <input class="input" name="title" placeholder="任务名称（如：加练邮件合并日期域格式）" required />
          <input class="input" name="date" placeholder="日期标记（如：01/18）" />
          <input class="input" name="note" placeholder="备注说明（可选）" />
          <select class="select" name="phaseId">
            ${getEffectiveNcre().phases.map((p) => `<option value="${p.id}" ${p.id === ui.selectedPhase ? 'selected' : ''}>${esc(p.code)} · ${esc(p.title)}</option>`).join('')}
          </select>
          <button class="btn btn-primary" type="submit">添加任务</button>
        </form>
      `
    );
    document.getElementById('customTaskForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const id = `ct_${Date.now()}`;
      store.mutate((s, now) => {
        s.customTasks[id] = {
          title: String(fd.get('title')).trim(),
          date: String(fd.get('date')).trim() || '自定',
          note: String(fd.get('note')).trim(),
          phaseId: String(fd.get('phaseId')),
          tag: '自定义',
          updatedAt: now,
        };
      });
      closeModal();
      showToast('已添加自定义任务');
    });
  });

  // MCQ bindings
  document.querySelectorAll('[data-mcq-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.mcqMode = btn.dataset.mcqMode;
      startMcqSession();
      render();
    });
  });

  document.getElementById('mcqTopicSelect')?.addEventListener('change', (e) => {
    ui.mcqTopic = e.target.value;
    startMcqSession();
    render();
  });

  document.getElementById('restartMcqBtn')?.addEventListener('click', () => {
    startMcqSession();
    render();
  });

  document.getElementById('emptyRestartBtn')?.addEventListener('click', () => {
    if (ui.mcqMode === 'wrong') ui.mcqMode = 'daily10';
    startMcqSession();
    render();
  });

  document.querySelectorAll('[data-opt-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (ui.mcqPicked !== null) return;
      const picked = Number(btn.dataset.optIdx);
      const q = getAllQuestions().find((item) => item.id === ui.mcqQueue[ui.mcqIndex]);
      if (!q) return;

      ui.mcqPicked = picked;
      ui.mcqSessionAnswered += 1;
      const isRight = picked === q.answer;
      if (isRight) ui.mcqSessionCorrect += 1;

      store.mutate((s, now) => {
        const prev = s.mcq[q.id] || { attempts: 0, wrongCount: 0, streak: 0, mastered: false };
        const streak = isRight ? prev.streak + 1 : 0;
        const wrongCount = isRight ? prev.wrongCount : prev.wrongCount + 1;
        const mastered = isRight && (prev.wrongCount === 0 || streak >= 2);
        s.mcq[q.id] = {
          attempts: prev.attempts + 1,
          wrongCount,
          streak,
          mastered,
          lastResult: isRight ? 'right' : 'wrong',
          updatedAt: now,
        };
      });
    });
  });

  document.getElementById('nextMcqBtn')?.addEventListener('click', () => {
    ui.mcqIndex += 1;
    ui.mcqPicked = null;
    render();
  });

  document.getElementById('addMcqMistakeBtn')?.addEventListener('click', () => {
    const q = getAllQuestions().find((item) => item.id === ui.mcqQueue[ui.mcqIndex]);
    if (!q) return;
    const mid = `mcq_${q.id}`;
    store.mutate((s, now) => {
      s.mistakes[mid] = {
        module: '选择',
        title: q.stem,
        reason: `易错点：${q.tip}`,
        fix: `${q.options[q.answer]}（${q.explanation}）`,
        resolved: false,
        updatedAt: now,
      };
    });
    showToast('已记入错题复盘本！');
  });

  document.getElementById('importMcqBtn')?.addEventListener('click', () => {
    openModal(
      '导入外部 JSON 选择题库',
      `
        <p class="muted">支持粘贴 JSON 数组，每项格式：<code>{"stem":"题干","options":["A","B","C","D"],"answer":0,"topic":"WPS文字","explanation":"解析"}</code></p>
        <textarea class="textarea" id="importMcqText" rows="6" placeholder="在此粘贴 JSON 数组..."></textarea>
        <button class="btn btn-primary" id="doImportMcqBtn" style="margin-top:10px;width:100%;">验证并导入</button>
      `
    );
    document.getElementById('doImportMcqBtn')?.addEventListener('click', () => {
      try {
        const arr = JSON.parse(document.getElementById('importMcqText').value);
        if (!Array.isArray(arr) || arr.length === 0) throw new Error('需为非空 JSON 数组');
        store.mutate((s, now) => {
          arr.forEach((item, idx) => {
            if (!item.stem || !Array.isArray(item.options) || item.options.length !== 4 || item.answer < 0 || item.answer > 3) {
              throw new Error(`第 ${idx + 1} 题格式不完整`);
            }
            const id = item.id || `cm_${now}_${idx}`;
            s.customMcq[id] = {
              category: item.category === 'public' ? 'public' : 'wps',
              topic: item.topic || '自定义导入',
              source: item.source || '自导入真题',
              stem: String(item.stem),
              options: item.options.map(String),
              answer: Number(item.answer),
              tip: item.tip || '自导入题目',
              explanation: item.explanation || '暂无解析',
              updatedAt: now,
            };
          });
        });
        closeModal();
        showToast(`成功导入 ${arr.length} 道选择题！`);
      } catch (err) {
        showToast('导入失败：' + err.message);
      }
    });
  });

  // Practice bindings
  document.querySelectorAll('[data-prac-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.practiceSub = btn.dataset.pracSub;
      render();
    });
  });

  document.querySelectorAll('[data-pass]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pass = btn.dataset.pass;
      const setId = btn.dataset.set;
      const modKey = btn.dataset.mod;
      store.mutate((s, now) => {
        const setRec = s.sets[setId] || {};
        const modRec = setRec[modKey] || {};
        if (pass === '1') {
          modRec.pass1At = modRec.pass1At ? 0 : now;
        } else {
          modRec.pass2Done = !modRec.pass2Done;
          if (modRec.pass2Done && !modRec.pass1At) modRec.pass1At = now;
        }
        setRec[modKey] = modRec;
        setRec.updatedAt = now;
        s.sets[setId] = setRec;
      });
    });
  });

  document.querySelectorAll('[data-note-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const setId = btn.dataset.noteSet;
      const curNote = store.state.sets[setId]?.note || '';
      const nextNote = window.prompt('记录这套题的耗时、估分或卡壳操作（留空则清除）：', curNote);
      if (nextNote === null) return;
      store.mutate((s, now) => {
        s.sets[setId] = { ...(s.sets[setId] || {}), note: nextNote.trim(), updatedAt: now };
      });
    });
  });

  document.getElementById('addCustomSetBtn')?.addEventListener('click', () => {
    const title = window.prompt('输入新增真题套数名称（如：第 16 套 / 2026年9月新题）：');
    if (!title || !title.trim()) return;
    const focus = window.prompt('这套题的重点考点（可选）：') || '自定义加练真题';
    store.mutate((s, now) => {
      s.customSets[`cs_${now}`] = { title: title.trim(), tier: '新增冲刺', focus: focus.trim(), updatedAt: now };
    });
  });

  document.querySelectorAll('[data-ms-done]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.msDone;
      store.mutate((s, now) => {
        s.sets[id] = { ...(s.sets[id] || {}), done: chk.checked, updatedAt: now };
      });
    });
  });

  document.querySelectorAll('[data-ms-redo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.msRedo;
      store.mutate((s, now) => {
        const prev = s.sets[id] || {};
        s.sets[id] = { ...prev, redo: !prev.redo, updatedAt: now };
      });
    });
  });

  document.querySelectorAll('[data-rubric-mod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.rubricFilter = btn.dataset.rubricMod;
      render();
    });
  });

  document.querySelectorAll('[data-rubric-id]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.rubricId;
      store.mutate((s, now) => {
        s.rubricChecks[id] = { checked: chk.checked, updatedAt: now };
      });
    });
  });

  document.getElementById('resetRubricBtn')?.addEventListener('click', () => {
    store.mutate((s, now) => {
      for (const k of Object.keys(s.rubricChecks)) {
        s.rubricChecks[k] = { checked: false, updatedAt: now };
      }
    });
  });

  document.getElementById('exportUncheckedMistakesBtn')?.addEventListener('click', () => {
    const modName = ui.rubricFilter === 'word' ? '文字' : ui.rubricFilter === 'excel' ? '表格' : '演示';
    const unchecked = RUBRIC_CHECKLIST[ui.rubricFilter].filter((it) => !store.state.rubricChecks[it.id]?.checked);
    if (unchecked.length === 0) {
      showToast('本模块检查项已全部通过，没有漏项！');
      return;
    }
    store.mutate((s, now) => {
      unchecked.forEach((it) => {
        s.mistakes[`rub_${it.id}`] = {
          module: modName,
          title: `验卷漏项（${it.pts}分）：${it.text}`,
          reason: '自查未通过',
          fix: '下次做题重点核查此采分点',
          resolved: false,
          updatedAt: now,
        };
      });
    });
    showToast(`已将 ${unchecked.length} 条漏项加入错题复盘本！`);
  });

  // Reference & Mistakes bindings
  document.querySelectorAll('[data-ref-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.refSub = btn.dataset.refSub;
      render();
    });
  });

  document.getElementById('cheatSearchInput')?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    ui.cheatQuery = e.target.value;
    render();
    const nextInp = document.getElementById('cheatSearchInput');
    if (nextInp) {
      nextInp.focus();
      nextInp.setSelectionRange(pos, pos);
    }
  });

  document.querySelectorAll('[data-m-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.mistakeFilter = btn.dataset.mFilter;
      render();
    });
  });

  document.querySelectorAll('[data-resolve-mistake]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.resolveMistake;
      store.mutate((s, now) => {
        if (s.mistakes[id]) s.mistakes[id] = { ...s.mistakes[id], resolved: chk.checked, updatedAt: now };
      });
    });
  });

  document.querySelectorAll('[data-del-mistake]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delMistake;
      store.mutate((s, now) => {
        s.mistakes[id] = { deleted: true, updatedAt: now };
      });
    });
  });

  document.getElementById('addMistakeBtn')?.addEventListener('click', () => {
    openModal(
      '记一条错题到复盘本',
      `
        <form id="mistakeForm" style="display:flex;flex-direction:column;gap:10px;">
          <select class="select" name="module">
            <option value="表格">WPS 表格</option>
            <option value="文字">WPS 文字</option>
            <option value="演示">WPS 演示</option>
            <option value="选择">选择题</option>
          </select>
          <input class="input" name="title" placeholder="错题描述（如：第4套 VLOOKUP 返回 #N/A）" required />
          <input class="input" name="reason" placeholder="卡壳/出错原因（如：区域未按 F4 绝对锁定）" />
          <input class="input" name="fix" placeholder="正确做法 / 公式（如：=VLOOKUP(A2,$E$2:$G$50,3,0)）" />
          <button class="btn btn-primary" type="submit">保存到错题本</button>
        </form>
      `
    );
    document.getElementById('mistakeForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      store.mutate((s, now) => {
        s.mistakes[`m_${now}`] = {
          module: String(fd.get('module')),
          title: String(fd.get('title')).trim(),
          reason: String(fd.get('reason')).trim(),
          fix: String(fd.get('fix')).trim(),
          resolved: false,
          updatedAt: now,
        };
      });
      closeModal();
      ui.refSub = 'mistakes';
      setActiveTab('reference');
      showToast('已记入错题复盘本');
    });
  });

  // Exam & Timer bindings
  document.getElementById('toggleSoundBtn')?.addEventListener('click', () => {
    store.mutate((s, now) => {
      s.settings.soundOn = !s.settings.soundOn;
      s.settings.updatedAt = now;
    });
  });

  document.querySelectorAll('[data-timer-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.timer.phaseIdx = Number(btn.dataset.timerPhase);
      ui.timer.elapsedBeforePauseMs = 0;
      if (ui.timer.running) ui.timer.phaseStartMs = Date.now();
      render();
    });
  });

  document.getElementById('timerStartPauseBtn')?.addEventListener('click', () => {
    if (ui.timer.running) {
      ui.timer.elapsedBeforePauseMs += Date.now() - ui.timer.phaseStartMs;
      ui.timer.running = false;
      clearInterval(ui.timer.intervalId);
      ui.timer.intervalId = null;
    } else {
      ui.timer.running = true;
      ui.timer.phaseStartMs = Date.now();
      ui.timer.intervalId = setInterval(tickTimer, 250);
    }
    render();
  });

  document.getElementById('timerResetPhaseBtn')?.addEventListener('click', () => {
    ui.timer.running = false;
    clearInterval(ui.timer.intervalId);
    ui.timer.intervalId = null;
    ui.timer.elapsedBeforePauseMs = 0;
    render();
  });

  document.getElementById('timerResetAllBtn')?.addEventListener('click', () => {
    ui.timer.running = false;
    clearInterval(ui.timer.intervalId);
    ui.timer.intervalId = null;
    ui.timer.phaseIdx = 0;
    ui.timer.elapsedBeforePauseMs = 0;
    render();
  });

  document.getElementById('mockForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const id = `mk_${Date.now()}`;
    store.mutate((s, now) => {
      s.mocks[id] = {
        label: String(fd.get('label')).trim(),
        mcq: Number(fd.get('mcq')),
        ppt: Number(fd.get('ppt')),
        word: Number(fd.get('word')),
        excel: Number(fd.get('excel')),
        updatedAt: now,
      };
    });
    showToast('已记录模考成绩！');
  });

  document.querySelectorAll('[data-del-mock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delMock;
      store.mutate((s, now) => {
        s.mocks[id] = { deleted: true, updatedAt: now };
      });
    });
  });
}

/* ==================== BOOTSTRAP ==================== */
function bootstrap() {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  document.getElementById('openSyncBtnDesktop')?.addEventListener('click', openSyncModal);
  document.getElementById('openSyncBtnMobile')?.addEventListener('click', openSyncModal);
  document.getElementById('themeToggleDesktop')?.addEventListener('click', toggleTheme);
  document.getElementById('themeToggleMobile')?.addEventListener('click', toggleTheme);
  document.getElementById('modalCloseBtn')?.addEventListener('click', closeModal);
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });

  try {
    if (window.parent && window.parent !== window) {
      const obs = new MutationObserver(() => syncStyleAndThemeFromCalendar());
      obs.observe(window.parent.document.documentElement, {
        attributes: true,
        attributeFilter: ['data-style', 'data-theme'],
      });
      window.parent.addEventListener('ncre2:cloud', () => store.reloadFromStorage());
      window.parent.addEventListener('suiwind:profile', () => { store.reloadFromStorage(); render(); });
    }
  } catch {
    // ignore
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'zx_ncre2Wps') store.reloadFromStorage();
    if (e.key === 'zx_style' || e.key === 'zx_theme') syncStyleAndThemeFromCalendar();
  });

  store.subscribe(() => render());
  startMcqSession();
  render();
}

bootstrap();
