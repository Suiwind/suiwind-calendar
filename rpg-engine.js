/* 苏伊温德日历 · 此间纪元 RPG 核心引擎 V4
 * 严格保持既有底层数据结构 (rpgState)、唯一 txId 防刷撤销流水账本 (txLedger)、
 * 课程队列/JSON导入导出/Supabase云同步、全套手绘家具、Web Audio 白噪音与 AI 评经验接口 100% 不变；
 * V4 质感升级：
 *   - 全面去土味文案净化：统一命名「此间纪元」与「小屋」
 *   - 3 槽随身法器
 *   - 12 阶高端称号 & 二次元 Q 版分层建模 + 称号图鉴实时建模预览台
 *   - 纯浏览器 Web Audio 轻柔清脆 RPG 交互音效引擎 & 直观「🔊 音效开 / 🔇 静音」开关
 *   - 精简小酒馆：6 个可改名贴图账号（防重复/可撤销）+ 秩序工坊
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
  const safePct = (val, max, minVisible = 4) => {
    const v = Number(val) || 0;
    const m = Math.max(1, Number(max) || 1);
    if (v <= 0) return 0;
    const raw = (v / m) * 100;
    return Math.min(100, Math.max(minVisible, +raw.toFixed(1)));
  };

  /* ===== 纯离线 Web Audio 多轨声学白噪音引擎（檐下青瓦滴雨 + 壁炉炭火爆裂 + 林间微风） ===== */
  const WhiteNoise = (() => {
    let ctx = null;
    let masterGain = null;
    let playing = false;
    let nodes = {};
    let rainTapBufs = [];
    let rainDropTimerA = null;
    let rainDropTimerB = null;
    let rainAudio = null;
    let fireAudio = null;
    function ensureRainAudio() {
      if (!rainAudio) {
        rainAudio = new Audio('assets/audio/rain.mp3');
        rainAudio.loop = true;
        rainAudio.preload = 'auto';
      }
      return rainAudio;
    }
    function ensureFireAudio() {
      if (!fireAudio) {
        fireAudio = new Audio('assets/audio/fire.mp3');
        fireAudio.loop = true;
        fireAudio.preload = 'auto';
      }
      return fireAudio;
    }
    let crackleTimer = null;
    let suspendTimer = null;
    let vols = { rain: 45, fire: 35, wind: 25 };
    let mutedBySetting = false;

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
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.052;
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
        last = (last + 0.022 * w) / 1.022;
        out[i] = Math.max(-1, Math.min(1, last * 2.8));
      }
      return buf;
    }

    function createRainTapBuffers(audioCtx) {
      const pool = [];
      const len = Math.max(64, Math.floor(audioCtx.sampleRate * 0.008)); // 严格 8ms 瓦片瞬态脉冲
      for (let k = 0; k < 6; k++) {
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const out = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const attack = Math.min(1, i / Math.max(4, len * 0.08));
          const decay = Math.exp(-i / (len * 0.24));
          out[i] = (Math.random() * 2 - 1) * attack * decay;
        }
        pool.push(buf);
      }
      return pool;
    }

    function createRainReverbImpulse(audioCtx) {
      const dur = 0.55;
      const len = Math.floor(audioCtx.sampleRate * dur);
      const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, 2.8) * (0.28 + 0.72 * Math.exp(-t * 5.2));
          const raw = (Math.random() * 2 - 1) * env;
          lp = lp * 0.80 + raw * 0.20; // 柔和低通尾音，去金属感与高频毛刺
          d[i] = lp * 0.55;
        }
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
      rainTapBufs = createRainTapBuffers(ctx);

      /* --- 1. 清透檐下滴雨轨：极柔和远景雨雾底声(450Hz低通粉噪, ~15%超低增益) + 独立青瓦滴雨总线与淡淡庭院混响 --- */
      const rainMistSrc = ctx.createBufferSource();
      rainMistSrc.buffer = pinkBuf;
      rainMistSrc.loop = true;
      const rainMistLp = ctx.createBiquadFilter();
      rainMistLp.type = 'lowpass';
      rainMistLp.frequency.value = 450;
      rainMistLp.Q.value = 0.65;
      const rainMistGain = ctx.createGain();
      rainMistGain.gain.value = 0;
      rainMistSrc.connect(rainMistLp);
      rainMistLp.connect(rainMistGain);
      rainMistGain.connect(masterGain);
      rainMistSrc.start();

      // 雨滴汇总母线（干声 + 淡淡檐下柔和尾音混响 -> 受 rain 滑块统一平滑控制）
      const rainDropBus = ctx.createGain();
      rainDropBus.gain.value = 1;
      const rainDropMasterGain = ctx.createGain();
      rainDropMasterGain.gain.value = 0;
      const rainDryGain = ctx.createGain();
      rainDryGain.gain.value = 0.92;
      rainDropBus.connect(rainDryGain);
      rainDryGain.connect(rainDropMasterGain);

      try {
        const rainConv = ctx.createConvolver();
        rainConv.buffer = createRainReverbImpulse(ctx);
        const rainWetLp = ctx.createBiquadFilter();
        rainWetLp.type = 'lowpass';
        rainWetLp.frequency.value = 2100;
        rainWetLp.Q.value = 0.7;
        const rainWetGain = ctx.createGain();
        rainWetGain.gain.value = 0.28;
        rainDropBus.connect(rainConv);
        rainConv.connect(rainWetLp);
        rainWetLp.connect(rainWetGain);
        rainWetGain.connect(rainDropMasterGain);
      } catch {
        const rainDelay = ctx.createDelay(0.4);
        rainDelay.delayTime.value = 0.095;
        const rainFb = ctx.createGain();
        rainFb.gain.value = 0.22;
        const rainWetLp = ctx.createBiquadFilter();
        rainWetLp.type = 'lowpass';
        rainWetLp.frequency.value = 1800;
        const rainWetGain = ctx.createGain();
        rainWetGain.gain.value = 0.22;
        rainDropBus.connect(rainDelay);
        rainDelay.connect(rainWetLp);
        rainWetLp.connect(rainFb);
        rainFb.connect(rainDelay);
        rainWetLp.connect(rainWetGain);
        rainWetGain.connect(rainDropMasterGain);
      }
      rainDropMasterGain.connect(masterGain);

      /* --- 2. 真实壁炉炭火轨：温暖低频炉火底噪(85-150Hz低通+柔和起伏) --- */
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = brownBuf;
      fireSrc.loop = true;
      const fireLp = ctx.createBiquadFilter();
      fireLp.type = 'lowpass';
      fireLp.frequency.value = 122;
      fireLp.Q.value = 0.7;
      const fireLfo = ctx.createOscillator();
      fireLfo.type = 'sine';
      fireLfo.frequency.value = 0.23;
      const fireLfoGain = ctx.createGain();
      fireLfoGain.gain.value = 26;
      fireLfo.connect(fireLfoGain);
      fireLfoGain.connect(fireLp.frequency);
      const fireGain = ctx.createGain();
      fireGain.gain.value = 0;
      fireSrc.connect(fireLp);
      fireLp.connect(fireGain);
      fireGain.connect(masterGain);
      fireSrc.start();
      fireLfo.start();

      /* --- 3. 林间微风轨：独立低中频缓扫风声(220-650Hz) --- */
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = pinkBuf;
      windSrc.loop = true;
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 390;
      windBp.Q.value = 2.6;
      const lfoFreq = ctx.createOscillator();
      lfoFreq.type = 'sine';
      lfoFreq.frequency.value = 0.08;
      const lfoFreqGain = ctx.createGain();
      lfoFreqGain.gain.value = 175;
      lfoFreq.connect(lfoFreqGain);
      lfoFreqGain.connect(windBp.frequency);
      const windModGain = ctx.createGain();
      windModGain.gain.value = 0.78;
      const lfoAmp = ctx.createOscillator();
      lfoAmp.type = 'sine';
      lfoAmp.frequency.value = 0.052;
      const lfoAmpGain = ctx.createGain();
      lfoAmpGain.gain.value = 0.24;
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

      nodes = { rainMistGain, rainDropBus, rainDropMasterGain, fireGain, windGain };
      return true;
    }

    function triggerEaveDrop(kind = 'main', offsetSec = 0, panOverride = null) {
      if (!ctx || !nodes.rainDropBus) return;
      const t0 = ctx.currentTime + Math.max(0, offsetSec);
      const isFine = kind === 'fine';
      const isEcho = kind === 'trail';

      // 左右声道轻微自然分布（StereoPanner，旧内核自动回退直连）
      let dropOut = nodes.rainDropBus;
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        const panVal = panOverride !== null
          ? clamp(panOverride, -0.75, 0.75)
          : (Math.random() * 2 - 1) * (isFine ? 0.72 : 0.56);
        panner.pan.setValueAtTime(panVal, t0);
        panner.connect(nodes.rainDropBus);
        dropOut = panner;
      }

      // 1) 清脆水滴音头：18ms–35ms 正弦/三角波快速音高上滑（模拟水珠嘀嗒/叮咚）
      const dur = 0.018 + Math.random() * 0.017;
      const osc = ctx.createOscillator();
      const useTri = Math.random() < 0.24;
      osc.type = useTri ? 'triangle' : 'sine';

      const baseFreq = isFine
        ? (1080 + Math.random() * 340) // 细珠：约 1080-1420Hz 起
        : isEcho
          ? (980 + Math.random() * 360)
          : (760 + Math.random() * 320); // 檐下饱满水珠：约 760-1080Hz 起（含 900Hz 典型频段）
      const glideRatio = isFine
        ? (1.72 + Math.random() * 0.26) // 滑向约 1900-2600Hz（含 1200->2200Hz）
        : (1.72 + Math.random() * 0.25); // 滑向约 1350-2000Hz（含 900->1650Hz）
      const endFreq = Math.min(3200, baseFreq * glideRatio);

      osc.frequency.setValueAtTime(baseFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);

      const dropPeak = isFine
        ? (0.024 + Math.random() * 0.034)
        : isEcho
          ? (0.028 + Math.random() * 0.032)
          : (0.048 + Math.random() * 0.056);

      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.0001, t0);
      oscGain.gain.linearRampToValueAtTime(dropPeak, t0 + 0.0022);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.014);

      if (useTri) {
        const triLp = ctx.createBiquadFilter();
        triLp.type = 'lowpass';
        triLp.frequency.setValueAtTime(3400, t0);
        osc.connect(triLp);
        triLp.connect(oscGain);
      } else {
        osc.connect(oscGain);
      }
      oscGain.connect(dropOut);
      osc.start(t0);
      osc.stop(t0 + dur + 0.022);

      // 2) 青瓦轻敲共鸣：8ms 极短带通滤波瞬态脉冲（1400–2400Hz）
      if (rainTapBufs.length) {
        const tapSrc = ctx.createBufferSource();
        tapSrc.buffer = rainTapBufs[Math.floor(Math.random() * rainTapBufs.length)];
        const tapBp = ctx.createBiquadFilter();
        tapBp.type = 'bandpass';
        tapBp.frequency.setValueAtTime(1400 + Math.random() * 1000, t0);
        tapBp.Q.setValueAtTime(3.2 + Math.random() * 2.2, t0);
        const tapGain = ctx.createGain();
        const tapAmp = (isFine ? 0.14 : isEcho ? 0.16 : 0.22) * (0.7 + Math.random() * 0.65);
        tapGain.gain.setValueAtTime(tapAmp, t0);
        tapSrc.connect(tapBp);
        tapBp.connect(tapGain);
        tapGain.connect(dropOut);
        tapSrc.start(t0);
      }
    }

    function scheduleRainDropsA() {
      clearTimeout(rainDropTimerA);
      if (!playing || mutedBySetting || !ctx) return;
      // 声部 A（主檐青瓦水珠）：150ms–420ms 不规则节拍，偶发顺瓦滑落成串 2 滴水珠
      const delay = 150 + Math.random() * 270;
      rainDropTimerA = setTimeout(() => {
        if (playing && !mutedBySetting && ctx && ctx.state === 'running' && vols.rain > 1) {
          try {
            const basePan = (Math.random() * 2 - 1) * 0.58;
            triggerEaveDrop('main', 0, basePan);
            if (Math.random() < 0.30) {
              triggerEaveDrop('trail', 0.065 + Math.random() * 0.06, basePan + (Math.random() - 0.5) * 0.16);
            }
          } catch {}
        }
        scheduleRainDropsA();
      }, delay);
    }

    function scheduleRainDropsB() {
      clearTimeout(rainDropTimerB);
      if (!playing || mutedBySetting || !ctx) return;
      // 声部 B（侧檐细碎雨珠）：90ms–380ms 交错触发，带自然疏密留白
      const delay = 90 + Math.random() * 290;
      rainDropTimerB = setTimeout(() => {
        if (playing && !mutedBySetting && ctx && ctx.state === 'running' && vols.rain > 1) {
          try {
            if (Math.random() > 0.24) {
              triggerEaveDrop('fine', 0);
            }
          } catch {}
        }
        scheduleRainDropsB();
      }, delay);
    }

    function triggerOneCrackle(offsetSec = 0) {
      if (!ctx || !masterGain) return;
      const dur = 0.002 + Math.random() * 0.005;
      const len = Math.max(16, Math.floor(ctx.sampleRate * dur));
      const b = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.exp(-i / (len * 0.16));
        d[i] = (Math.random() * 2 - 1) * env;
      }
      const startAt = ctx.currentTime + offsetSec;
      const volScale = (vols.fire / 100) * (0.14 + Math.random() * 0.16);

      const src1 = ctx.createBufferSource();
      src1.buffer = b;
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 1750 + Math.random() * 220;
      bp1.Q.value = 3.2;
      const g1 = ctx.createGain();
      g1.gain.value = volScale;
      src1.connect(bp1);
      bp1.connect(g1);
      g1.connect(masterGain);
      src1.start(startAt);

      const src2 = ctx.createBufferSource();
      src2.buffer = b;
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 4100 + Math.random() * 450;
      bp2.Q.value = 4.0;
      const g2 = ctx.createGain();
      g2.gain.value = volScale * 0.72;
      src2.connect(bp2);
      bp2.connect(g2);
      g2.connect(masterGain);
      src2.start(startAt);
    }

    function scheduleCrackle() {
      clearTimeout(crackleTimer);
      if (!playing || mutedBySetting || !ctx) return;
      const delay = 120 + Math.random() * 530;
      crackleTimer = setTimeout(() => {
        if (playing && !mutedBySetting && ctx && ctx.state === 'running' && vols.fire > 2) {
          try {
            const burst = Math.random() < 0.28 ? (Math.random() < 0.45 ? 3 : 2) : 1;
            for (let b = 0; b < burst; b++) {
              triggerOneCrackle(b * (0.025 + Math.random() * 0.045));
            }
          } catch {}
        }
        scheduleCrackle();
      }, delay);
    }

    function syncChannelGains() {
      if (!ctx || !nodes.rainMistGain) return;
      const active = playing && !mutedBySetting;
      const t = ctx.currentTime;
      const r = active ? vols.rain / 100 : 0;
      const f = active ? vols.fire / 100 : 0;
      const w = active ? vols.wind / 100 : 0;
      // 雨声改用真实环境录音 assets/audio/rain.mp3，静音原合成雨轨
      nodes.rainMistGain.gain.setTargetAtTime(0, t, 0.08);
      nodes.rainDropMasterGain.gain.setTargetAtTime(0, t, 0.08);
      if (active && vols.rain > 0) {
        const ra = ensureRainAudio();
        ra.volume = Math.max(0, Math.min(1, r * 0.85));
        ra.play().catch(() => {});
      } else if (rainAudio) {
        rainAudio.pause();
      }
      // 篝火改用真实环境录音 assets/audio/fire.mp3，静音原合成火轨
      nodes.fireGain.gain.setTargetAtTime(0, t, 0.08);
      if (active && vols.fire > 0) {
        const fa = ensureFireAudio();
        fa.volume = Math.max(0, Math.min(1, f * 0.85));
        fa.play().catch(() => {});
      } else if (fireAudio) {
        fireAudio.pause();
      }
      nodes.windGain.gain.setTargetAtTime(w * 0.44, t, 0.10);
    }

    function smoothStop() {
      playing = false;
      if (rainAudio) rainAudio.pause();
      if (fireAudio) fireAudio.pause();
      clearTimeout(rainDropTimerA);
      clearTimeout(rainDropTimerB);
      clearTimeout(crackleTimer);
      clearTimeout(suspendTimer);
      if (!ctx || !masterGain) return;
      const t = ctx.currentTime;
      try {
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setTargetAtTime(0.0001, t, 0.10);
        syncChannelGains();
        suspendTimer = setTimeout(() => {
          if (!playing && ctx && ctx.state === 'running') {
            ctx.suspend().catch(() => {});
          }
        }, 420);
      } catch {}
    }

    return {
      isPlaying: () => playing && !mutedBySetting,
      setVolumes(nextVols) {
        vols = {
          rain: clamp(nextVols?.rain ?? vols.rain, 0, 100),
          fire: clamp(nextVols?.fire ?? vols.fire, 0, 100),
          wind: clamp(nextVols?.wind ?? vols.wind, 0, 100)
        };
        if (ctx && ctx.state === 'suspended' && playing && !mutedBySetting) {
          ctx.resume().catch(() => {});
        }
        syncChannelGains();
      },
      setEyeCareMute(mute) {
        mutedBySetting = !!mute;
        if (mutedBySetting) smoothStop();
      },
      setMuted(mute) {
        mutedBySetting = !!mute;
        if (mutedBySetting) smoothStop();
      },
      start(nextVols) {
        if (mutedBySetting) return false;
        if (nextVols) this.setVolumes(nextVols);
        if (!ensureGraph()) return false;
        clearTimeout(suspendTimer);
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        playing = true;
        const t = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setTargetAtTime(0.84, t, 0.16);
        syncChannelGains();
        scheduleRainDropsA();
        scheduleRainDropsB();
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

  /* ===== 极其猫 4 态立绘加载 + 边缘泛洪抠白底引擎 + 伪 Live2D 动效 ===== */
  const JiqimaoSprites = (() => {
    const MOODS = ['idle', 'focus', 'happy', 'cheer'];
    const EXT_ORDER = ['.png', '.webp', '.jpg', '.jpeg'];
    const processedCache = {};
    const probePending = {};
    let blinkTimer = null;
    let blinkRevertTimer = null;

    function floodRemoveWhiteBg(imgEl) {
      try {
        const w = imgEl.naturalWidth || imgEl.width;
        const h = imgEl.naturalHeight || imgEl.height;
        if (!w || !h || typeof document === 'undefined') return '';
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const c2d = canvas.getContext('2d', { willReadFrequently: true });
        if (!c2d) return '';
        c2d.drawImage(imgEl, 0, 0, cw, ch);
        const imgData = c2d.getImageData(0, 0, cw, ch);
        const d = imgData.data;
        const total = cw * ch;
        const bgMask = new Uint8Array(total);
        const visited = new Uint8Array(total);

        const isNearWhite = idx => {
          const p = idx * 4;
          const a = d[p + 3];
          if (a < 28) return true;
          const r = d[p], g = d[p + 1], b = d[p + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          return minC >= 230 && (maxC - minC) <= 26;
        };

        const queue = new Int32Array(total);
        let head = 0, tail = 0;
        const tryPush = idx => {
          if (idx < 0 || idx >= total || visited[idx]) return;
          visited[idx] = 1;
          if (isNearWhite(idx)) {
            bgMask[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < cw; x++) {
          tryPush(x);
          tryPush((ch - 1) * cw + x);
        }
        for (let y = 1; y < ch - 1; y++) {
          tryPush(y * cw);
          tryPush(y * cw + (cw - 1));
        }

        while (head < tail) {
          const cur = queue[head++];
          const cx = cur % cw;
          const cy = (cur - cx) / cw;
          if (cx > 0) tryPush(cur - 1);
          if (cx + 1 < cw) tryPush(cur + 1);
          if (cy > 0) tryPush(cur - cw);
          if (cy + 1 < ch) tryPush(cur + cw);
        }

        for (let i = 0; i < total; i++) {
          if (bgMask[i]) {
            d[i * 4 + 3] = 0;
            continue;
          }
          const cx = i % cw;
          const cy = (i - cx) / cw;
          const touchesBg =
            (cx > 0 && bgMask[i - 1]) ||
            (cx + 1 < cw && bgMask[i + 1]) ||
            (cy > 0 && bgMask[i - cw]) ||
            (cy + 1 < ch && bgMask[i + cw]);
          if (touchesBg) {
            const p = i * 4;
            const lum = (d[p] + d[p + 1] + d[p + 2]) / 3;
            const chroma = Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2]);
            if (lum >= 210 && chroma <= 32) {
              d[p + 3] = Math.round(d[p + 3] * 0.32);
            } else if (lum >= 175 && chroma <= 40) {
              d[p + 3] = Math.round(d[p + 3] * 0.72);
            }
          }
        }

        c2d.putImageData(imgData, 0, 0);
        return canvas.toDataURL('image/png');
      } catch {
        return '';
      }
    }

    function processSource(mood, srcKey, srcUrl, onDone) {
      if (typeof Image === 'undefined') return;
      const img = new Image();
      if (/^https?:\/\//i.test(srcUrl)) img.crossOrigin = 'anonymous';
      img.onload = () => {
        const cleanUrl = floodRemoveWhiteBg(img) || srcUrl;
        processedCache[mood] = { sourceKey: srcKey, dataUrl: cleanUrl, ready: true };
        if (onDone) onDone();
      };
      img.onerror = () => {
        if (onDone) onDone(false);
      };
      img.src = srcUrl;
    }

    function ensureLoaded(customSprites, onReady) {
      if (typeof Image === 'undefined') return;
      MOODS.forEach(mood => {
        const customUrl = customSprites?.[mood] || '';
        const desiredKey = customUrl ? `custom:${customUrl.slice(0, 48)}` : `asset:${mood}`;
        const cached = processedCache[mood];
        if (cached && cached.sourceKey === desiredKey && cached.ready) return;
        if (probePending[mood] === desiredKey) return;
        probePending[mood] = desiredKey;

        if (customUrl) {
          processSource(mood, desiredKey, customUrl, ok => {
            if (ok !== false && onReady) onReady();
          });
          return;
        }

        const base = DATA.JIQIMAO_ASSET_BASES?.[mood] || `assets/jiqimao-${mood}`;
        let idx = 0;
        const tryNextExt = () => {
          if (idx >= EXT_ORDER.length) return;
          const url = `${base}${EXT_ORDER[idx++]}`;
          const img = new Image();
          img.onload = () => {
            const cleanUrl = floodRemoveWhiteBg(img) || url;
            processedCache[mood] = { sourceKey: desiredKey, dataUrl: cleanUrl, ready: true };
            if (onReady) onReady();
          };
          img.onerror = tryNextExt;
          img.src = url;
        };
        tryNextExt();
      });
    }

    function getSrc(mood) {
      const m = MOODS.includes(mood) ? mood : 'idle';
      return processedCache[m]?.dataUrl || processedCache.idle?.dataUrl || '';
    }

    function compressUploadFile(file, cb) {
      if (!file || typeof FileReader === 'undefined') return;
      const reader = new FileReader();
      reader.onload = ev => {
        const rawUrl = ev.target?.result;
        if (!rawUrl) return;
        const img = new Image();
        img.onload = () => {
          const clean = floodRemoveWhiteBg(img) || String(rawUrl);
          cb(clean);
        };
        img.onerror = () => cb(String(rawUrl));
        img.src = String(rawUrl);
      };
      reader.readAsDataURL(file);
    }

    function stopBlinkLoop() {
      clearTimeout(blinkTimer);
      clearTimeout(blinkRevertTimer);
      blinkTimer = null;
      blinkRevertTimer = null;
    }

    function scheduleBlinkLoop(getContext) {
      stopBlinkLoop();
      const ctxInfo = getContext();
      if (!ctxInfo || !ctxInfo.active) return;
      const delay = 3500 + Math.random() * 3000;
      blinkTimer = setTimeout(() => {
        const nowInfo = getContext();
        if (!nowInfo || !nowInfo.active) return;
        const idleSrc = getSrc('idle');
        const focusSrc = getSrc('focus');
        const imgEl = typeof document !== 'undefined' ? document.querySelector('#rpgWorldRoot .rpg-jiqimao-img') : null;
        if (nowInfo.mood === 'idle' && idleSrc && focusSrc && imgEl) {
          imgEl.src = focusSrc;
          blinkRevertTimer = setTimeout(() => {
            const curEl = typeof document !== 'undefined' ? document.querySelector('#rpgWorldRoot .rpg-jiqimao-img') : null;
            if (curEl) curEl.src = idleSrc;
            scheduleBlinkLoop(getContext);
          }, 130);
        } else {
          scheduleBlinkLoop(getContext);
        }
      }, delay);
    }

    return {
      ensureLoaded,
      getSrc,
      compressUploadFile,
      scheduleBlinkLoop,
      stopBlinkLoop,
      invalidate(mood) {
        delete processedCache[mood];
        delete probePending[mood];
      }
    };
  })();

  /* ===== 纯浏览器 Web Audio 轻柔清脆 RPG 交互音效引擎 ===== */
  const Sfx = (() => {
    let ctx = null;
    let enabled = true;

    function getCtx() {
      if (!enabled) return null;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') {
        try { ctx.resume().catch(() => {}); } catch {}
      }
      return ctx;
    }

    function playTone({ type = 'sine', freq = 880, endFreq = null, startOffset = 0, duration = 0.08, gain = 0.06, attack = 0.006, filterFreq = 3200 }) {
      const ac = getCtx();
      if (!ac) return;
      try {
        const now = ac.currentTime + startOffset;
        const osc = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const amp = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(filterFreq, now);
        amp.gain.setValueAtTime(0.0001, now);
        amp.gain.linearRampToValueAtTime(gain, now + attack);
        amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(flt);
        flt.connect(amp);
        amp.connect(ac.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {}
    }

    return {
      setEnabled(flag) {
        enabled = !!flag;
        if (!enabled && ctx && ctx.state === 'running') {
          try { ctx.suspend().catch(() => {}); } catch {}
        }
      },
      isEnabled: () => enabled,
      playClick() {
        playTone({ type: 'sine', freq: 760, endFreq: 1020, duration: 0.048, gain: 0.055, attack: 0.004, filterFreq: 2600 });
        playTone({ type: 'triangle', freq: 1520, endFreq: 1780, duration: 0.032, gain: 0.018, attack: 0.003, filterFreq: 2800 });
      },
      playSoftBack() {
        playTone({ type: 'sine', freq: 540, endFreq: 390, duration: 0.075, gain: 0.045, attack: 0.005, filterFreq: 2000 });
      },
      playCoin(delay = 0) {
        playTone({ type: 'sine', freq: 987.77, startOffset: delay, duration: 0.11, gain: 0.068, attack: 0.005, filterFreq: 3600 });
        playTone({ type: 'triangle', freq: 1318.51, startOffset: delay + 0.068, duration: 0.21, gain: 0.062, attack: 0.005, filterFreq: 3800 });
        playTone({ type: 'sine', freq: 2637.02, startOffset: delay + 0.072, duration: 0.14, gain: 0.018, attack: 0.004, filterFreq: 4200 });
      },
      playSettle() {
        playTone({ type: 'sine', freq: 1046.5, startOffset: 0, duration: 0.26, gain: 0.075, attack: 0.006, filterFreq: 3600 });
        playTone({ type: 'triangle', freq: 1567.98, startOffset: 0.055, duration: 0.30, gain: 0.052, attack: 0.006, filterFreq: 3800 });
        playTone({ type: 'sine', freq: 2093.0, startOffset: 0.11, duration: 0.28, gain: 0.032, attack: 0.006, filterFreq: 4200 });
      },
      playLevelUp() {
        const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
        notes.forEach((f, idx) => {
          playTone({ type: idx % 2 === 0 ? 'sine' : 'triangle', freq: f, startOffset: idx * 0.075, duration: 0.36 + idx * 0.04, gain: 0.062, attack: 0.008, filterFreq: 3600 });
        });
      }
    };
  })();

  /* ===== 默认状态与向后兼容标准化（100% 保持既有 rpgState 结构兼容） ===== */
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
        soundEnabled: true,
        eyeCareMode: false,
        chapter2Unlocked: false,
        localAiOnly: false,
        autoNoiseOnFocus: false,
        noiseVolumes: { rain: 45, fire: 35, wind: 25 }
      },
      starterCoins: 100,
      starterFish: 3,
      lockedTargetId: DATA.DEFAULTS?.lockedTargetId || '',
      selectedFocusMode: 'icebreak',
      selectedFocusSubject: DATA.DEFAULTS?.selectedFocusSubject || '综合',
      artifactNames: {
        wrist: DATA.DEFAULTS?.artifactNames?.wrist || '沉心手串',
        phone: DATA.DEFAULTS?.artifactNames?.phone || '随身终端',
        weapon: DATA.DEFAULTS?.artifactNames?.weapon || '主力红木笔'
      },
      activeArtifactSlot: 'weapon',
      dailyMonsters: {},
      wrongMonsters: [],
      customBosses: [],
      driverSubChecks: { k1: false, k2: false, k3: false, k4: false },
      cet4Scores: { '2027-06': '', '2027-12': '', '2028-06': '', '2028-12': '' },
      transferTargets: { ...(DATA.DEFAULTS?.transferTargets || { math: 100, finance: 100, english: 100, englishRaw: 500 }) },
      transferMockOverrides: { math: '', finance: '' },
      tavernAccounts: (DATA.TAVERN_ACCOUNTS_DEFAULT || []).map(a => ({ ...a })),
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
          { uid: 'p-init-cab',  itemId: 'furn-curio-cabinet', x: 1, y: 3, flipX: false }
        ],
        keepsakes: JSON.parse(JSON.stringify(DATA.DEFAULTS?.defaultKeepsakes || []))
      },
      weather: {
        current: 'sunny',
        unlocked: ['sunny', 'drizzle', 'storm', 'snow']
      },
      hajimi: {
        baseIntimacy: 10,
        lastLine: '喵呜～欢迎回到此间纪元！今天也稳步前行喵！',
        customSprites: {},
        chatLogs: []
      },
      blindBox: {
        usedDraws: 0,
        drawHistory: []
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
    if (typeof raw.settings?.soundEnabled !== 'boolean') {
      s.settings.soundEnabled = true;
    }
    s.settings.noiseVolumes = { ...def.settings.noiseVolumes, ...(raw.settings?.noiseVolumes || {}) };
    s.artifactNames = { ...def.artifactNames, ...(raw.artifactNames || {}) };
    if (!['wrist', 'phone', 'weapon'].includes(s.activeArtifactSlot)) s.activeArtifactSlot = 'weapon';
    s.dailyMonsters = (raw.dailyMonsters && typeof raw.dailyMonsters === 'object') ? { ...raw.dailyMonsters } : {};
    s.wrongMonsters = Array.isArray(raw.wrongMonsters) ? raw.wrongMonsters : [];
    s.customBosses = Array.isArray(raw.customBosses) ? raw.customBosses : [];
    s.driverSubChecks = { ...def.driverSubChecks, ...(raw.driverSubChecks || {}) };
    s.cet4Scores = { ...def.cet4Scores, ...(raw.cet4Scores || {}) };
    s.transferTargets = { ...def.transferTargets, ...(raw.transferTargets || {}) };
    s.transferMockOverrides = { ...def.transferMockOverrides, ...(raw.transferMockOverrides || {}) };
    const defaultAccs = (DATA.TAVERN_ACCOUNTS_DEFAULT || []).map(a => ({ ...a }));
    if (Array.isArray(raw.tavernAccounts) && raw.tavernAccounts.length) {
      s.tavernAccounts = defaultAccs.map((da, idx) => {
        const found = raw.tavernAccounts.find(x => x && x.id === da.id) || raw.tavernAccounts[idx];
        return { id: da.id, name: String(found?.name || da.name).trim() || da.name };
      });
    } else {
      s.tavernAccounts = defaultAccs;
    }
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
    const rawLastLine = String(raw.hajimi?.lastLine || '');
    s.hajimi = {
      ...def.hajimi,
      ...(raw.hajimi || {}),
      lastLine: (!rawLastLine || /绿老头|冒险学园|哈基米/.test(rawLastLine)) ? def.hajimi.lastLine : rawLastLine,
      customSprites: (raw.hajimi?.customSprites && typeof raw.hajimi.customSprites === 'object') ? { ...raw.hajimi.customSprites } : {},
      chatLogs: Array.isArray(raw.hajimi?.chatLogs) ? raw.hajimi.chatLogs : []
    };
    s.blindBox = {
      ...def.blindBox,
      ...(raw.blindBox || {}),
      drawHistory: Array.isArray(raw.blindBox?.drawHistory) ? raw.blindBox.drawHistory : []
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
      tier: titleObj.tier || 1,
      titleId: titleObj.id,
      title: titleObj.title,
      stage: titleObj.stage,
      weaponName: titleObj.weaponName,
      outfitNote: titleObj.outfitNote || titleObj.desc,
      titleDesc: titleObj.desc
    };
  }

  /* ===== 宿主桥接与纯界面 UI 态（不污染持久化） ===== */
  let host = null;
  let state = createDefaultRpgState();

  const ui = {
    activeModal: '',     // '' | 'focus' | 'train' | 'dungeon' | 'bag' | 'tavern' | 'hajimi' | 'weather' | 'keepsake' | 'shop' | 'house'
    modalSubTab: '',     // 各弹窗内部子页签
    previewTier: 0,      // 称号图鉴当前预览阶数（0 = 自动跟随当前等级阶）
    heroPoseIdx: 0,      // 小屋主角当前姿态索引：0 窗边看雨 / 1 桌前研读 / 2 炉边小憩
    heroPoseBubbleTimer: null,
    showHeroPoseBubble: false,
    unitDrawer: '',      // '' | 'math' | 'finance'
    decorating: false,
    selectedShopCat: 'all',
    placingItemId: '',
    selectedPlacedUid: '',
    movingPlacedUid: '',
    hajimiMoodOverride: '',
    hajimiMoodTimer: null,
    hajimiParticleKind: '', // '' | 'hearts' | 'stars'
    pendingAiEval: null,
    aiEvalBusy: false,
    customBossFormOpen: false,
    pendingFxText: '',
    pendingFxLevelUp: false
  };

  function triggerTransientMood(mood, durationMs, particleKind = '') {
    clearTimeout(ui.hajimiMoodTimer);
    ui.hajimiMoodOverride = mood;
    ui.hajimiParticleKind = particleKind;
    ui.hajimiMoodTimer = setTimeout(() => {
      ui.hajimiMoodOverride = '';
      ui.hajimiParticleKind = '';
      render();
    }, durationMs);
  }

  function openSubModal(name, subTab = '') {
    ui.activeModal = name;
    if (subTab) {
      ui.modalSubTab = subTab;
    } else {
      const defaults = { train: 'subjects', dungeon: 'daily', bag: 'artifacts', hajimi: 'eval', keepsake: 'trophies' };
      ui.modalSubTab = defaults[name] || '';
    }
    if (name === 'bag') ui.previewTier = 0;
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
    if (ui.hajimiMoodOverride && ['idle', 'focus', 'happy', 'cheer'].includes(ui.hajimiMoodOverride)) {
      return ui.hajimiMoodOverride;
    }
    const activeTimer = host?.getLS()?.studyTimer?.active;
    const w = state.weather?.current;
    if (activeTimer || w === 'drizzle' || w === 'storm') return 'focus';
    return 'idle';
  }

  function renderJiqimaoVisual(mood = 'idle', extraCls = '') {
    const src = JiqimaoSprites.getSrc(mood);
    const label = DATA.HAJIMI_MOOD_META?.[mood]?.label || '极其猫';
    if (src) {
      return `<div class="rpg-jiqimao-wrap ${extraCls}" data-mood="${esc(mood)}"><div class="rpg-jiqimao-shadow"></div><img class="rpg-jiqimao-img" src="${src}" alt="极其猫 · ${esc(label)}" draggable="false"></div>`;
    }
    const fallbackMood = mood === 'cheer' ? 'victory' : mood === 'happy' ? 'saturday' : mood;
    return `<div class="rpg-jiqimao-wrap is-svg-fallback ${extraCls}" data-mood="${esc(mood)}">${DATA.renderHajimiSvg(fallbackMood)}</div>`;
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
        triggerTransientMood('cheer', 3200, 'stars');
        state.hajimi.lastLine = `晋升 Lv.${nextLvInfo.level}「${nextLvInfo.title}」啦！今天也稳步前行喵🎉！`;
        queueDopamineFx(`✨ 晋升 Lv.${nextLvInfo.level} · ${nextLvInfo.title}！`, true);
        Sfx.playLevelUp();
      } else if (tx.deltas.exp > 0 || tx.deltas.coins > 0 || tx.deltas.fish > 0) {
        const parts = [];
        if (tx.deltas.exp > 0) parts.push(`+${tx.deltas.exp} EXP`);
        if (tx.deltas.coins > 0) parts.push(`+${tx.deltas.coins} 喵币`);
        if (tx.deltas.fish > 0) parts.push(`+${tx.deltas.fish} 🐟`);
        if (['focus', 'daily_monster', 'wrong_monster', 'term_slay', 'boss_clear', 'ai_eval', 'fitness'].includes(tx.type)) {
          if (parts.length) queueDopamineFx(`✨ ${parts.join('  ')}`, false);
          triggerTransientMood('cheer', 3200, 'stars');
          Sfx.playSettle();
          if (tx.deltas.coins > 0 || tx.deltas.fish > 0) Sfx.playCoin(0.14);
        } else if (tx.deltas.coins > 0 || tx.deltas.fish > 0) {
          Sfx.playCoin();
        } else {
          Sfx.playClick();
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
      list.push({ id: tm.id, group: '阶段挑战', name: tm.name, maxHp: tm.maxHp, remHp, cleared: remHp <= 0 });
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

  function localEvaluateReport(text, minutesHint) {
    const raw = String(text || '').trim();
    let subject = '综合';
    if (/高数|极限|导数|微分|积分|洛必达|级数|行列式|矩阵|向量|方程/.test(raw)) subject = '高数';
    else if (/财经|会计|借贷|分录|财管|经济|报表|成本|资产|初会|税/.test(raw)) subject = '财经';
    else if (/英语|单词|词汇|四级|cet|阅读|听力|翻译|写作|作文|长难句/i.test(raw)) subject = '英语';
    else if (/健身|跑步|拉伸|运动|跳绳|力量|瑜伽/.test(raw)) subject = '健身';
    else if (/期末|综合|考试|复习/.test(raw)) subject = '期末';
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
      '高数': '草稿纸沙沙响，高数难题也被你拆出清晰思路啦喵🐾！',
      '财经': '借贷平平稳稳，你的审计护盾又厚实了一截喵✨！',
      '英语': '语感节律稳步提升，四级高分塔正在向你招手喵🐟！',
      '健身': '体魄更加扎实，小猫举起小鱼干为你喝彩喵💪！',
      '期末': '期末科目稳扎稳打，全线推进极其从容喵🌟！',
      '综合': '今天也稳步前行喵！小猫为你盖上小红花🐾！'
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
      const sys = '你是陪伴自律学习的小屋小猫。根据用户学习汇报评定奖励，只输出紧凑单行JSON，禁Markdown代码块：{"subject":"高数|财经|英语|健身|期末|综合","exp":15到120整数,"coins":8到60整数,"fish":0到3整数,"damage":15到100整数,"comment":"30字内温暖雅致小猫点评"}';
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
        comment: String(parsed.comment || '小猫认真听完啦，今天非常稳健喵🐾！').slice(0, 42)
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
      txId: `ai-eval:${ev.id}`, type: 'ai_eval', label: `小猫评经验（${subj}）· ${ev.rawReport.slice(0, 22)}`, subject: subj,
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
      if (host) { host.refreshHostViews(); host.toast(`🐾 已收下小猫评定的 +${ev.exp} EXP！`, true); }
      render();
    }
  }

  function drawBlindBox() {
    const derived = getDerived();
    if (derived.availableBlindDraws <= 0) {
      Sfx.playSoftBack();
      host?.toast('暂无盲盒次数：完成 45 分钟深潜专注或连续 3 天打卡即可获赠！');
      return;
    }
    const candidates = DATA.BLIND_BOX_POOL.filter(entry => {
      if (entry.kind === 'weather') return !state.weather.unlocked.includes(entry.targetId);
      if (entry.kind === 'furniture') return !(state.house.ownedCounts[entry.targetId] > 0);
      return entry.kind === 'currency';
    });
    const fallbackPool = DATA.BLIND_BOX_POOL.filter(entry => entry.kind === 'currency');
    const pool = candidates.length ? candidates : fallbackPool;
    const prize = pool[Math.floor(Math.random() * pool.length)] || fallbackPool[0];
    state.blindBox.usedDraws = Number(state.blindBox.usedDraws || 0) + 1;

    if (prize.kind === 'weather') {
      if (!state.weather.unlocked.includes(prize.targetId)) state.weather.unlocked.push(prize.targetId);
      state.weather.current = prize.targetId;
    } else if (prize.kind === 'furniture') {
      state.house.ownedCounts[prize.targetId] = (state.house.ownedCounts[prize.targetId] || 0) + 1;
    } else if (prize.kind === 'currency') {
      recordTx({
        txId: `blindbox:reward:${uid()}`,
        type: 'blindbox_reward',
        label: `灵感盲盒 · ${prize.title}`,
        subject: '盲盒',
        deltas: { coins: Number(prize.coins) || 0, fish: Number(prize.fish) || 0 }
      }, true);
    }

    state.blindBox.drawHistory.unshift({ id: uid(), title: prize.title, at: new Date().toISOString() });
    state.blindBox.drawHistory = state.blindBox.drawHistory.slice(0, 30);
    ui.hajimiMoodOverride = 'victory';
    state.hajimi.lastLine = `欧气满满喵！盲盒开出「${prize.title}」🎁！`;
    queueDopamineFx(`🎁 盲盒开出：${prize.title}！`, true);
    Sfx.playLevelUp();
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
    JiqimaoSprites.ensureLoaded(state.hajimi?.customSprites, () => render());
    root.setAttribute('data-rpg-eyecare', state.settings.eyeCareMode ? 'on' : 'off');
    if (typeof document !== 'undefined' && document.body?.classList) {
      document.body.classList.toggle('rpg-eyecare-active', !!state.settings.eyeCareMode);
    }
    syncModalHeader();

    const derived = getDerived();
    const targets = getAllTargetables(derived);
    const curTarget = targets.find(t => t.id === state.lockedTargetId) || targets[targets.length - 1] || { id: 'daily-focus', name: '今日专注目标', remHp: 100, maxHp: 100 };
    const activeTimer = host?.getLS()?.studyTimer?.active || null;
    const isCottage = state.settings.activeScene === 'cottage';

    // 1. 顶部极简透明单行 HUD（高对比度 HP/EXP 双轨进度条 + 数值显示）
    const tier = getHouseTierObj();
    const soundOn = state.settings.soundEnabled !== false;
    const hpPct = safePct(derived.hp, derived.maxHp, 4);
    const expPct = safePct(derived.lvInfo.curExp, derived.lvInfo.nextNeed, 4);
    const hasShield = derived.shieldToday > 0;
    const topHudHtml = `
      <header class="rpg-top-hud" aria-label="此间纪元状态栏">
        <div class="rpg-hud-hero-pill" data-rpg-act="open-modal" data-modal="bag" data-subtab="titles" title="查看 12 阶称号图鉴与建模预览台">
          <div class="rpg-hud-mini-ava">${DATA.renderHeroSvg(derived.lvInfo.tier, { avatarOnly: true })}</div>
          <div class="rpg-hud-hero-meta">
            <div class="rpg-hud-lv-line">${isCottage ? `🏠 ${esc(tier.name.replace(/^Lv\d\s*/, ''))}` : `Lv.${derived.lvInfo.level} ${esc(derived.lvInfo.title)}`}</div>
            <div class="rpg-hud-micro-bars">
              <div class="rpg-hud-bar-item" title="正向生命 ${derived.hp}/${derived.maxHp}${hasShield ? `（含护盾 +${derived.shieldToday}）` : ''}">
                <span class="rpg-micro-bar hp ${hasShield ? 'has-shield' : ''}"><i style="width:${hpPct}%"></i></span>
                <span class="rpg-hud-bar-num">HP ${derived.hp}/${derived.maxHp}</span>
              </div>
              <div class="rpg-hud-bar-item" title="成长经验 ${derived.lvInfo.curExp}/${derived.lvInfo.nextNeed} (${derived.lvInfo.pct}%)">
                <span class="rpg-micro-bar exp"><i style="width:${expPct}%"></i></span>
                <span class="rpg-hud-bar-num">EXP ${derived.lvInfo.curExp}/${derived.lvInfo.nextNeed}</span>
              </div>
            </div>
          </div>
        </div>
        ${!activeTimer ? `<div class="rpg-hud-scene-title" aria-hidden="true">${isCottage ? '小屋' : '此间纪元'}</div>` : ''}
        <div class="rpg-hud-right-group">
          <span class="rpg-hud-res" title="小屋装潢喵币">🪙 ${derived.coins}</span>
          <span class="rpg-hud-res" title="小猫小鱼干">🐟 ${derived.fish}</span>
          ${derived.availableBlindDraws > 0 ? `<button type="button" class="rpg-hud-btn" data-rpg-act="open-modal" data-modal="bag" data-subtab="blindbox" title="有可开启的灵感盲盒">🎁 ${derived.availableBlindDraws}</button>` : ''}
          <button type="button" class="rpg-hud-btn ${soundOn ? 'is-sound-on' : 'is-muted'}" data-rpg-act="toggle-sound" title="${soundOn ? '点击静音（关闭交互音效与小屋白噪音）' : '点击开启交互音效与小屋白噪音'}">${soundOn ? '🔊' : '🔇'}<span class="hide-xs">${soundOn ? '音效开' : '静音'}</span></button>
          <button type="button" class="rpg-hud-btn icon-mini ${state.settings.eyeCareMode ? 'is-on' : ''}" data-rpg-act="toggle-motion" title="${state.settings.eyeCareMode ? '静态模式已开：点击恢复界面微动效' : '关闭界面微动效'}">${state.settings.eyeCareMode ? '⏸' : '✨'}</button>
          <button type="button" class="rpg-hud-btn" data-rpg-act="switch-classic" title="切回极简列表模式">📋<span class="hide-xs">极简列表</span></button>
          <button type="button" class="rpg-hud-btn close-x" data-rpg-act="close-modal" aria-label="关闭此间纪元">✕</button>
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

    // 3. 主舞台：此间纪元原野 OR 小屋
    const stageHtml = isCottage
      ? renderCottageStage(derived)
      : renderFieldStage(derived, curTarget, activeTimer);

    // 4. 居中遮罩弹出层（仅点击按钮/热区时出现，关闭即回洁净画面）
    const modalHtml = ui.activeModal ? renderActiveSubModal(derived, targets, curTarget) : '';

    root.innerHTML = `<div class="rpg-game-viewport">${topHudHtml}${liveFocusFloatHtml}${stageHtml}${modalHtml}</div>`;
    updateLiveFocusClockDom();
    flushDopamineFx();
    if (isCottage && !ui.decorating && !state.settings.eyeCareMode) {
      JiqimaoSprites.scheduleBlinkLoop(() => ({
        active: state.settings.activeScene === 'cottage' && !ui.decorating && !state.settings.eyeCareMode,
        mood: resolveHajimiMood()
      }));
    } else {
      JiqimaoSprites.stopBlinkLoop();
    }
  }

  /* ===== 场景一：此间纪元全屏游戏舞台 ===== */
  function renderFieldStage(derived, curTarget, activeTimer) {
    const sat = isSaturday();
    const trinityBoss = DATA.BOSS_PRESETS.find(b => b.id === curTarget.id && b.mechanic === 'transfer_trinity');
    const isTrinity = !!trinityBoss;
    const tri = isTrinity ? getTransferScores(derived) : null;

    const overheadPlateHtml = isTrinity ? `
      <div class="rpg-monster-plate">
        <div class="rpg-monster-plate-head">
          <span class="rpg-monster-plate-name">👑 ${esc(trinityBoss.name)}</span>
          <span style="color:var(--rpg-emerald)">${tri.totalCurrent}/500</span>
        </div>
        <div class="rpg-trinity-track-wrap compact">
          <div class="rpg-gold-line" title="目标金线 ${trinityBoss.goldLine || 450}"><span class="rpg-gold-line-tag">✨ ${trinityBoss.goldLine || 450}金线</span></div>
          <div class="rpg-trinity-track slim">
            <div class="rpg-seg-math" style="width:${safePct(tri.curMath, 500, 1.5)}%"></div>
            <div class="rpg-seg-fin" style="width:${safePct(tri.curFin, 500, 1.5)}%"></div>
            <div class="rpg-seg-en" style="width:${safePct(tri.curEn, 500, 1.5)}%"></div>
          </div>
        </div>
      </div>` : `
      <div class="rpg-monster-plate">
        <div class="rpg-monster-plate-head">
          <span class="rpg-monster-plate-name">${esc(curTarget.name)}</span>
          <span>${curTarget.cleared ? '已通关 ✓' : `HP ${curTarget.remHp}/${curTarget.maxHp}`}</span>
        </div>
        <div class="rpg-bar coral mt-4"><i style="width:${curTarget.cleared ? 0 : safePct(curTarget.remHp, curTarget.maxHp, 4)}%"></i></div>
      </div>`;

    return `
      <main class="rpg-field-stage" aria-label="此间纪元主舞台">
        ${DATA.renderFieldBgSvg(sat)}
        ${sat && !activeTimer ? `<div class="rpg-sat-sky-badge">🌿 周六休整结界 · 休战放空（不刷日常怪）</div>` : ''}

        <div class="rpg-arena-actors">
          <!-- 舞台左侧：二次元 Q 版主角 + 3 槽随身法器快捷环 -->
          <div class="rpg-hero-actor">
            <button type="button" class="rpg-hero-figure-btn" data-rpg-act="open-modal" data-modal="bag" data-subtab="titles" title="点击打开 12 阶称号图鉴 · 建模预览台">
              ${DATA.renderHeroCombatSvg(derived.lvInfo.tier, !!(activeTimer && activeTimer.phase === 'focus'))}
            </button>
            <div class="rpg-artifact-orbit" aria-label="3件随身法器快捷环">
              ${DATA.ARTIFACTS_DEFAULT.map(a => {
                const nm = state.artifactNames[a.slot] || a.defaultName;
                return `<button type="button" class="rpg-orbit-orb" data-rpg-act="orbit-artifact" data-slot="${a.slot}" title="${esc(nm)} · ${esc(a.passiveTitle)}">${a.svg}</button>`;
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
        <button type="button" class="rpg-tavern-bubble" data-rpg-act="open-modal" data-modal="tavern" title="小酒馆 · 贴图账号与秩序工坊">🍵 酒馆</button>

        <!-- 底部悬浮游戏功能栏 -->
        <nav class="rpg-bottom-dock" aria-label="此间纪元主操作栏">
          <button type="button" class="rpg-dock-btn primary" data-rpg-act="open-modal" data-modal="focus"><span class="dock-ico">⚔️</span><span>专注出击</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="train" data-subtab="subjects"><span class="dock-ico">📖</span><span>修炼打卡</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="dungeon" data-subtab="daily"><span class="dock-ico">🗺️</span><span>副本换怪</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="bag" data-subtab="artifacts"><span class="dock-ico">🎒</span><span>法器图鉴</span></button>
          <button type="button" class="rpg-dock-btn" data-rpg-act="go-scene" data-scene="cottage"><span class="dock-ico">🏠</span><span>小屋</span></button>
        </nav>
      </main>`;
  }

  /* ===== 场景二：小屋全屏沉浸室内舞台 ===== */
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
        <button type="button" class="rpg-dock-btn primary" data-rpg-act="go-scene" data-scene="hall"><span class="dock-ico">⚔️</span><span>此间纪元</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="toggle-decorate"><span class="dock-ico">🛋️</span><span>装修布置</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="shop"><span class="dock-ico">🛒</span><span>家具小铺</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="house"><span class="dock-ico">🏡</span><span>买房扩建</span></button>
        <button type="button" class="rpg-dock-btn" data-rpg-act="open-modal" data-modal="weather"><span class="dock-ico">🌧️</span><span>天气白噪音</span></button>
      </nav>`;

    const hearthMiniSvg = `<svg viewBox="0 0 72 72" fill="none"><rect x="8" y="14" width="56" height="52" rx="3" fill="#C97D64" stroke="#18221D" stroke-width="2"/><rect x="4" y="9" width="64" height="7" rx="2" fill="#8C6747" stroke="#18221D" stroke-width="1.8"/><path d="M20 66 V38 C20 27 28 22 36 22 C44 22 52 27 52 38 V66 Z" fill="#231D1A" stroke="#18221D" stroke-width="1.8"/><path d="M36 33 C42 41 44 49 40 57 C37 61 32 61 30 56 C27 49 31 40 36 33 Z" fill="#E88435"/><path d="M36 42 C39 46 40 51 37 56 C35 58 33 57 32 54 C32 50 34 46 36 42 Z" fill="#F8D466"/></svg>`;
    const isRainWeather = weather.id === 'drizzle' || weather.id === 'storm';
    const poses = DATA.HERO_INDOOR_POSES || [{ id: 'window', label: '窗边看雨', bubble: '听着雨声，心绪也跟着澄明起来。' }];
    const curPose = poses[ui.heroPoseIdx % poses.length] || poses[0];
    const particleHtml = ui.hajimiParticleKind === 'hearts'
      ? `<div class="rpg-jiqimao-particles is-hearts" aria-hidden="true"><span>💖</span><span>🩷</span><span>💗</span></div>`
      : ui.hajimiParticleKind === 'stars'
        ? `<div class="rpg-jiqimao-particles is-stars" aria-hidden="true"><span>✨</span><span>⭐</span><span>🌟</span></div>`
        : '';

    return `
      <main class="rpg-cottage-viewport arch-${tier.archStyle || 'loft'} ${isRainWeather ? 'is-rain-ambience' : ''}" aria-label="小屋室内大场景">
        <!-- 上半部：应用当前壁纸 + 左侧荣誉墙 + 中央巨型全景观雨落地窗 + 右侧壁炉暖角 -->
        <section class="rpg-cottage-wall-full ${wall.patternClass || 'wp-draft'}" style="background-color:${wall.bg}">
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

          <!-- 巨型全景落地观雨窗 + 暖木宽飘窗台 -->
          <div class="rpg-cottage-window-area is-panoramic-hero rpg-scene-hotspot" data-rpg-act="open-modal" data-modal="weather" title="点击切换天气与离线白噪音">
            <div class="rpg-window-frame is-giant ${tier.windowType || 'arch-single'}" style="background:${weather.skyBg}">
              ${DATA.renderWeatherWindowSvg(weather.id, tier.tier)}
            </div>
            <div class="rpg-bay-sill" aria-hidden="true"></div>
            <span class="rpg-hotspot-label">${weather.icon} ${esc(weather.name.replace('（盲盒限定）', ''))} · 点窗换天</span>
          </div>

          <div class="rpg-wall-hearth-spot rpg-scene-hotspot" data-rpg-act="open-modal" data-modal="weather" title="点击打开壁炉白噪音混音器">
            ${hearthMiniSvg}
            <span class="rpg-hotspot-label">${WhiteNoise.isPlaying() ? '🔊 白噪音中' : '🔥 炉火音效'}</span>
          </div>
          ${isRainWeather ? '<div class="rpg-window-rain-glow" aria-hidden="true"></div>' : ''}
          <div class="rpg-hearth-warm-glow" aria-hidden="true"></div>
        </section>

        <!-- 下半部：应用当前地板 + 避让大窗的家具网格 + 冷暖光影投射 -->
        <section class="rpg-cottage-floor-full ${floor.patternClass || 'fl-oak'} ${ui.decorating ? 'is-decorating-pad' : ''}" style="background-color:${floor.bg}">
          ${isRainWeather ? '<div class="rpg-floor-rain-light" aria-hidden="true"></div>' : ''}
          <div class="rpg-floor-hearth-light" aria-hidden="true"></div>
          <div class="rpg-room-grid ${ui.decorating ? 'is-decorating' : ''}" style="--house-cols:${tier.cols};--house-rows:${tier.rows}">
            ${cells.join('')}
            ${placedHtml}
          </div>
        </section>

        <!-- 入住小屋的当前等级二次元 Q 版主角（默认在观雨窗旁，点击切换 3 种姿态与位置） -->
        ${!ui.decorating ? `
          <div class="rpg-cottage-hero pose-${esc(curPose.id)}" data-rpg-act="cycle-hero-pose" title="点击切换姿态（窗边看雨 / 桌前研读 / 炉边小憩）">
            ${ui.showHeroPoseBubble ? `<div class="rpg-hero-pose-bubble">${esc(curPose.label)} · ${esc(curPose.bubble)}</div>` : ''}
            <div class="rpg-cottage-hero-shadow"></div>
            ${DATA.renderHeroSvg(derived.lvInfo.tier)}
            <span class="rpg-cottage-pose-tag">${esc(curPose.label)}</span>
          </div>
          <!-- 极其猫 4 态透明立绘 + 伪 Live2D 呼吸/眨眼/粒子 -->
          <div class="rpg-room-hajimi" data-rpg-act="open-modal" data-modal="hajimi" data-subtab="eval" title="点击与极其猫互动、投喂小鱼干或自定义立绘">
            ${particleHtml}
            <div class="rpg-hajimi-float-bubble">${esc(state.hajimi.lastLine)}</div>
            ${renderJiqimaoVisual(hajimiMood, 'is-stage')}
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
            <input id="rpgFocusNote" type="text" placeholder="本轮专注小目标（可选）">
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
        ['subjects', '📚 学科进度'],
        ['fitness',  '💪 体魄训练'],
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
              <select id="rpgWrongSubj" style="width:88px;flex:0 0 auto">${(host?.getSubjects?.() || ['高数', '财经', '英语', '综合']).map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
              <input id="rpgWrongTitle" type="text" placeholder="录入卡壳题型或待攻克难点…">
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
      title = '🗺️ 副本换怪 · 主线目标 & 技能进阶树';
      const st = ui.modalSubTab || 'daily';
      tabsHtml = [
        ['daily', '🐾 每日怪 & 阶段挑战'],
        ['ch1',   '👑 第一章主线'],
        ['ch2',   '🌟 技能树 & 第二章']
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');

      if (st === 'daily') {
        const tk = todayKey(), sat = isSaturday();
        let dmHtml = '';
        if (sat) {
          dmHtml = `<div class="rpg-card" style="background:var(--rpg-emerald-wash);border-color:var(--rpg-emerald)"><b>🌿 周六休整结界 · 安心放空</b><div class="small mt-4">法定全休日绝不刷新日常英语怪，放心去晒太阳或到小屋歇息吧！</div></div>`;
        } else {
          const dm = state.dailyMonsters[tk];
          const preset = DATA.DAILY_ENGLISH_MONSTERS.find(x => x.id === dm?.presetId) || DATA.DAILY_ENGLISH_MONSTERS[0];
          const slainTx = state.txLedger[`daily:slay:${tk}`];
          const isSlain = !!(slainTx && !slainTx.revoked) || (derived.damageMap[dm?.id] || 0) >= (dm?.maxHp || 60);
          const remHp = isSlain ? 0 : Math.max(0, (dm?.maxHp || 60) - (derived.damageMap[dm?.id] || 0));
          dmHtml = `<div class="rpg-card"><div class="row-spread" style="flex-wrap:wrap;gap:8px"><div><b>今日英语小怪 · ${esc(dm?.name || preset.name)}</b><div class="rpg-sub">${esc(preset.hint)}</div></div><div class="flex-gap-sm"><button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${esc(dm?.id || '')}">🎯 设为舞台目标</button>${isSlain ? `<button class="btn sm soft" type="button" data-rpg-act="undo-tx" data-tx-id="daily:slay:${tk}">撤销</button>` : `<button class="btn sm primary" type="button" data-rpg-act="slay-daily">⚔️ 斩杀领奖</button>`}</div></div><div class="rpg-bar coral mt-8"><i style="width:${Math.round(remHp / (dm?.maxHp || 60) * 100)}%"></i></div></div>`;
        }
        bodyHtml = `${dmHtml}<div class="rpg-sec-head mt-12"><h4>📘 阶段挑战怪</h4><span class="rpg-sub">点击「锁定」即刻切换至原野舞台右侧</span></div><div class="rpg-boss-grid">${DATA.TERM_MONSTERS_PRESETS.length ? DATA.TERM_MONSTERS_PRESETS.map(tm => {
          const slainTx = state.txLedger[`term:slay:${tm.id}`];
          const cleared = !!(slainTx && !slainTx.revoked) || (derived.damageMap[tm.id] || 0) >= tm.maxHp;
          const remHp = cleared ? 0 : Math.max(0, tm.maxHp - (derived.damageMap[tm.id] || 0));
          return `<div class="rpg-boss-item ${state.lockedTargetId === tm.id ? 'is-locked-target' : ''} ${cleared ? 'is-cleared' : ''}"><div class="row-spread"><b>${esc(tm.name)}</b><span class="rpg-chip ${cleared ? 'emerald' : ''}">${cleared ? '已通关 ✓' : `HP ${remHp}/${tm.maxHp}`}</span></div><div class="rpg-sub mt-4">${esc(tm.note)}</div><div class="rpg-bar mt-6"><i style="width:${Math.round(remHp / tm.maxHp * 100)}%"></i></div><div class="row-spread mt-8"><button class="btn sm ghost" type="button" data-rpg-act="lock-target" data-target-id="${tm.id}">🎯 锁定出战</button>${slainTx && !slainTx.revoked ? `<button class="btn sm soft" type="button" data-rpg-act="undo-tx" data-tx-id="term:slay:${tm.id}">撤销</button>` : (!cleared ? `<button class="btn sm primary" type="button" data-rpg-act="slay-term" data-term-id="${tm.id}">⚔️ 斩杀</button>` : '')}</div></div>`;
        }).join('') : '<div class="rpg-sub">暂无阶段挑战预设（导入专属档案后解锁，也可前往「第一章」添加自定义 Boss）。</div>'}</div>`;
      } else if (st === 'ch1') {
        const tri = getTransferScores(derived);
        const trinityBoss = DATA.BOSS_PRESETS.find(b => b.mechanic === 'transfer_trinity');
        const ch01 = [...DATA.BOSS_PRESETS.filter(b => (b.chapter === 0 || b.chapter === 1) && b.mechanic !== 'transfer_trinity'), ...state.customBosses.filter(b => b.chapter !== 2)];
        const trinityHtml = trinityBoss ? `
          <div class="rpg-card" style="border-color:var(--rpg-emerald)">
            <div class="row-spread" style="flex-wrap:wrap;gap:6px">
              <div><b>👑 ${esc(trinityBoss.name)}（${esc(trinityBoss.dateLabel || '')}）</b><div class="rpg-sub">当前估算 <b>${tri.totalCurrent}</b> / 500 · 目标总分 <b>${tri.totalTarget}</b></div></div>
              <button class="btn sm ${state.lockedTargetId === trinityBoss.id ? 'primary' : 'soft'}" type="button" data-rpg-act="lock-target" data-target-id="${esc(trinityBoss.id)}">🎯 锁定大魔王</button>
            </div>
            <div class="rpg-trinity-track-wrap">
              <div class="rpg-gold-line"><span class="rpg-gold-line-tag">✨ ${trinityBoss.goldLine || 450} 金线</span></div>
              <div class="rpg-trinity-track">
                <div class="rpg-seg-math" style="width:${(tri.curMath / 500 * 100).toFixed(2)}%"></div>
                <div class="rpg-seg-fin" style="width:${(tri.curFin / 500 * 100).toFixed(2)}%"></div>
                <div class="rpg-seg-en" style="width:${(tri.curEn / 500 * 100).toFixed(2)}%"></div>
              </div>
            </div>
            <div class="rpg-cores-grid">
              <div class="rpg-core-box"><b>📐 ${esc(trinityBoss.cores?.math?.label || '核心 A')} (150)</b><div class="rpg-core-inputs"><div><label>目标</label><input type="number" min="0" max="150" value="${tri.tMath}" data-rpg-target-core="math"></div><div><label>模考校准</label><input type="number" min="0" max="150" placeholder="${tri.curMath}" value="${esc(state.transferMockOverrides.math)}" data-rpg-mock-core="math"></div></div></div>
              <div class="rpg-core-box"><b>📜 ${esc(trinityBoss.cores?.finance?.label || '核心 B')} (230)</b><div class="rpg-core-inputs"><div><label>目标</label><input type="number" min="0" max="230" value="${tri.tFin}" data-rpg-target-core="finance"></div><div><label>模考校准</label><input type="number" min="0" max="230" placeholder="${tri.curFin}" value="${esc(state.transferMockOverrides.finance)}" data-rpg-mock-core="finance"></div></div></div>
              <div class="rpg-core-box"><b>🪶 ${esc(trinityBoss.cores?.english?.label || '核心 C')} (120)</b><div class="rpg-en-dual-pills"><span class="rpg-chip">原始 ${derived.bestCet4Raw || '待刷'}</span><span class="rpg-chip emerald">折算 ${derived.bestCet4Converted || tri.curEn}</span></div><div class="rpg-core-inputs"><div><label>目标原始分</label><input type="number" min="0" max="710" value="${tri.tEnRaw}" data-rpg-target-core="englishRaw"></div><div><label>目标折算</label><input type="number" min="0" max="120" step="0.5" value="${tri.tEn}" data-rpg-target-core="english"></div></div></div>
            </div>
          </div>` : '';
        bodyHtml = `
          ${trinityHtml}
          <div class="rpg-sec-head mt-12"><h4>⚔️ 第一章主线 & 自定义 Boss</h4><button class="btn sm soft" type="button" data-rpg-act="toggle-boss-form">+ 自定义 Boss</button></div>
          ${ui.customBossFormOpen ? `<div class="rpg-card mb-10"><div class="timer-grid"><input id="rpgNewBossName" type="text" placeholder="Boss 名称"><input id="rpgNewBossDate" type="text" placeholder="节点如 2027.11"><select id="rpgNewBossChap"><option value="1">第一章</option><option value="2">第二章</option></select><button class="btn sm primary" type="button" data-rpg-act="create-custom-boss">添加</button></div></div>` : ''}
          <div class="rpg-boss-grid">${ch01.length ? ch01.map(b => renderBossCard(b, derived)).join('') : '<div class="rpg-sub">暂无预设 Boss，可点击右上角「+ 自定义 Boss」添加或导入专属档案。</div>'}</div>`;
      } else {
        const ch2 = [...DATA.BOSS_PRESETS.filter(b => b.chapter === 2), ...state.customBosses.filter(b => b.chapter === 2)];
        bodyHtml = `
          <div class="rpg-card">
            <div class="rpg-sec-head"><h4>🌟 发光技能进阶树</h4></div>
            <div class="rpg-skill-tree">${DATA.SKILL_TREE_LINES.length ? DATA.SKILL_TREE_LINES.map(line => `<div class="rpg-tree-row"><span class="rpg-tree-title" style="color:${line.color}">${esc(line.title)}</span>${line.nodes.map((n, idx) => {
              const pb = DATA.BOSS_PRESETS.find(x => x.id === n.id), pt = DATA.TERM_MONSTERS_PRESETS.find(x => x.id === n.id);
              const lit = pb ? isBossCleared(pb, derived) : (pt ? (!!(state.txLedger[`term:slay:${pt.id}`] && !state.txLedger[`term:slay:${pt.id}`].revoked) || (derived.damageMap[pt.id] || 0) >= pt.maxHp) : false);
              return `${idx > 0 ? '<span class="rpg-sub">→</span>' : ''}<span class="rpg-tree-node ${lit ? 'lit' : ''}"><b>${lit ? '✨ ' : ''}${esc(n.label)}</b><small class="rpg-sub">${esc(n.sub)}</small></span>`;
            }).join('')}</div>`).join('') : '<div class="rpg-sub">导入专属档案后解锁完整技能成长线。</div>'}</div>
            <div class="rpg-stele-box" data-rpg-act="touch-stele">🪨 <b>${esc(DATA.FOCUS_STELE_TEXT)}</b> <span class="rpg-sub">（点击读铭文）</span></div>
          </div>
          <div class="rpg-card rpg-mist-wrap ${state.settings.chapter2Unlocked ? '' : 'is-misty'}">
            <div class="rpg-sec-head"><h4>🌫️ 第二章（远期进阶迷雾）</h4><button class="btn sm ghost" type="button" data-rpg-act="toggle-chap2">${state.settings.chapter2Unlocked ? '收归迷雾' : '🔓 手动预览解锁'}</button></div>
            <div class="rpg-boss-grid">${ch2.map(b => renderBossCard(b, derived)).join('')}</div>
          </div>`;
      }
    } else if (m === 'bag') {
      title = '🎒 法器图鉴 · 12阶建模 / 盲盒 / 流水';
      sizeCls = 'lg';
      const st = ui.modalSubTab || 'artifacts';
      tabsHtml = [
        ['artifacts', '📿 随身法器 (3)'],
        ['titles',    '🏅 称号图鉴 · 建模预览'],
        ['blindbox',  `🎁 灵感盲盒 (${derived.availableBlindDraws})`],
        ['ledger',    '↩ 撤销与流水账本']
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');

      if (st === 'artifacts') {
        const activeArt = DATA.ARTIFACTS_DEFAULT.find(a => a.slot === state.activeArtifactSlot) || DATA.ARTIFACTS_DEFAULT[0];
        const customNm = state.artifactNames[activeArt.slot] || activeArt.defaultName;
        bodyHtml = `
          <div class="rpg-artifact-grid is-three">
            ${DATA.ARTIFACTS_DEFAULT.map(a => `<button type="button" class="rpg-artifact-slot ${state.activeArtifactSlot === a.slot ? 'active' : ''}" data-rpg-act="select-artifact" data-slot="${a.slot}"><span class="rpg-artifact-ico">${a.svg}</span><span class="rpg-artifact-info"><small>${esc(a.slotLabel)}</small><b>${esc(state.artifactNames[a.slot] || a.defaultName)}</b></span></button>`).join('')}
          </div>
          <div class="rpg-card mt-10">
            <div class="row-spread"><b>${esc(customNm)}</b><button class="btn sm ghost" type="button" data-rpg-act="rename-artifact" data-slot="${activeArt.slot}">自定义改名</button></div>
            <div class="small mt-4" style="color:var(--rpg-emerald);font-weight:600">被动：${esc(activeArt.passiveTitle)}</div>
            <div class="rpg-sub mt-4">${esc(activeArt.passiveDesc)}</div>
          </div>
          <div class="rpg-card mt-10">
            <div class="row-spread" style="flex-wrap:wrap;gap:8px">
              <b>📊 当前角色状态 · Lv.${derived.lvInfo.level} ${esc(derived.lvInfo.title)}</b>
              <span class="rpg-sub">HP ${derived.hp}/${derived.maxHp}${derived.shieldToday ? ` (+${derived.shieldToday}护盾)` : ''} · EXP ${derived.lvInfo.curExp}/${derived.lvInfo.nextNeed}</span>
            </div>
            <div class="rpg-detail-bars mt-8">
              <div class="rpg-detail-bar-row">
                <span>HP 生命</span>
                <div class="rpg-bar hp ${derived.shieldToday > 0 ? 'has-shield' : ''}"><i style="width:${safePct(derived.hp, derived.maxHp, 4)}%"></i></div>
                <b>${derived.hp}/${derived.maxHp}</b>
              </div>
              <div class="rpg-detail-bar-row">
                <span>EXP 经验</span>
                <div class="rpg-bar gold"><i style="width:${safePct(derived.lvInfo.curExp, derived.lvInfo.nextNeed, 4)}%"></i></div>
                <b>${derived.lvInfo.curExp}/${derived.lvInfo.nextNeed}</b>
              </div>
            </div>
          </div>
          <div class="rpg-card mt-10">
            <div class="row-spread" style="flex-wrap:wrap;gap:8px">
              <div>
                <b>🏅 当前称号：Lv.${derived.lvInfo.level} · ${esc(derived.lvInfo.title)}</b>
                <div class="rpg-sub mt-4">${esc(derived.lvInfo.outfitNote)}</div>
              </div>
              <button class="btn sm primary" type="button" data-rpg-act="modal-subtab" data-subtab="titles">✨ 打开 12 阶建模预览台</button>
            </div>
          </div>`;
      } else if (st === 'titles') {
        const previewTier = ui.previewTier || derived.lvInfo.tier;
        const previewObj = DATA.LEVEL_TITLES.find(t => t.tier === previewTier) || DATA.LEVEL_TITLES[0];
        const isEquipped = previewObj.tier === derived.lvInfo.tier;
        const isUnlocked = derived.lvInfo.level >= previewObj.minLv;
        const statusText = isEquipped ? '当前已装备' : (isUnlocked ? '已解锁 · 预览中' : `预览中 · Lv.${previewObj.minLv} 解锁`);
        const stageThemeCls = previewObj.tier >= 12 ? 'is-divine-stage' : previewObj.tier >= 8 ? 'is-high-stage' : previewObj.tier >= 4 ? 'is-mid-stage' : '';
        bodyHtml = `
          <div class="rpg-title-gallery">
            <div class="rpg-title-list" role="listbox" aria-label="12阶称号列表">
              ${DATA.LEVEL_TITLES.map(t => {
                const cur = t.tier === derived.lvInfo.tier;
                const unl = derived.lvInfo.level >= t.minLv;
                const sel = t.tier === previewObj.tier;
                return `
                  <button type="button" class="rpg-title-item ${sel ? 'is-selected' : ''} ${cur ? 'is-current' : ''} ${unl ? 'is-unlocked' : 'is-locked'} ${t.tier === 12 ? 'is-apex' : ''}" data-rpg-act="preview-title-tier" data-tier="${t.tier}" role="option" aria-selected="${sel ? 'true' : 'false'}">
                    <span class="rpg-title-lv">Lv.${t.minLv}${t.tier === 12 ? '+' : ''}</span>
                    <span class="rpg-title-name">${esc(t.title)}</span>
                    <span class="rpg-title-state">${cur ? '已装备' : (unl ? '✓' : '🔒')}</span>
                  </button>`;
              }).join('')}
            </div>
            <div class="rpg-model-showcase ${stageThemeCls}">
              <div class="rpg-showcase-head">
                <span class="rpg-chip ${previewObj.tier === 12 ? 'gold' : 'emerald'}">第 ${previewObj.tier} 阶 · Lv.${previewObj.minLv}${previewObj.tier === 12 ? '+' : ''}</span>
                <span class="rpg-showcase-badge ${isEquipped ? 'is-equipped' : 'is-preview'}">${esc(statusText)}</span>
              </div>
              <div class="rpg-showcase-stage">
                ${DATA.renderHeroSvg(previewObj.tier)}
              </div>
              <div class="rpg-showcase-info">
                <h4 class="rpg-showcase-title">${esc(previewObj.title)}</h4>
                <div class="rpg-showcase-weapon">${esc(previewObj.weaponName)}</div>
                <p class="rpg-showcase-note">${esc(previewObj.outfitNote)}</p>
                <p class="rpg-showcase-quote">「${esc(previewObj.desc)}」</p>
              </div>
            </div>
          </div>`;
      } else if (st === 'blindbox') {
        bodyHtml = `
          <div class="rpg-card">
            <div class="row-spread"><b>🎁 灵感盲盒池</b><span class="rpg-chip gold">可抽 ${derived.availableBlindDraws} 次</span></div>
            <div class="rpg-sub mt-4">每完成 1 次 45 分钟深潜专注，或连续 3 天有学习/健身记录，自动获赠 1 次开启机会！奖池涵盖限定窗外天气、稀有小屋家具、大量喵币与精选小鱼干。</div>
            <button class="btn sm primary mt-10" type="button" data-rpg-act="draw-blindbox">🎁 开启灵感盲盒 (-1次)</button>
          </div>
          <div class="rpg-card">
            <div class="rpg-sec-head"><h4>✨ 盲盒奖池一览</h4></div>
            <div class="rpg-pool-grid">
              ${DATA.BLIND_BOX_POOL.map(p => {
                const owned = p.kind === 'weather'
                  ? state.weather.unlocked.includes(p.targetId)
                  : p.kind === 'furniture'
                    ? (state.house.ownedCounts[p.targetId] > 0)
                    : false;
                return `<div class="rpg-pool-item ${owned ? 'is-owned' : ''}"><b>${esc(p.title)}</b><span class="rpg-sub">${owned ? '已收录 ✓' : (p.kind === 'currency' ? '常驻丰厚奖励' : '稀有掉落')}</span></div>`;
              }).join('')}
            </div>
          </div>
          ${state.blindBox.drawHistory.length ? `
            <div class="rpg-card">
              <div class="rpg-sec-head"><h4>📜 近期开启记录</h4></div>
              ${state.blindBox.drawHistory.slice(0, 8).map(h => `<div class="rpg-tx-row"><b>🎁 ${esc(h.title)}</b><span class="rpg-sub">${esc(String(h.at || '').slice(0, 10))}</span></div>`).join('')}
            </div>` : ''}`;
      } else {
        const recentTxs = state.txOrder.map(id => state.txLedger[id]).filter(tx => tx && !tx.revoked).slice(0, 15);
        bodyHtml = `<div class="rpg-card"><div class="rpg-sec-head"><h4>📜 最近结算流水（防重复发奖 · 精准回滚）</h4></div>${recentTxs.length ? recentTxs.map(tx => `<div class="rpg-tx-row"><div><b>${esc(tx.label)}</b><span class="rpg-sub"> · ${tx.deltas.exp ? (tx.deltas.exp > 0 ? '+' : '') + tx.deltas.exp + ' EXP ' : ''}${tx.deltas.coins ? (tx.deltas.coins > 0 ? '+' : '') + tx.deltas.coins + ' 喵币 ' : ''}${tx.deltas.fish ? (tx.deltas.fish > 0 ? '+' : '') + tx.deltas.fish + ' 鱼干' : ''}</span></div><button class="btn sm danger" type="button" data-rpg-act="undo-tx" data-tx-id="${esc(tx.txId)}">↩ 撤销</button></div>`).join('') : '<div class="rpg-sub">暂无流水记录。</div>'}</div>`;
      }
    } else if (m === 'tavern') {
      title = '🍵 小酒馆';
      sizeCls = 'sm';
      const tk = todayKey();
      const postedCount = (state.tavernAccounts || []).filter(acc => {
        const tx = state.txLedger[`tavern:post:${acc.id}:${tk}`];
        return !!(tx && !tx.revoked);
      }).length;
      const accountsCardHtml = `
        <div class="rpg-card">
          <div class="row-spread">
            <b>🖼️ 6 个贴图账号</b>
            <span class="rpg-chip emerald">今日已发 ${postedCount}/6</span>
          </div>
          <div class="rpg-account-grid mt-10">
            ${(state.tavernAccounts || []).map(acc => {
              const postTxId = `tavern:post:${acc.id}:${tk}`;
              const tx = state.txLedger[postTxId];
              const done = !!(tx && !tx.revoked);
              return `
                <div class="rpg-account-slot ${done ? 'is-done' : ''}">
                  <button type="button" class="rpg-account-name-btn" data-rpg-act="rename-tavern-account" data-acc-id="${esc(acc.id)}" title="点击修改账号昵称">
                    <span>${esc(acc.name)}</span><small>✎</small>
                  </button>
                  <div class="rpg-account-act">
                    ${done
                      ? `<span class="rpg-chip emerald">已发 ✓</span><button class="btn sm ghost" type="button" data-rpg-act="undo-tx" data-tx-id="${esc(postTxId)}">↩ 撤销</button>`
                      : `<button class="btn sm primary" type="button" data-rpg-act="post-tavern-account" data-acc-id="${esc(acc.id)}">发图文</button>`}
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
      const allTavern = [...DATA.TAVERN_SIDE_QUESTS_DEFAULT, ...state.customSideQuests.map(q => ({ id: q.id, title: q.title, desc: '自定义支线', custom: true, actions: [{ id: 'do', label: '打卡领喵币', coins: q.coins || 20, fish: q.fish || 0, grit: q.grit || 0 }] }))];
      bodyHtml = `${accountsCardHtml}${allTavern.map(q => `<div class="rpg-card"><div class="row-spread"><b>${esc(q.title)}</b>${q.custom ? `<button class="x" type="button" data-rpg-act="del-side-quest" data-sq-id="${esc(q.id)}">×</button>` : ''}</div><div class="rpg-sub mt-4">${esc(q.desc)}</div><div class="flex-gap-sm mt-8" style="flex-wrap:wrap">${q.actions.map(act => `<button class="btn sm soft" type="button" data-rpg-act="do-side-quest" data-sq-title="${esc(q.title + ' · ' + act.label)}" data-coins="${act.coins}" data-fish="${act.fish}" data-grit="${act.grit}">${esc(act.label)} (${act.coins ? `+${act.coins}喵币` : ''}${act.fish ? ` +${act.fish}鱼干` : ''}${act.grit ? ' +愈挫愈勇' : ''})</button>`).join('')}</div></div>`).join('')}<div class="composer-row mt-10"><input id="rpgCustomSqTitle" type="text" placeholder="自定义新增支线…"><button class="btn sm ghost" type="button" data-rpg-act="add-side-quest">+ 新增</button></div>`;
    } else if (m === 'hajimi') {
      title = '🐱 极其猫 · 小屋陪伴伙伴';
      const st = ui.modalSubTab || 'eval';
      const hajimiMood = resolveHajimiMood();
      tabsHtml = [
        ['eval', '✨ 汇报今日所学 · 评经验'],
        ['chat', `💬 随笔聊天 (${state.hajimi.chatLogs.length})`]
      ].map(([k, lb]) => `<button type="button" class="btn sm ${st === k ? 'primary' : 'ghost'}" data-rpg-act="modal-subtab" data-subtab="${k}">${lb}</button>`).join('');

      const npcTop = `
        <div class="rpg-npc-hero mb-10">
          <div class="rpg-npc-ava-box">${renderJiqimaoVisual(hajimiMood, 'is-modal')}</div>
          <div style="min-width:0;flex:1">
            <div class="row-spread"><b>极其猫</b><span class="rpg-chip emerald">♥ 亲密度 ${derived.intimacy}</span></div>
            <div class="small mt-4">「${esc(state.hajimi.lastLine)}」</div>
            <div class="flex-gap-sm mt-8" style="flex-wrap:wrap">
              <button class="btn sm soft" type="button" data-rpg-act="pat-hajimi">🐾 摸摸头</button>
              <button class="btn sm primary" type="button" data-rpg-act="feed-hajimi">🐟 喂小鱼干 (-1 · 剩${derived.fish})</button>
            </div>
            <div class="rpg-mood-pills">${[['idle', '日常待机'], ['focus', '专注听雨'], ['happy', '开心贴贴'], ['cheer', '欢呼庆祝']].map(([md, lb]) => `<button type="button" class="rpg-mood-btn ${hajimiMood === md ? 'active' : ''}" data-rpg-act="preview-mood" data-mood="${md}">${lb}</button>`).join('')}</div>
            <div class="rpg-sprite-custom-row mt-8">
              <span class="rpg-sub">立绘替换：</span>
              ${[['idle', '待机'], ['focus', '专注'], ['happy', '开心'], ['cheer', '欢呼']].map(([md, lb]) => {
                const hasCustom = !!(state.hajimi?.customSprites?.[md]);
                return `<span class="rpg-sprite-chip">
                  <button type="button" class="btn sm ghost" data-rpg-act="upload-sprite" data-mood="${md}">🖼️ ${lb}</button>
                  ${hasCustom ? `<button type="button" class="btn sm ghost" data-rpg-act="reset-sprite" data-mood="${md}" title="恢复默认 ${lb} 立绘">↺</button>` : ''}
                </span>`;
              }).join('')}
              <input type="file" id="rpgSpriteUploadInput" accept="image/png,image/jpeg,image/webp" hidden>
            </div>
          </div>
        </div>`;

      if (st === 'eval') {
        bodyHtml = `${npcTop}<div class="rpg-card"><div class="row-spread mb-4"><b class="small">📝 汇报今日所学 → 请小猫评经验</b><label class="small inline-check-label"><input type="checkbox" id="rpgLocalAiChk" ${state.settings.localAiOnly ? 'checked' : ''}> 本地省钱模式</label></div><textarea id="rpgAiReportInput" class="textarea-compact" placeholder="例如：今天啃完了高数洛必达两道例题，还背了25分钟四级词汇…"></textarea><div class="composer-row mt-6"><input id="rpgAiMinInput" type="number" min="1" max="300" placeholder="约几分钟(可选)" style="width:124px;flex:0 1 124px"><button class="btn sm primary" type="button" ${ui.aiEvalBusy ? 'disabled' : ''} data-rpg-act="run-ai-eval">${ui.aiEvalBusy ? '小猫拨算盘中…' : '✨ 请小猫评经验'}</button><button class="btn sm ghost" type="button" data-rpg-act="open-ai-cfg">AI设置</button></div>${ui.pendingAiEval ? `<div class="rpg-eval-confirm"><b>🐾 小猫评估单（${ui.pendingAiEval.mode === 'api' ? 'AI省流' : '本地零耗'} · ${esc(ui.pendingAiEval.subject)}）</b><div class="small mt-4">「${esc(ui.pendingAiEval.comment)}」</div><div class="flex-gap-sm mt-6" style="flex-wrap:wrap"><span class="rpg-chip emerald">+${ui.pendingAiEval.exp} EXP</span><span class="rpg-chip gold">+${ui.pendingAiEval.coins} 喵币</span>${ui.pendingAiEval.fish ? `<span class="rpg-chip">+${ui.pendingAiEval.fish} 🐟</span>` : ''}<span class="rpg-chip">⚔️ 伤害 ${ui.pendingAiEval.damage}</span></div><div class="flex-gap-sm mt-8"><button class="btn sm primary" type="button" data-rpg-act="confirm-ai-eval">🐾 开心收下</button><button class="btn sm ghost" type="button" data-rpg-act="cancel-ai-eval">取消</button></div></div>` : ''}</div>`;
      } else {
        bodyHtml = `${npcTop}<div class="rpg-card"><div class="composer-row mb-8"><input id="rpgQuickChatInput" type="text" placeholder="跟小猫分享此刻的小确幸或随笔…"><button class="btn sm primary" type="button" data-rpg-act="send-hajimi-chat">发送</button></div>${state.hajimi.chatLogs.length ? state.hajimi.chatLogs.map(log => `<div class="rpg-tx-row" style="flex-direction:column;align-items:flex-start"><div><b>我：</b>${esc(log.userText)}</div><div class="rpg-sub"><b>小猫：</b>${esc(log.catReply)}</div><button class="btn sm ghost mt-4" type="button" data-rpg-act="append-reflect" data-log-id="${esc(log.id)}">${log.appendedToReflect ? '✓ 已追加到每日三问' : '📌 一键追加到今日「每日三问/随笔」'}</button></div>`).join('') : '<div class="rpg-sub">还没有聊天记录喵～</div>'}</div>`;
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
        bodyHtml = DATA.TROPHY_REGISTRY.length ? `<div class="rpg-trophy-grid">${DATA.TROPHY_REGISTRY.map(tr => {
          const boss = DATA.BOSS_PRESETS.find(b => b.id === tr.bossId);
          const unlocked = tr.defaultUnlocked || (boss && isBossCleared(boss, derived));
          const extra = tr.id === 'trophy-cet4' && derived.cet4Stars > 0 ? ` (${'★'.repeat(derived.cet4Stars)})` : '';
          return `<div class="rpg-trophy-card ${unlocked ? 'unlocked' : ''}"><div style="font-size:24px">${tr.badge}</div><b>${tr.slot}号位 · ${esc(tr.title)}${extra}</b><div class="rpg-sub mt-4">${unlocked ? '已荣耀点亮 ✓' : '通关对应 Boss 解锁'}</div></div>`;
        }).join('')}</div>` : '<div class="rpg-card"><div class="rpg-sub">暂无荣誉徽章预设，导入专属档案后即可点亮对应战利品墙。</div></div>';
      } else {
        bodyHtml = `${state.house.keepsakes.map(ks => `<div class="rpg-card"><div class="row-spread"><b>${esc(ks.title)}</b><div class="flex-gap-sm"><span class="rpg-sub">${esc(ks.date)}</span><button class="x" type="button" data-rpg-act="del-keepsake" data-ks-id="${esc(ks.id)}">×</button></div></div><div class="small mt-4">${esc(ks.story)}</div></div>`).join('')}<div class="rpg-card"><div class="grid-2"><input id="rpgKsTitle" type="text" placeholder="纪念物名称"><input id="rpgKsDate" type="date" value="${todayKey()}"><textarea id="rpgKsStory" class="full textarea-compact" placeholder="写下这件物品的故事存档…"></textarea></div><div class="sync-actions sync-actions-end mt-8"><button class="btn sm primary" type="button" data-rpg-act="add-keepsake">存入展示柜</button></div></div>`;
      }
    } else if (m === 'shop') {
      title = `🛒 小屋家具小铺（🪙 ${derived.coins} 喵币 · 🐟 ${derived.fish} 鱼干）`;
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
          e.preventDefault();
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
          if (item?.interactiveType === 'keepsake') { Sfx.playClick(); openSubModal('keepsake', 'cabinet'); }
          else if (['fireplace', 'audio', 'wind'].includes(item?.interactiveType)) { Sfx.playClick(); openSubModal('weather'); }
          else if (item?.interactiveType === 'hajimi') { Sfx.playClick(); openSubModal('hajimi', 'eval'); }
        }
        return;
      }

      const actEl = e.target.closest('[data-rpg-act]');
      if (!actEl) return;
      const act = actEl.dataset.rpgAct;

      switch (act) {
        case 'open-modal':
          Sfx.playClick();
          openSubModal(actEl.dataset.modal, actEl.dataset.subtab || '');
          break;
        case 'close-submodal':
          Sfx.playSoftBack();
          closeSubModal();
          break;
        case 'modal-subtab':
          Sfx.playClick();
          ui.modalSubTab = actEl.dataset.subtab || '';
          render();
          break;
        case 'preview-title-tier':
          Sfx.playClick();
          ui.previewTier = clamp(Number(actEl.dataset.tier) || 1, 1, 12);
          render();
          break;
        case 'go-scene':
          Sfx.playClick();
          state.settings.activeScene = actEl.dataset.scene === 'cottage' ? 'cottage' : 'hall';
          ui.activeModal = '';
          ui.decorating = false;
          saveState();
          render();
          break;
        case 'toggle-sound':
          state.settings.soundEnabled = !(state.settings.soundEnabled !== false);
          Sfx.setEnabled(state.settings.soundEnabled);
          WhiteNoise.setMuted(!state.settings.soundEnabled);
          if (state.settings.soundEnabled) Sfx.playClick();
          saveState();
          render();
          host?.toast(state.settings.soundEnabled ? '🔊 音效已开启（交互音效与小屋白噪音可用）' : '🔇 已静音：交互音效与小屋白噪音已关闭', true);
          break;
        case 'toggle-motion':
          Sfx.playClick();
          state.settings.eyeCareMode = !state.settings.eyeCareMode;
          saveState();
          render();
          host?.toast(state.settings.eyeCareMode ? '⏸ 已开启简洁静态模式（关闭界面微动效）' : '✨ 已恢复流畅视觉微动效', true);
          break;
        case 'switch-classic':
          Sfx.playClick();
          state.settings.viewMode = 'classic';
          ui.activeModal = '';
          if (WhiteNoise.isPlaying() && !host?.getLS()?.studyTimer?.active) WhiteNoise.stop();
          saveState();
          syncModalHeader();
          host?.refreshHostViews();
          break;
        case 'close-modal':
          Sfx.playSoftBack();
          ui.activeModal = '';
          if (WhiteNoise.isPlaying() && !host?.getLS()?.studyTimer?.active) WhiteNoise.stop();
          document.getElementById('learningModal')?.classList.remove('show');
          break;
        case 'orbit-artifact':
          Sfx.playClick();
          state.activeArtifactSlot = actEl.dataset.slot;
          saveState();
          openSubModal('bag', 'artifacts');
          break;
        case 'undo-tx':
          Sfx.playSoftBack();
          if (revokeTx(actEl.dataset.txId)) host?.toast('↩ 已精准回滚对应的经验、货币与伤害', true);
          break;
        case 'select-artifact':
          Sfx.playClick();
          state.activeArtifactSlot = actEl.dataset.slot;
          saveState(); render();
          break;
        case 'rename-artifact': {
          Sfx.playClick();
          const slot = actEl.dataset.slot;
          const next = prompt('为这件随身法器自定义名称：', state.artifactNames[slot] || '');
          if (next && next.trim()) { state.artifactNames[slot] = next.trim(); saveState(); render(); }
          break;
        }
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
          Sfx.playClick();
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
          Sfx.playClick();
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
          ui.activeModal = ''; // 开始专注即自动收回弹窗，直奔舞台
          saveState();
          Sfx.playClick();
          host?.startRpgFocus(subj, state.selectedFocusMode, targetId, note);
          if (state.settings.autoNoiseOnFocus && state.settings.soundEnabled !== false) WhiteNoise.start(state.settings.noiseVolumes);
          render();
          break;
        }
        case 'toggle-pause-focus': {
          Sfx.playClick();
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
          if (aNow) host?.toast(aNow.phase === 'focus' ? '▶ 继续挥笔专注！' : '⏸ 已暂停计时，稍事休整', true);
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
            Sfx.playSoftBack();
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
          Sfx.playClick();
          ui.unitDrawer = ui.unitDrawer === actEl.dataset.kind ? '' : actEl.dataset.kind;
          render();
          break;
        case 'close-unit-drawer':
          Sfx.playSoftBack();
          ui.unitDrawer = '';
          render();
          break;
        case 'quick-en':
          logEnglishMinutes(Number(actEl.dataset.min) || 15, '快捷累计');
          break;
        case 'custom-en': {
          Sfx.playClick();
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
            Sfx.playClick();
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
          state.hajimi.lastLine = `重磅喜报！成功通关「${b.name}」，小猫举绿旗为你喝彩喵🚩！`;
          saveState();
          host?.toast(`🏆 荣耀通关「${b.name}」！`, true);
          render();
          break;
        }
        case 'toggle-boss-form':
          Sfx.playClick();
          ui.customBossFormOpen = !ui.customBossFormOpen;
          render();
          break;
        case 'create-custom-boss': {
          const name = document.getElementById('rpgNewBossName')?.value?.trim();
          const dateLabel = document.getElementById('rpgNewBossDate')?.value?.trim() || '自定义节点';
          const chap = Number(document.getElementById('rpgNewBossChap')?.value) === 2 ? 2 : 1;
          if (!name) { host?.toast('请填写 Boss 名称'); return; }
          Sfx.playClick();
          state.customBosses.push({ id: 'cboss-' + uid(), custom: true, chapter: chap, name, dateLabel, subject: '综合', maxHp: 360, reward: { exp: 100, coins: 50, fish: 2 }, desc: '自定义进阶目标' });
          ui.customBossFormOpen = false;
          saveState(); render();
          host?.toast('已添加自定义 Boss', true);
          break;
        }
        case 'del-custom-boss':
          Sfx.playSoftBack();
          state.customBosses = state.customBosses.filter(x => x.id !== actEl.dataset.bossId);
          saveState(); render();
          break;
        case 'toggle-chap2':
          Sfx.playClick();
          state.settings.chapter2Unlocked = !state.settings.chapter2Unlocked;
          saveState(); render();
          break;
        case 'touch-stele':
          Sfx.playClick();
          host?.toast(DATA.FOCUS_STELE_NOTE, true);
          break;
        case 'rename-tavern-account': {
          Sfx.playClick();
          const acc = (state.tavernAccounts || []).find(x => x.id === actEl.dataset.accId);
          if (!acc) return;
          const nextNm = prompt('修改贴图账号昵称：', acc.name);
          if (nextNm && nextNm.trim()) {
            acc.name = nextNm.trim().slice(0, 20);
            saveState();
            render();
          }
          break;
        }
        case 'post-tavern-account': {
          const acc = (state.tavernAccounts || []).find(x => x.id === actEl.dataset.accId);
          if (!acc) return;
          const tk = todayKey();
          const postTxId = `tavern:post:${acc.id}:${tk}`;
          const res = recordTx({
            txId: postTxId,
            type: 'side_quest',
            label: `贴图账号 · ${acc.name} 发图文`,
            subject: '支线',
            deltas: { exp: 0, coins: 40, fish: 1, grit: 0 },
            meta: { accountId: acc.id, accountName: acc.name }
          });
          if (res.applied) {
            queueDopamineFx(`🖼️ ${acc.name} 发图文 · +40 喵币 +1 🐟`);
            host?.toast(`🖼️ 「${acc.name}」发图文打卡成功！+40 喵币 +1 鱼干`, true);
          } else {
            host?.toast(`「${acc.name}」今日已打卡发图文`);
          }
          render();
          break;
        }
        case 'do-side-quest': {
          const title = actEl.dataset.sqTitle || '小酒馆支线';
          const coins = Number(actEl.dataset.coins) || 0, fish = Number(actEl.dataset.fish) || 0, grit = Number(actEl.dataset.grit) || 0;
          recordTx({ txId: `tavern:${uid()}`, type: 'side_quest', label: `小酒馆 · ${title}`, subject: '支线', deltas: { exp: 0, coins, fish, grit } });
          queueDopamineFx(`🍵 ${coins ? `+${coins} 喵币 ` : ''}${fish ? `+${fish} 🐟` : ''}`);
          host?.toast(`🍵 ${title} 打卡成功！`, true);
          render();
          break;
        }
        case 'add-side-quest': {
          const t = document.getElementById('rpgCustomSqTitle')?.value?.trim();
          if (!t) return;
          Sfx.playClick();
          state.customSideQuests.push({ id: 'sq-' + uid(), title: t, coins: 20, fish: 1, grit: 0 });
          saveState(); render();
          break;
        }
        case 'del-side-quest':
          Sfx.playSoftBack();
          state.customSideQuests = state.customSideQuests.filter(x => x.id !== actEl.dataset.sqId);
          saveState(); render();
          break;
        case 'toggle-decorate':
          Sfx.playClick();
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
          if (d.coins < nextT.priceCoins) { Sfx.playSoftBack(); host?.toast(`喵币不足：扩建需 ${nextT.priceCoins} 喵币（当前 ${d.coins}）`); return; }
          recordTx({ txId: `house:upgrade:t${nextT.tier}:${uid()}`, type: 'house_upgrade', label: `买房扩建 · ${nextT.name}`, subject: '小屋', deltas: { coins: -nextT.priceCoins }, meta: { prevTier: curTier.tier, nextTier: nextT.tier } }, true);
          state.house.tier = nextT.tier;
          ui.hajimiMoodOverride = 'victory';
          state.hajimi.lastLine = pickHajimiQuote('buyFurniture');
          queueDopamineFx(`🏠 乔迁之喜：${nextT.name}！`, true);
          Sfx.playLevelUp();
          ui.activeModal = '';
          saveState();
          host?.toast(`🏠 乔迁之喜！已扩建至「${nextT.name}」，家具 100% 保留！`, true);
          render();
          break;
        }
        case 'pick-place-item':
          Sfx.playClick();
          ui.placingItemId = ui.placingItemId === actEl.dataset.itemId ? '' : actEl.dataset.itemId;
          ui.selectedPlacedUid = ''; ui.movingPlacedUid = '';
          render();
          break;
        case 'start-move-placed':
          Sfx.playClick();
          ui.movingPlacedUid = ui.selectedPlacedUid;
          render();
          break;
        case 'flip-placed': {
          Sfx.playClick();
          const p = state.house.placed.find(x => x.uid === ui.selectedPlacedUid);
          if (p) { p.flipX = !p.flipX; saveState(); render(); }
          break;
        }
        case 'store-placed':
          Sfx.playSoftBack();
          state.house.placed = state.house.placed.filter(x => x.uid !== ui.selectedPlacedUid);
          ui.selectedPlacedUid = ''; ui.movingPlacedUid = '';
          saveState(); render();
          break;
        case 'shop-cat':
          Sfx.playClick();
          ui.selectedShopCat = actEl.dataset.cat;
          render();
          break;
        case 'apply-hard-style': {
          Sfx.playClick();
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
          if (d.coins < (item.priceCoins || 0) || d.fish < (item.priceFish || 0)) { Sfx.playSoftBack(); host?.toast('喵币或小鱼干不足，再去攒一点吧～'); return; }
          recordTx({ txId: `shop:buy:${item.id}:${uid()}`, type: 'shop_buy', label: `小屋置办 · ${item.name}`, subject: '小屋', deltas: { coins: -(item.priceCoins || 0), fish: -(item.priceFish || 0) }, meta: { itemId: item.id } }, true);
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
          Sfx.playCoin();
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
          Sfx.playClick();
          state.house.keepsakes.unshift({ id: 'ks-' + uid(), title, date, story });
          saveState(); render();
          host?.toast('📿 已珍藏进展示柜存档簿', true);
          break;
        }
        case 'del-keepsake':
          Sfx.playSoftBack();
          state.house.keepsakes = state.house.keepsakes.filter(x => x.id !== actEl.dataset.ksId);
          saveState(); render();
          break;
        case 'cycle-hero-pose': {
          Sfx.playClick();
          const poses = DATA.HERO_INDOOR_POSES || [];
          ui.heroPoseIdx = (ui.heroPoseIdx + 1) % Math.max(1, poses.length);
          ui.showHeroPoseBubble = true;
          clearTimeout(ui.heroPoseBubbleTimer);
          ui.heroPoseBubbleTimer = setTimeout(() => {
            ui.showHeroPoseBubble = false;
            render();
          }, 2800);
          render();
          break;
        }
        case 'upload-sprite': {
          Sfx.playClick();
          const inp = document.getElementById('rpgSpriteUploadInput');
          if (inp) {
            inp.dataset.targetMood = actEl.dataset.mood || 'idle';
            inp.value = '';
            inp.click();
          }
          break;
        }
        case 'reset-sprite': {
          Sfx.playSoftBack();
          const md = actEl.dataset.mood || 'idle';
          if (state.hajimi?.customSprites) delete state.hajimi.customSprites[md];
          JiqimaoSprites.invalidate(md);
          saveState();
          render();
          host?.toast('↺ 已恢复默认极其猫立绘', true);
          break;
        }
        case 'pat-hajimi':
          Sfx.playClick();
          state.hajimi.lastLine = pickHajimiQuote('context');
          triggerTransientMood('happy', 2800, 'hearts');
          saveState(); render();
          break;
        case 'preview-mood':
          Sfx.playClick();
          triggerTransientMood(actEl.dataset.mood || 'idle', 4000, actEl.dataset.mood === 'happy' ? 'hearts' : actEl.dataset.mood === 'cheer' ? 'stars' : '');
          if (actEl.dataset.mood === 'focus') state.hajimi.lastLine = pickHajimiQuote('rain');
          else if (actEl.dataset.mood === 'cheer') state.hajimi.lastLine = pickHajimiQuote('focusEnd');
          else state.hajimi.lastLine = pickHajimiQuote('context');
          saveState(); render();
          break;
        case 'feed-hajimi': {
          if (getDerived().fish < 1) { Sfx.playSoftBack(); host?.toast('小鱼干吃光啦，专注或打怪即可掉落🐟'); return; }
          recordTx({ txId: `hajimi:feed:${uid()}`, type: 'feed_cat', label: '投喂极其猫小鱼干', subject: '小屋', deltas: { fish: -1, intimacy: 5 } }, true);
          Sfx.playCoin();
          triggerTransientMood('happy', 2800, 'hearts');
          state.hajimi.lastLine = pickHajimiQuote('feed');
          saveState(); render();
          break;
        }
        case 'send-hajimi-chat': {
          const txt = document.getElementById('rpgQuickChatInput')?.value?.trim();
          if (!txt) return;
          Sfx.playClick();
          const reply = pickHajimiQuote('context');
          state.hajimi.lastLine = reply;
          state.hajimi.chatLogs.unshift({ id: 'chat-' + uid(), at: new Date().toISOString(), dateKey: todayKey(), userText: txt, catReply: reply, appendedToReflect: false });
          saveState(); render();
          break;
        }
        case 'append-reflect': {
          Sfx.playClick();
          const log = state.hajimi.chatLogs.find(x => x.id === actEl.dataset.logId);
          if (!log || !host) return;
          host.appendToDailyReflection(log.userText);
          log.appendedToReflect = true;
          saveState(); render();
          host.toast('📌 已追加到今日「每日三问 · 值得记住的小事」', true);
          break;
        }
        case 'run-ai-eval':
          Sfx.playClick();
          evaluateReportWithHajimi(document.getElementById('rpgAiReportInput')?.value || '', document.getElementById('rpgAiMinInput')?.value || '');
          break;
        case 'confirm-ai-eval':
          confirmPendingAiEval();
          break;
        case 'cancel-ai-eval':
          Sfx.playSoftBack();
          ui.pendingAiEval = null;
          render();
          break;
        case 'open-ai-cfg':
          Sfx.playClick();
          host?.openAiModal();
          break;
        case 'toggle-noise':
          if (state.settings.soundEnabled === false) { host?.toast('当前处于静音状态，请先点顶栏 🔇 开启音效'); return; }
          Sfx.playClick();
          WhiteNoise.toggle(state.settings.noiseVolumes);
          render();
          break;
        case 'set-weather': {
          Sfx.playClick();
          const nextW = actEl.dataset.weather;
          state.weather.current = nextW;
          if (nextW === 'drizzle' || nextW === 'storm') {
            state.hajimi.lastLine = pickHajimiQuote('rain');
            if (state.settings.soundEnabled !== false) {
              if ((Number(state.settings.noiseVolumes?.rain) || 0) === 0) {
                state.settings.noiseVolumes.rain = 55;
                WhiteNoise.setVolumes(state.settings.noiseVolumes);
              }
              if (!WhiteNoise.isPlaying()) WhiteNoise.start(state.settings.noiseVolumes);
            }
          } else if (nextW === 'snow') {
            state.hajimi.lastLine = pickHajimiQuote('snow');
          }
          saveState(); render();
          break;
        }
        case 'draw-blindbox':
          drawBlindBox();
          break;
      }
    });

    root.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'rpgSpriteUploadInput' && t.files && t.files[0]) {
        const md = t.dataset.targetMood || 'idle';
        JiqimaoSprites.compressUploadFile(t.files[0], cleanUrl => {
          if (!state.hajimi.customSprites) state.hajimi.customSprites = {};
          state.hajimi.customSprites[md] = cleanUrl;
          JiqimaoSprites.invalidate(md);
          saveState();
          render();
          host?.toast(`🖼️ 已更新「${md}」状态立绘（已自动去除白底）`, true);
        });
        return;
      }
      if (t.id === 'rpgAutoNoiseChk') { state.settings.autoNoiseOnFocus = t.checked; saveState(); return; }
      if (t.id === 'rpgLocalAiChk') { state.settings.localAiOnly = t.checked; saveState(); return; }
      if (t.id === 'rpgWallSelect') { state.house.wallpaperId = t.value; saveState(); render(); return; }
      if (t.id === 'rpgFloorSelect') { state.house.floorId = t.value; saveState(); render(); return; }
      if (t.dataset.rpgUnit) { host?.markUnitFromRpg(t.dataset.rpgUnit, t.dataset.unitId, t.checked); return; }
      if (t.dataset.rpgDriver) {
        const subId = t.dataset.rpgDriver;
        const sub = DATA.BOSS_PRESETS.find(b => b.id === 'boss-driver-c2')?.subItems?.find(s => s.id === subId);
        const bossTitle = DATA.BOSS_PRESETS.find(b => b.id === 'boss-driver-c2')?.name || '阶段目标';
        state.driverSubChecks[subId] = t.checked;
        const txId = `driver:c2:${subId}`;
        if (t.checked && sub) {
          recordTx({ txId, type: 'driver_sub', label: `${bossTitle} · 通过${sub.label}`, subject: '综合', deltas: { exp: sub.exp, coins: sub.coins, fish: sub.fish, damages: [{ targetId: 'boss-driver-c2', amount: 100 }] }, meta: { subId } });
          host?.toast(`✅ ${sub.label}打卡完成！`, true);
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
        const val = clamp(t.value, 0, 100);
        state.settings.noiseVolumes[ch] = val;
        WhiteNoise.setVolumes(state.settings.noiseVolumes);
        if (val > 0 && state.settings.soundEnabled !== false && !WhiteNoise.isPlaying()) {
          WhiteNoise.start(state.settings.noiseVolumes);
        }
        const label = t.nextElementSibling;
        if (label) label.textContent = `${val}%`;
        saveState();
      }
    });
  }

  /* ===== 对外模块接口（100% 保持兼容） ===== */
  global.SuiwindRPG = {
    init(hostBridge, rawRpgState, LS) {
      host = hostBridge;
      state = normalizeRpgState(rawRpgState);
      Sfx.setEnabled(state.settings.soundEnabled !== false);
      WhiteNoise.setMuted(state.settings.soundEnabled === false);
      WhiteNoise.setVolumes(state.settings.noiseVolumes);
      reconcileWithLegacyLS(LS);
      bindDomEvents();
      syncModalHeader();
    },
    getState: () => state,
    loadSnapshotState(rawRpgState, LS) {
      state = normalizeRpgState(rawRpgState);
      Sfx.setEnabled(state.settings.soundEnabled !== false);
      WhiteNoise.setMuted(state.settings.soundEnabled === false);
      WhiteNoise.setVolumes(state.settings.noiseVolumes);
      reconcileWithLegacyLS(LS);
      syncModalHeader();
      render();
    },
    reloadData(LS) {
      state = normalizeRpgState(state);
      if (LS) reconcileWithLegacyLS(LS);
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
    hasStudyActivityOn(dateKey) { return Object.values(state.txLedger).some(tx => tx && !tx.revoked && tx.dateKey === dateKey && ['focus', 'en_log', 'daily_monster', 'wrong_monster', 'fitness', 'ai_eval', 'term_slay', 'boss_clear'].includes(tx.type)); },
    completionsSummaryOn(dateKey) { return Object.values(state.txLedger).filter(tx => tx && !tx.revoked && tx.dateKey === dateKey && ['focus', 'en_log', 'daily_monster', 'wrong_monster', 'fitness', 'ai_eval', 'term_slay', 'boss_clear'].includes(tx.type)).map(tx => tx.label); },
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
