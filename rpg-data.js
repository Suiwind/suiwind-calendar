/* 苏伊温德日历 · 此间纪元：绿老头简笔画 RPG 冒险学园（静态注册表与手绘 SVG 美术库 V2）
 * 模块化数据清单：
 *   - LEVEL_TITLES (12阶称号) / renderHeroSvg (主角三阶段手绘SVG)
 *   - ARTIFACTS_DEFAULT (4槽现实法器) / FITNESS_MODES / DAILY_ENGLISH_MONSTERS
 *   - TERM_MONSTERS_PRESETS (期末6科) / BOSS_PRESETS (全阶段Boss) / SKILL_TREE_LINES
 *   - HOUSE_TIERS (5阶房产层次) / WALLPAPER_STYLES (5款) / FLOOR_STYLES (4款)
 *   - SHOP_GROUPS (6大商店分类) / SHOP_CATALOG (46款手绘简笔画SVG：含44款常规+2款盲盒稀有)
 *   - WEATHER_PRESETS & renderWeatherWindowSvg (6种拱形/落地窗手绘动态天气)
 *   - renderHajimiSvg (5套可爱动作态) & HAJIMI_QUOTES (10情境 51条机灵暖心语录)
 */
(function (global) {
  'use strict';

  /* ===== 1. 主角 12 阶成长称号（Lv.1 起） ===== */
  const LEVEL_TITLES = [
    { minLv: 1,  id: 'lv-01', title: '草稿纸见习生',         stage: 1, weaponName: '短铅笔',             desc: '一张草稿纸、一支短铅笔，此间纪元由此启程。' },
    { minLv: 5,  id: 'lv-05', title: '绿叶拾荒学徒',         stage: 1, weaponName: '短铅笔',             desc: '把零碎时间拾进书包，绿意已在页角发芽。' },
    { minLv: 10, id: 'lv-10', title: '借贷平衡新手',         stage: 1, weaponName: '短铅笔',             desc: '有借必有贷，借贷必相等，心神亦如账目清朗。' },
    { minLv: 16, id: 'lv-16', title: '破卷轻骑兵',           stage: 2, weaponName: '钢笔长剑',           desc: '短铅笔化作钢笔长剑，笔锋所至皆成坦途。' },
    { minLv: 23, id: 'lv-23', title: '高数解构者',           stage: 2, weaponName: '钢笔长剑',           desc: '极限、导数与二重积分在草稿纸上秩序井然。' },
    { minLv: 31, id: 'lv-31', title: '审计初阶术士',         stage: 2, weaponName: '钢笔长剑',           desc: '会计、财管与经济学三环扣合，账表自带洞察。' },
    { minLv: 41, id: 'lv-41', title: '四级刷分猎手',         stage: 3, weaponName: '审计法杖 + 墨绿披风', desc: '披上墨绿披风、执起审计法杖，稳步刷新折算高分。' },
    { minLv: 51, id: 'lv-51', title: '财经铁壁守护者',       stage: 3, weaponName: '审计法杖 + 墨绿披风', desc: '230 分财经壁垒稳扎稳打，理论与技能双核护体。' },
    { minLv: 63, id: 'lv-63', title: '450分破壁人',          stage: 3, weaponName: '审计法杖 + 墨绿披风', desc: '目光越过南审录取金线，每一笔积累都算数。' },
    { minLv: 75, id: 'lv-75', title: '南审见习大魔导',       stage: 3, weaponName: '审计法杖 + 墨绿披风', desc: '老山脚下与秦淮河畔的灯火，正向你招手。' },
    { minLv: 86, id: 'lv-86', title: '注会税务双修尊者',     stage: 3, weaponName: '审计法杖 + 墨绿披风', desc: '穿过本科迷雾，向专业主义的更高山脊迈进。' },
    { minLv: 96, id: 'lv-96', title: '明写春诗·传奇绿老头', stage: 3, weaponName: '审计法杖 + 墨绿披风', desc: '生命如暗室，不妨我明写春诗。' }
  ];

  /* ===== 2. 简笔画绿老头主角三阶段手绘 SVG ===== */
  function renderHeroSvg(stage) {
    const cape = stage >= 3 ? `
      <path d="M46 56 C28 66, 20 92, 24 114 C34 110, 44 112, 52 108" fill="#1D4D3A" fill-opacity="0.88" stroke="#18221D" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M74 56 C88 68, 94 92, 90 112 C82 108, 74 110, 68 106" fill="#14382A" fill-opacity="0.78" stroke="#18221D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : '';

    let weapon = '';
    if (stage <= 1) {
      weapon = `
        <g class="rpg-hero-weapon">
          <path d="M84 82 L106 54 L112 60 L90 88 Z" fill="#E4C37A" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/>
          <path d="M106 54 L114 48 L112 60 Z" fill="#F5EBD6" stroke="#18221D" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M111 50 L114 48 L113 52 Z" fill="#18221D"/>
          <rect x="80" y="84" width="8" height="6" rx="1.5" transform="rotate(-38 80 84)" fill="#C96A5B" stroke="#18221D" stroke-width="1.8"/>
        </g>`;
    } else if (stage === 2) {
      weapon = `
        <g class="rpg-hero-weapon">
          <path d="M84 86 L112 36" stroke="#1D4D3A" stroke-width="5" stroke-linecap="round"/>
          <path d="M84 86 L112 36" stroke="#18221D" stroke-width="2" stroke-linecap="round"/>
          <path d="M108 43 L117 26 L114 46 Z" fill="#D9BE86" stroke="#18221D" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="113" cy="36" r="1.5" fill="#18221D"/>
          <path d="M77 78 L93 87" stroke="#B08A4A" stroke-width="3.2" stroke-linecap="round"/>
        </g>`;
    } else {
      weapon = `
        <g class="rpg-hero-weapon">
          <path d="M88 114 L106 32" stroke="#4A3828" stroke-width="3.4" stroke-linecap="round"/>
          <circle cx="108" cy="24" r="9" fill="#1E5B43" stroke="#18221D" stroke-width="2"/>
          <polygon points="108,17 113,24 108,31 103,24" fill="#A6E3C5" stroke="#18221D" stroke-width="1.4"/>
          <path d="M98 24 H101 M115 24 H118 M108 11 V14" stroke="#B08A4A" stroke-width="1.8" stroke-linecap="round"/>
        </g>`;
    }

    return `<svg class="rpg-hero-svg" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="简笔画绿老头主角">
      <ellipse cx="60" cy="118" rx="28" ry="5" fill="#1D4D3A" fill-opacity="0.14"/>
      ${cape}
      <path d="M36 36 C46 14, 62 10, 74 12 C70 22, 74 30, 84 36 Z" fill="#23533F" stroke="#18221D" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M30 37 Q60 32 88 37" stroke="#18221D" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M73 12 C77 5, 85 6, 86 12 C81 15, 76 14, 73 12 Z" fill="#63A97E" stroke="#18221D" stroke-width="1.6"/>
      <circle cx="60" cy="48" r="14" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2"/>
      <circle cx="54" cy="47" r="4" fill="#FFFFFF" stroke="#18221D" stroke-width="1.8"/>
      <circle cx="66" cy="47" r="4" fill="#FFFFFF" stroke="#18221D" stroke-width="1.8"/>
      <path d="M58 47 H62" stroke="#18221D" stroke-width="1.8"/>
      <circle cx="54" cy="47" r="1.2" fill="#18221D"/>
      <circle cx="66" cy="47" r="1.2" fill="#18221D"/>
      <path d="M46 54 C48 66, 55 72, 60 73 C65 72, 72 66, 74 54 C68 57, 64 56, 60 54 C56 56, 52 57, 46 54 Z" fill="#ECF2EE" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/>
      <path d="M48 66 L42 102 H78 L72 66 Z" fill="#2C5E49" stroke="#18221D" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M60 68 V102" stroke="#D9BE86" stroke-width="1.8" stroke-dasharray="3 3"/>
      <path d="M47 72 L34 86" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M73 72 L88 82" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M52 102 L50 116 M46 116 H54" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M68 102 L70 116 M66 116 H75" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/>
      ${weapon}
    </svg>`;
  }

  /* ===== 3. 四槽现实法器默认配置 ===== */
  const ARTIFACTS_DEFAULT = [
    {
      slot: 'wrist',
      slotLabel: '左手护腕',
      defaultName: '绿檀紫光檀南红手串（酒红线）',
      passiveTitle: '木火通明 · 稳心抗内耗',
      passiveDesc: '绿檀清香凝神，紫光檀沉稳压阵，酒红绳串起南红暖意。遇难题心浮气躁时盘捻两圈，即刻平复内耗。',
      interactive: 'inspect',
      svg: `<svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="14" stroke="#7A2323" stroke-width="2" stroke-dasharray="2 2"/><circle cx="24" cy="10" r="4" fill="#B83B2B" stroke="#18221D" stroke-width="1.6"/><circle cx="34" cy="14" r="3.6" fill="#3F5E43" stroke="#18221D" stroke-width="1.6"/><circle cx="38" cy="24" r="3.6" fill="#2A2321" stroke="#18221D" stroke-width="1.6"/><circle cx="34" cy="34" r="3.6" fill="#3F5E43" stroke="#18221D" stroke-width="1.6"/><circle cx="24" cy="38" r="3.8" fill="#2A2321" stroke="#18221D" stroke-width="1.6"/><circle cx="14" cy="34" r="3.6" fill="#3F5E43" stroke="#18221D" stroke-width="1.6"/><circle cx="10" cy="24" r="3.6" fill="#2A2321" stroke="#18221D" stroke-width="1.6"/><circle cx="14" cy="14" r="3.6" fill="#3F5E43" stroke="#18221D" stroke-width="1.6"/></svg>`
    },
    {
      slot: 'cup',
      slotLabel: '桌畔圣器',
      defaultName: '墨绿铜章玻璃杯',
      passiveTitle: '零元续蓝 · 点击顺手记喝水',
      passiveDesc: '温水入杯，铜章微亮。每次喝水都是零消费满蓝续航，点击「+1 杯」顺手记录今日饮水。',
      interactive: 'water',
      svg: `<svg viewBox="0 0 48 48" fill="none"><path d="M27 5 L25 14" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><path d="M27 5 L32 4" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><path d="M13 13 H33 L31 40 C31 41.4 29.8 42.2 28.2 42.2 H17.8 C16.2 42.2 15 41.4 15 40 L13 13 Z" fill="#1F513D" fill-opacity="0.86" stroke="#18221D" stroke-width="1.8"/><path d="M33 18 H37 C39 18 40 19.5 40 22 V26 C40 28.5 39 30 37 30 H32" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><circle cx="23" cy="27" r="5" fill="#D4AF63" stroke="#18221D" stroke-width="1.5"/><path d="M21 27 H25 M23 25 V29" stroke="#18221D" stroke-width="1.3"/></svg>`
    },
    {
      slot: 'phone',
      slotLabel: '随身魔导器',
      defaultName: '小米 15',
      passiveTitle: '长情陪伴 · 专注免打扰结界',
      passiveDesc: '平时是随身效率中枢，开启三档专注计时即展开静音结界，隔绝外界喧嚣。',
      interactive: 'inspect',
      svg: `<svg viewBox="0 0 48 48" fill="none"><rect x="14" y="7" width="20" height="34" rx="4" fill="#EDF2EE" stroke="#18221D" stroke-width="1.8"/><rect x="16.5" y="10" width="7" height="7" rx="1.8" fill="#2A3630" stroke="#18221D" stroke-width="1.3"/><path d="M21 37 H27" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><path d="M19 25 L22.5 28.5 L29.5 21.5" stroke="#1F513D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      slot: 'weapon',
      slotLabel: '右手主武',
      defaultName: '顺手主力战笔',
      passiveTitle: '草稿纸破甲 · 刷题手感加成',
      passiveDesc: '最顺手的那支笔就是最强神兵，沙沙落笔间将错题与焦虑一并划破。',
      interactive: 'inspect',
      svg: `<svg viewBox="0 0 48 48" fill="none"><path d="M12 36 L33 15 L37 19 L16 40 L10 42 L12 36 Z" fill="#2B5B46" stroke="#18221D" stroke-width="1.8" stroke-linejoin="round"/><path d="M29 19 L33 23" stroke="#D9BE86" stroke-width="1.8"/><path d="M33 15 L36 12 C37.2 10.8 39 10.8 40 12 C41 13 41 14.8 39.8 16 L37 19" fill="#D9BE86" stroke="#18221D" stroke-width="1.6"/></svg>`
    }
  ];

  /* ===== 4. 健身三档配置 ===== */
  const FITNESS_MODES = [
    { id: 'full',      label: '全量训练',   sub: '有氧 / 力量完整训练',       maxHp: 3, shield: 25, skillPt: 2, exp: 35, coins: 15, fish: 1, icon: '🏋️' },
    { id: 'low',       label: '低电量保底', sub: '平板支撑 / 拉伸微运动',     maxHp: 1, shield: 15, skillPt: 1, exp: 20, coins: 8,  fish: 1, icon: '🧘' },
    { id: 'baduanjin', label: '八段锦练习', sub: '联动期末体育 + 涨生命上限', maxHp: 2, shield: 20, skillPt: 1, exp: 28, coins: 12, fish: 1, linkedTermId: 'term-pe-baduanjin', linkedDamage: 40, icon: '☯️' }
  ];

  /* ===== 5. 每日英语小怪池（周一至周五、周日自动刷 1 只；周六绝不刷怪） ===== */
  const DAILY_ENGLISH_MONSTERS = [
    {
      id: 'en-ghost',
      name: '拼写小幽灵',
      maxHp: 60,
      hint: '默写高频核心词或背词 15 分钟即可轻松超度',
      reward: { exp: 26, coins: 12, fish: 1, spd: 1, enMin: 15 },
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 48 V28 C18 17 24 12 32 12 C40 12 46 17 46 28 V48 L41 44 L36 49 L32 44 L28 49 L23 44 Z" fill="#F4F1E6" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/><circle cx="27" cy="27" r="2.5" fill="#18221D"/><circle cx="37" cy="27" r="2.5" fill="#18221D"/><path d="M28 34 Q32 37 36 34" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><text x="32" y="21" text-anchor="middle" font-size="7" fill="#23533F" font-weight="700">A-Z</text></svg>`
    },
    {
      id: 'en-spider',
      name: '长难句蜘蛛',
      maxHp: 70,
      hint: '拆解两句四级阅读长难句主谓宾即可破网',
      reward: { exp: 30, coins: 14, fish: 1, spd: 1, enMin: 20 },
      svg: `<svg viewBox="0 0 64 64" fill="none"><line x1="32" y1="6" x2="32" y2="20" stroke="#18221D" stroke-width="1.6" stroke-dasharray="2 2"/><ellipse cx="32" cy="33" rx="13" ry="11" fill="#2F5946" stroke="#18221D" stroke-width="2"/><circle cx="28" cy="31" r="2.2" fill="#FAF6EC"/><circle cx="36" cy="31" r="2.2" fill="#FAF6EC"/><path d="M19 28 L10 22 M19 33 L9 33 M19 38 L11 44 M45 28 L54 22 M45 33 L55 33 M45 38 L53 44" stroke="#18221D" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    {
      id: 'en-radio',
      name: '听力收音机怪',
      maxHp: 65,
      hint: '精听一段短篇新闻或长对话即可关停杂音',
      reward: { exp: 28, coins: 13, fish: 1, spd: 1, enMin: 18 },
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M22 20 L38 10" stroke="#18221D" stroke-width="2" stroke-linecap="round"/><rect x="14" y="20" width="36" height="26" rx="5" fill="#E3DEC9" stroke="#18221D" stroke-width="2"/><circle cx="25" cy="33" r="6" fill="#23533F" stroke="#18221D" stroke-width="1.8"/><line x1="36" y1="28" x2="45" y2="28" stroke="#18221D" stroke-width="2"/><line x1="36" y1="33" x2="45" y2="33" stroke="#18221D" stroke-width="2"/><line x1="36" y1="38" x2="42" y2="38" stroke="#18221D" stroke-width="2"/></svg>`
    },
    {
      id: 'en-slime',
      name: '高频词根史莱姆',
      maxHp: 60,
      hint: '顺手复盘一组同根词，Q弹拿下经验值',
      reward: { exp: 25, coins: 12, fish: 1, spd: 1, enMin: 15 },
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 42 C14 25 22 16 32 16 C42 16 50 25 50 42 C50 47 44 49 32 49 C20 49 14 47 14 42 Z" fill="#76B58E" fill-opacity="0.78" stroke="#18221D" stroke-width="2"/><circle cx="26" cy="34" r="2.4" fill="#18221D"/><circle cx="38" cy="34" r="2.4" fill="#18221D"/><path d="M29 40 Q32 43 35 40" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/></svg>`
    },
    {
      id: 'en-owl',
      name: '完形夜枭仔',
      maxHp: 68,
      hint: '做一篇选词填空或阅读理解，点亮语感之眼',
      reward: { exp: 28, coins: 13, fish: 1, spd: 1, enMin: 18 },
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M20 20 L24 13 L28 19 H36 L40 13 L44 20 C47 26 47 42 42 48 H22 C17 42 17 26 20 20 Z" fill="#C9B382" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/><circle cx="27" cy="29" r="4.5" fill="#FAF6EC" stroke="#18221D" stroke-width="1.6"/><circle cx="37" cy="29" r="4.5" fill="#FAF6EC" stroke="#18221D" stroke-width="1.6"/><circle cx="27" cy="29" r="1.8" fill="#18221D"/><circle cx="37" cy="29" r="1.8" fill="#18221D"/><polygon points="32,32 29,36 35,36" fill="#B08A4A" stroke="#18221D" stroke-width="1.2"/></svg>`
    }
  ];

  /* ===== 6. 本学期期末 6 科怪 ===== */
  const TERM_MONSTERS_PRESETS = [
    { id: 'term-computer',     name: '计算机（期末）',   subject: '期末', maxHp: 160, reward: { exp: 45, coins: 22, fish: 1 }, note: '期末实操与理论考点梳理' },
    { id: 'term-accounting',   name: '基础会计（期末）', subject: '财经', maxHp: 240, reward: { exp: 60, coins: 28, fish: 2 }, linkedFinance: true, note: '联动财经综合：每完成 1 单元自动削血 15 点' },
    { id: 'term-finlaw',       name: '财经法（期末）',   subject: '期末', maxHp: 180, reward: { exp: 50, coins: 24, fish: 1 }, note: '票据、税法与会计职业道德考点' },
    { id: 'term-management',   name: '管理学（期末）',   subject: '期末', maxHp: 180, reward: { exp: 50, coins: 24, fish: 1 }, note: '计划、组织、领导、控制四大职能框架' },
    { id: 'term-maogai',       name: '毛概（期末）',     subject: '期末', maxHp: 160, reward: { exp: 45, coins: 22, fish: 1 }, note: '核心脉络与期末简答背诵' },
    { id: 'term-pe-baduanjin', name: '体育 · 八段锦',    subject: '健身', maxHp: 160, reward: { exp: 50, coins: 25, fish: 2 }, linkedBaduanjin: true, note: '打八段锦同步涨健身 Max HP 并自动削血 40 点' }
  ];

  /* ===== 7. 分阶段考证与升学 Boss 注册表 ===== */
  const BOSS_PRESETS = [
    {
      id: 'boss-ms-office-1',
      chapter: 0,
      name: '计算机一级 MS',
      dateLabel: '开局已通关',
      targetDate: '2026-09-01',
      subject: '综合',
      maxHp: 100,
      defaultCleared: true,
      trophyId: 'trophy-ms1',
      reward: { exp: 60, coins: 30, fish: 1 },
      desc: '开局自带荣耀通关战利品，铜盾已稳稳悬挂在小屋荣誉墙 1 号位！'
    },
    {
      id: 'boss-eng-level3',
      chapter: 1,
      name: '英语三级',
      dateLabel: '2026.12 前',
      targetDate: '2026-12-13',
      subject: '英语',
      maxHp: 300,
      trophyId: 'trophy-eng3',
      reward: { exp: 90, coins: 45, fish: 2 },
      desc: '大一前哨战，夯实基础语法与高频词汇手感。'
    },
    {
      id: 'boss-wps-2',
      chapter: 1,
      name: 'WPS 计算机二级',
      dateLabel: '2027.03',
      targetDate: '2027-03-27',
      subject: '综合',
      maxHp: 420,
      trophyId: 'trophy-wps2',
      reward: { exp: 120, coins: 60, fish: 2 },
      desc: '函数公式、长文档排版与演示文稿三连通关。'
    },
    {
      id: 'boss-junior-acc',
      chapter: 1,
      name: '初级会计职称',
      dateLabel: '2027.05',
      targetDate: '2027-05-15',
      subject: '财经',
      maxHp: 640,
      linkedFinance: true,
      trophyId: 'trophy-jr-acc',
      reward: { exp: 180, coins: 90, fish: 3 },
      desc: '初级会计实务 + 经济法基础，与专转本财经综合同源互哺！'
    },
    {
      id: 'boss-driver-c2',
      chapter: 1,
      name: '驾照 C2',
      dateLabel: '大一/大二暑假',
      targetDate: '2027-08-20',
      subject: '综合',
      maxHp: 400,
      mechanic: 'subchecks',
      subItems: [
        { id: 'k1', label: '科目一 · 交规理论', exp: 30, coins: 15, fish: 1 },
        { id: 'k2', label: '科目二 · 场地五项', exp: 45, coins: 25, fish: 1 },
        { id: 'k3', label: '科目三 · 道路驾驶', exp: 45, coins: 25, fish: 1 },
        { id: 'k4', label: '科目四 · 安全文明', exp: 35, coins: 20, fish: 1 }
      ],
      trophyId: 'trophy-c2',
      reward: { exp: 60, coins: 30, fish: 1 },
      desc: '暑假轻装拿下小绿本，四科独立打勾推进，零焦虑通关。'
    },
    {
      id: 'boss-cet4-tower',
      chapter: 1,
      name: 'CET-4 四连刷分塔',
      dateLabel: '2027.06 – 2028.12',
      targetDate: '2027-06-12',
      subject: '英语',
      maxHp: 710,
      mechanic: 'cet4_tower',
      sessions: [
        { id: '2027-06', label: '第一战 · 2027.06' },
        { id: '2027-12', label: '第二战 · 2027.12' },
        { id: '2028-06', label: '第三战 · 2028.06' },
        { id: '2028-12', label: '收官战 · 2028.12' }
      ],
      trophyId: 'trophy-cet4',
      reward: { exp: 160, coins: 80, fish: 3 },
      desc: '四场刷分机会，自动按「原始分 × 17%」折算专转本英语成绩，取历史最高分点亮星级奖杯！'
    },
    {
      id: 'boss-transfer-2029',
      chapter: 1,
      name: '江苏专转本考试（终极魔王）',
      dateLabel: '2029 年 3/4 月',
      targetDate: '2029-03-20',
      subject: '综合',
      maxHp: 500,
      mechanic: 'transfer_trinity',
      goldLine: 450,
      cores: {
        math:    { label: '高等数学', max: 150, defaultTarget: 140, subNote: '满分 150' },
        finance: { label: '财经综合', max: 230, defaultTarget: 212, subNote: '满分 230 = 理论 150 + 技能 80' },
        english: { label: '大学英语', max: 120, defaultTarget: 98,  defaultRawCet4: 577, ratio: 0.17, subNote: '满分 120（CET-4 原始分 × 17%）' }
      },
      trophyId: 'trophy-transfer',
      reward: { exp: 500, coins: 300, fish: 10 },
      desc: '第一章终极决战！500 分三核拼接，跨越 450 分发光「南审录取金线」！'
    },
    {
      id: 'boss-cet6',
      chapter: 2,
      name: 'CET-6 大学英语六级',
      dateLabel: '2029.12',
      targetDate: '2029-12-15',
      subject: '英语',
      maxHp: 710,
      reward: { exp: 200, coins: 100, fish: 3 },
      desc: '南审本科第一学期冬日进阶战。'
    },
    {
      id: 'boss-cpa-1',
      chapter: 2,
      name: 'CPA 首战（核心科目）',
      dateLabel: '2030.04 报 / 08 考',
      targetDate: '2030-08-22',
      subject: '财经',
      maxHp: 1200,
      reward: { exp: 320, coins: 160, fish: 5 },
      desc: '本科大三暑假首战注会专业阶段。'
    },
    {
      id: 'boss-cpa-2',
      chapter: 2,
      name: 'CPA 二战（攻坚收口）',
      dateLabel: '2031.04 报 / 08 考',
      targetDate: '2031-08-22',
      subject: '财经',
      maxHp: 1200,
      reward: { exp: 360, coins: 180, fish: 6 },
      desc: '毕业季注会二战乘胜追击。'
    },
    {
      id: 'boss-cta',
      chapter: 2,
      name: '税务师 CTA',
      dateLabel: '2031.05–07 报',
      targetDate: '2031-11-15',
      subject: '财经',
      maxHp: 900,
      reward: { exp: 280, coins: 140, fish: 4 },
      desc: '与注会税法/涉税实务高度协同的黄金双证。'
    }
  ];

  /* ===== 8. 发光技能进阶树三条成长线 & 专注结界彩蛋石碑 ===== */
  const SKILL_TREE_LINES = [
    {
      id: 'line-finance',
      title: '财会成长线',
      color: '#9A6A1C',
      nodes: [
        { id: 'term-accounting',    label: '基础会计',    sub: '本学期期末' },
        { id: 'boss-junior-acc',    label: '初级会计',    sub: '2027.05' },
        { id: 'boss-transfer-2029', label: '专转本财经',  sub: '230分双核', core: 'finance' },
        { id: 'boss-cpa-1',         label: 'CPA / 税务师', sub: '2030–2031 迷雾' }
      ]
    },
    {
      id: 'line-english',
      title: '英语成长线',
      color: '#23533F',
      nodes: [
        { id: 'boss-eng-level3',    label: '英语三级',    sub: '2026.12' },
        { id: 'boss-cet4-tower',    label: 'CET-4 刷分塔', sub: '原始分×17%' },
        { id: 'boss-transfer-2029', label: '专转本英语',  sub: '目标98/577', core: 'english' },
        { id: 'boss-cet6',          label: 'CET-6',       sub: '2029.12 迷雾' }
      ]
    },
    {
      id: 'line-math',
      title: '数理技能线',
      color: '#3B5E84',
      nodes: [
        { id: 'boss-ms-office-1',   label: '计算机一级MS', sub: '已通关常亮' },
        { id: 'boss-wps-2',         label: 'WPS二级 / 高数', sub: '48天基础队列' },
        { id: 'boss-transfer-2029', label: '专转本高数',   sub: '目标140/150', core: 'math' }
      ]
    }
  ];

  const FOCUS_STELE_TEXT = '专注结界：专科阶段勿碰 CDA/CPDA、ACCA、CMA';
  const FOCUS_STELE_NOTE = '贪多嚼不烂是考证大忌。2029.06 前一切精力聚焦江苏专转本 500 分主线与高性价比刚需节点，守住定力即是最高级的敏捷。';

  /* ===== 9. 课余小酒馆 · 灵感支线默认配置 ===== */
  const TAVERN_SIDE_QUESTS_DEFAULT = [
    {
      id: 'tavern-trivia',
      title: '日常冷知识铺',
      desc: '随手记录有趣冷知识与图文卡片，零压力攒买房喵币。',
      actions: [
        { id: 'save-topic', label: '存选题', coins: 15, fish: 0, grit: 0 },
        { id: 'post-card',  label: '发图文', coins: 40, fish: 1, grit: 0 }
      ]
    },
    {
      id: 'tavern-story',
      title: '短故事工坊',
      desc: '把脑海里的灵光写成段落，投稿或被拒复盘都值得奖励。',
      actions: [
        { id: 'push-text',     label: '推正文',         coins: 30, fish: 0, grit: 0 },
        { id: 'submit-review', label: '投稿与被拒复盘', coins: 0,  fish: 2, grit: 1 }
      ]
    },
    {
      id: 'tavern-infra',
      title: '绿老头数字基建',
      desc: '记清一笔锦账、整理错题夹或顺手打磨个人效率小工具。',
      actions: [
        { id: 'tidy-tool', label: '记清锦账或优化工具', coins: 20, fish: 0, grit: 0 }
      ]
    }
  ];

  /* ===== 10. 绿老头小屋 5 阶买房扩建户型（含建筑层次元信息） ===== */
  const HOUSE_TIERS = [
    { tier: 1, id: 'house-1', name: 'Lv1 温馨单人阁楼',       cols: 4,  rows: 4, terraceCols: 0, priceCoins: 0,    archStyle: 'loft',    windowType: 'arch-single', windowLabel: '阁楼拱形小窗',   desc: '斜顶木梁配拱形小窗，麻雀虽小五脏俱全的备考起点阁楼（4×4 网格，免费开局）。' },
    { tier: 2, id: 'house-2', name: 'Lv2 阳光一室一厅',       cols: 6,  rows: 5, terraceCols: 0, priceCoins: 180,  archStyle: 'sunlit',  windowType: 'arch-double', windowLabel: '南向双拱窗',     desc: '南向双拱窗洒满暖阳，放得下大书桌、懒人沙发与猫爬架（6×5 网格）。' },
    { tier: 3, id: 'house-3', name: 'Lv3 墨绿复古两居室',     cols: 8,  rows: 6, terraceCols: 0, priceCoins: 420,  archStyle: 'vintage', windowType: 'arch-double', windowLabel: '复古双拱雕花窗', desc: '墨绿护墙腰线与复古木格窗，书房与起居分区从容惬意（8×6 网格）。' },
    { tier: 4, id: 'house-4', name: 'Lv4 秦淮江景大平层',     cols: 10, rows: 6, terraceCols: 0, priceCoins: 780,  archStyle: 'river',   windowType: 'panoramic',   windowLabel: '秦淮全景落地窗', desc: '超宽弧顶落地窗远眺金陵晚霞与秦淮远山，视野豁然开朗（10×6 网格）。' },
    { tier: 5, id: 'house-5', name: 'Lv5 绿老头独栋花园洋房', cols: 12, rows: 7, terraceCols: 4, priceCoins: 1280, archStyle: 'villa',   windowType: 'panoramic',   windowLabel: '洋房落地观景窗', desc: '终极梦想居所：左侧 8×7 室内藏书厅 + 右侧 4×7 星空花园露台（12×7 网格）。' }
  ];

  /* ===== 11. 硬装风格：5 款壁纸 + 4 款地板（完整兼容旧 ID） ===== */
  const WALLPAPER_STYLES = [
    { id: 'wall-draft',   name: '手绘草稿纸白（默认）', bg: '#F7F3E7', patternClass: 'wp-draft',   darkWall: false, free: true,  shopId: 'shop-wall-draft' },
    { id: 'wall-emerald', name: '祖母绿护墙板',         bg: '#D5E5DB', patternClass: 'wp-emerald', darkWall: false, free: false, shopId: 'shop-wall-emerald' },
    { id: 'wall-linen',   name: '暖白原木奶油',         bg: '#F4ECE0', patternClass: 'wp-cream',   darkWall: false, free: false, shopId: 'shop-wall-linen' },
    { id: 'wall-brick',   name: '复古红砖',             bg: '#EEDAD0', patternClass: 'wp-brick',   darkWall: false, free: false, shopId: 'shop-wall-brick' },
    { id: 'wall-night',   name: '深夜静蓝',             bg: '#233447', patternClass: 'wp-night',   darkWall: true,  free: false, shopId: 'shop-wall-night' }
  ];

  const FLOOR_STYLES = [
    { id: 'floor-oak',     name: '原木拼接（默认）',   bg: '#EAE0CE', patternClass: 'fl-oak',     gridLine: 'rgba(92,70,44,0.16)', free: true,  shopId: 'shop-floor-oak' },
    { id: 'floor-walnut',  name: '人字纹木地板',       bg: '#DECDB6', patternClass: 'fl-herring', gridLine: 'rgba(68,48,30,0.20)', free: false, shopId: 'shop-floor-walnut' },
    { id: 'floor-checker', name: '复古绿白格纹砖',     bg: '#ECEFE8', patternClass: 'fl-checker', gridLine: 'rgba(30,82,61,0.18)', free: false, shopId: 'shop-floor-checker' },
    { id: 'floor-stone',   name: '暖灰微水泥',         bg: '#E3E4DF', patternClass: 'fl-cement',  gridLine: 'rgba(36,56,46,0.15)', free: false, shopId: 'shop-floor-stone' }
  ];

  /* ===== 12. 商店六大分类标签 ===== */
  const SHOP_GROUPS = [
    { id: 'all',     label: '全部' },
    { id: 'hard',    label: '🧱 硬装风格' },
    { id: 'large',   label: '🛋️ 大件家具' },
    { id: 'desk',    label: '☕ 书桌家电' },
    { id: 'plant',   label: '🌿 绿植灯饰' },
    { id: 'cat',     label: '🐱 哈基米用品' },
    { id: 'wallart', label: '🖼️ 收藏墙饰' }
  ];

  /* ===== 13. 绿老头买房装修小铺（46 款统一草稿纸手绘风 SVG：44 款常规 + 2 款盲盒稀有） ===== */
  const SHOP_CATALOG = [
    /* ---------- 一、硬装风格（壁纸×5 + 地板×4） ---------- */
    {
      id: 'shop-wall-draft',
      name: '壁纸 · 手绘草稿纸白',
      category: 'wallpaper',
      shopGroup: 'hard',
      styleTargetId: 'wall-draft',
      w: 1, h: 1, priceCoins: 0, priceFish: 0, starterOwned: 1,
      desc: '经典暖米色手绘草稿纸基底，自带细腻横向格线与清雅呼吸感。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#F7F3E7" stroke="#18221D" stroke-width="2"/><line x1="18" y1="10" x2="18" y2="54" stroke="#D18E7E" stroke-width="1.3"/><line x1="10" y1="22" x2="54" y2="22" stroke="#C5CEBF" stroke-width="1.2"/><line x1="10" y1="32" x2="54" y2="32" stroke="#C5CEBF" stroke-width="1.2"/><line x1="10" y1="42" x2="54" y2="42" stroke="#C5CEBF" stroke-width="1.2"/></svg>`
    },
    {
      id: 'shop-wall-emerald',
      name: '壁纸 · 祖母绿护墙板',
      category: 'wallpaper',
      shopGroup: 'hard',
      styleTargetId: 'wall-emerald',
      w: 1, h: 1, priceCoins: 65, priceFish: 0, starterOwned: 0,
      desc: '法式复古祖母绿护墙线框，沉静护眼，与日历高定视觉一脉相承。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#D5E5DB" stroke="#18221D" stroke-width="2"/><line x1="10" y1="32" x2="54" y2="32" stroke="#1E523D" stroke-width="2"/><rect x="15" y="36" width="14" height="13" rx="1.5" fill="#C2D9CB" stroke="#1E523D" stroke-width="1.5"/><rect x="35" y="36" width="14" height="13" rx="1.5" fill="#C2D9CB" stroke="#1E523D" stroke-width="1.5"/><path d="M16 18 H48" stroke="#6E9A7E" stroke-width="1.2" stroke-dasharray="3 3"/></svg>`
    },
    {
      id: 'shop-wall-linen',
      name: '壁纸 · 暖白原木奶油',
      category: 'wallpaper',
      shopGroup: 'hard',
      styleTargetId: 'wall-linen',
      w: 1, h: 1, priceCoins: 65, priceFish: 0, starterOwned: 0,
      desc: '温柔治愈的奶油暖白配原木竖向企口板，日光洒落时像烘烤吐司般温暖。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#F4ECE0" stroke="#18221D" stroke-width="2"/><rect x="10" y="36" width="44" height="18" fill="#E6D5BC" stroke="#18221D" stroke-width="1.6"/><line x1="21" y1="36" x2="21" y2="54" stroke="#B79870" stroke-width="1.4"/><line x1="32" y1="36" x2="32" y2="54" stroke="#B79870" stroke-width="1.4"/><line x1="43" y1="36" x2="43" y2="54" stroke="#B79870" stroke-width="1.4"/><circle cx="32" cy="23" r="5" fill="#FAF6EC" stroke="#C9B08A" stroke-width="1.4"/></svg>`
    },
    {
      id: 'shop-wall-brick',
      name: '壁纸 · 复古红砖',
      category: 'wallpaper',
      shopGroup: 'hard',
      styleTargetId: 'wall-brick',
      w: 1, h: 1, priceCoins: 75, priceFish: 0, starterOwned: 0,
      desc: '文艺老洋房手绘陶土红砖墙，搭配壁炉与绿植氛围感拉满。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#EEDAD0" stroke="#18221D" stroke-width="2"/><rect x="14" y="15" width="16" height="8" rx="1" fill="#C97E67" stroke="#18221D" stroke-width="1.4"/><rect x="33" y="15" width="17" height="8" rx="1" fill="#D59079" stroke="#18221D" stroke-width="1.4"/><rect x="22" y="27" width="18" height="8" rx="1" fill="#C97E67" stroke="#18221D" stroke-width="1.4"/><rect x="14" y="39" width="15" height="8" rx="1" fill="#D59079" stroke="#18221D" stroke-width="1.4"/><rect x="32" y="39" width="18" height="8" rx="1" fill="#BF715B" stroke="#18221D" stroke-width="1.4"/></svg>`
    },
    {
      id: 'shop-wall-night',
      name: '壁纸 · 深夜静蓝',
      category: 'wallpaper',
      shopGroup: 'hard',
      styleTargetId: 'wall-night',
      w: 1, h: 1, priceCoins: 80, priceFish: 0, starterOwned: 0,
      desc: '深邃静谧的午夜书房蓝，伴随暖黄台灯开启沉浸夜读模式。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#233447" stroke="#18221D" stroke-width="2"/><path d="M36 18 A8 8 0 1 0 46 28 A6 6 0 1 1 36 18 Z" fill="#F0CF7B" stroke="#18221D" stroke-width="1.3"/><circle cx="22" cy="24" r="1.6" fill="#FAF6EC"/><circle cx="26" cy="40" r="1.4" fill="#A6E3C5"/><circle cx="44" cy="42" r="1.6" fill="#F0CF7B"/><line x1="10" y1="36" x2="54" y2="36" stroke="#3E5670" stroke-width="1.4"/></svg>`
    },
    {
      id: 'shop-floor-oak',
      name: '地板 · 原木拼接',
      category: 'floor',
      shopGroup: 'hard',
      styleTargetId: 'floor-oak',
      w: 1, h: 1, priceCoins: 0, priceFish: 0, starterOwned: 1,
      desc: '温润自然的基础原木长条拼接地板，百搭清爽。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#EAE0CE" stroke="#18221D" stroke-width="2"/><line x1="10" y1="25" x2="54" y2="25" stroke="#9B7E58" stroke-width="1.5"/><line x1="10" y1="40" x2="54" y2="40" stroke="#9B7E58" stroke-width="1.5"/><line x1="28" y1="10" x2="28" y2="25" stroke="#9B7E58" stroke-width="1.5"/><line x1="40" y1="25" x2="40" y2="40" stroke="#9B7E58" stroke-width="1.5"/><line x1="24" y1="40" x2="24" y2="54" stroke="#9B7E58" stroke-width="1.5"/></svg>`
    },
    {
      id: 'shop-floor-walnut',
      name: '地板 · 人字纹木地板',
      category: 'floor',
      shopGroup: 'hard',
      styleTargetId: 'floor-walnut',
      w: 1, h: 1, priceCoins: 70, priceFish: 0, starterOwned: 0,
      desc: '经典法式胡桃木人字纹拼花，自带书香老洋房质感。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#DECDB6" stroke="#18221D" stroke-width="2"/><path d="M14 24 L26 15 L38 24 L50 15" stroke="#7A5736" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 36 L26 27 L38 36 L50 27" stroke="#7A5736" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 48 L26 39 L38 48 L50 39" stroke="#7A5736" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: 'shop-floor-checker',
      name: '地板 · 复古绿白格纹砖',
      category: 'floor',
      shopGroup: 'hard',
      styleTargetId: 'floor-checker',
      w: 1, h: 1, priceCoins: 75, priceFish: 0, starterOwned: 0,
      desc: '祖母绿与奶白相间的复古方格瓷砖，像南京民国咖啡馆一角。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#F4F4EE" stroke="#18221D" stroke-width="2"/><rect x="10" y="10" width="14.6" height="14.6" fill="#2A5F49" fill-opacity="0.72"/><rect x="39.3" y="10" width="14.6" height="14.6" fill="#2A5F49" fill-opacity="0.72"/><rect x="24.6" y="24.6" width="14.6" height="14.6" fill="#2A5F49" fill-opacity="0.72"/><rect x="10" y="39.3" width="14.6" height="14.6" fill="#2A5F49" fill-opacity="0.72"/><rect x="39.3" y="39.3" width="14.6" height="14.6" fill="#2A5F49" fill-opacity="0.72"/><rect x="10" y="10" width="44" height="44" rx="5" stroke="#18221D" stroke-width="2"/></svg>`
    },
    {
      id: 'shop-floor-stone',
      name: '地板 · 暖灰微水泥',
      category: 'floor',
      shopGroup: 'hard',
      styleTargetId: 'floor-stone',
      w: 1, h: 1, priceCoins: 70, priceFish: 0, starterOwned: 0,
      desc: '极简温润的哑光暖灰微水泥，显空间宽阔高级。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="10" width="44" height="44" rx="5" fill="#E3E4DF" stroke="#18221D" stroke-width="2"/><path d="M16 24 Q28 19 42 25 M20 40 Q34 45 48 38" stroke="#9EA49B" stroke-width="1.5" stroke-linecap="round"/><circle cx="24" cy="31" r="1.4" fill="#8C9389"/><circle cx="42" cy="19" r="1.4" fill="#8C9389"/></svg>`
    },

    /* ---------- 二、大件家具（10 款：含 9 款新品/精修 + 经典编织地毯） ---------- */
    {
      id: 'furn-desk-oak',
      name: '实木大书桌',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 1, priceCoins: 0, priceFish: 0, starterOwned: 1,
      interactiveType: 'none',
      desc: '开局自带的宽厚实木书桌，摊开高数草稿本与分录册绰绰有余。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><ellipse cx="56" cy="57" rx="46" ry="4" fill="#18221D" fill-opacity="0.10"/><rect x="8" y="18" width="96" height="11" rx="3" fill="#C9A272" stroke="#18221D" stroke-width="2.2"/><path d="M16 23 H46 M62 23 H96" stroke="#A67E4F" stroke-width="1.2" stroke-linecap="round"/><rect x="14" y="29" width="8" height="26" rx="1.5" fill="#A67E4F" stroke="#18221D" stroke-width="2"/><rect x="90" y="29" width="8" height="26" rx="1.5" fill="#A67E4F" stroke="#18221D" stroke-width="2"/><rect x="64" y="29" width="24" height="19" rx="1.5" fill="#BC9363" stroke="#18221D" stroke-width="1.8"/><line x1="64" y1="38.5" x2="88" y2="38.5" stroke="#18221D" stroke-width="1.5"/><circle cx="76" cy="34" r="1.6" fill="#D9BE86" stroke="#18221D" stroke-width="1.1"/><circle cx="76" cy="43.5" r="1.6" fill="#D9BE86" stroke="#18221D" stroke-width="1.1"/><rect x="20" y="10" width="28" height="8" rx="1.5" fill="#FAF6EC" stroke="#18221D" stroke-width="1.6"/><line x1="25" y1="14" x2="43" y2="14" stroke="#6E9A7E" stroke-width="1.3"/><rect x="82" y="7" width="8" height="11" rx="1.5" fill="#23533F" stroke="#18221D" stroke-width="1.5"/><path d="M84 7 L83 3 M88 7 L89 4" stroke="#D9BE86" stroke-width="1.5" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-ergo-chair',
      name: '人体工学椅',
      category: 'furniture',
      shopGroup: 'large',
      w: 1, h: 1, priceCoins: 55, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '托腰护颈的祖母绿网布人体工学椅，深潜 45 分钟久坐不累。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#18221D" fill-opacity="0.12"/><rect x="24" y="7" width="16" height="6" rx="3" fill="#2B5E48" stroke="#18221D" stroke-width="1.8"/><path d="M21 16 C21 13 43 13 43 16 L41 34 H23 Z" fill="#3B7A5E" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/><path d="M24 23 H40 M25 28 H39" stroke="#C5E0D0" stroke-width="1.3" stroke-linecap="round"/><rect x="18" y="34" width="28" height="8" rx="3.5" fill="#23533F" stroke="#18221D" stroke-width="2"/><path d="M16 26 V35 H20 M48 26 V35 H44" stroke="#18221D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 42 V52 M20 54 L32 50 L44 54 M26 55 L32 50 L38 55" stroke="#18221D" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-bookshelf',
      name: '顶天立地审计藏书架',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 2, priceCoins: 85, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '四层满载高数讲义、初级会计教材、财务报表与草稿本的壮观书墙。',
      svg: `<svg viewBox="0 0 112 112" fill="none"><rect x="12" y="6" width="88" height="98" rx="4" fill="#A67E51" stroke="#18221D" stroke-width="2.4"/><rect x="18" y="12" width="76" height="20" fill="#F2ECE0" stroke="#18221D" stroke-width="1.7"/><rect x="18" y="36" width="76" height="20" fill="#F2ECE0" stroke="#18221D" stroke-width="1.7"/><rect x="18" y="60" width="76" height="20" fill="#F2ECE0" stroke="#18221D" stroke-width="1.7"/><rect x="18" y="84" width="76" height="15" fill="#C49A69" stroke="#18221D" stroke-width="1.7"/><line x1="56" y1="84" x2="56" y2="99" stroke="#18221D" stroke-width="1.7"/><circle cx="48" cy="91.5" r="1.7" fill="#18221D"/><circle cx="64" cy="91.5" r="1.7" fill="#18221D"/><rect x="21" y="15" width="8" height="17" fill="#1E523D" stroke="#18221D" stroke-width="1.3"/><rect x="30" y="17" width="7" height="15" fill="#B68B43" stroke="#18221D" stroke-width="1.3"/><rect x="38" y="14" width="9" height="18" fill="#3B5E84" stroke="#18221D" stroke-width="1.3"/><rect x="49" y="18" width="16" height="14" rx="1" fill="#E6DFCE" stroke="#18221D" stroke-width="1.3"/><path d="M71 32 L76 16 L83 18 L78 32 Z" fill="#B64937" stroke="#18221D" stroke-width="1.3"/><rect x="22" y="39" width="10" height="17" fill="#9D4B3B" stroke="#18221D" stroke-width="1.3"/><rect x="33" y="41" width="8" height="15" fill="#23533F" stroke="#18221D" stroke-width="1.3"/><rect x="42" y="38" width="9" height="18" fill="#D4B06A" stroke="#18221D" stroke-width="1.3"/><circle cx="75" cy="48" r="6" fill="#63A97E" stroke="#18221D" stroke-width="1.5"/><rect x="22" y="64" width="22" height="16" rx="1.5" fill="#2B5B46" stroke="#18221D" stroke-width="1.4"/><rect x="47" y="63" width="9" height="17" fill="#3B5E84" stroke="#18221D" stroke-width="1.3"/><rect x="57" y="65" width="8" height="15" fill="#C97E67" stroke="#18221D" stroke-width="1.3"/><rect x="66" y="62" width="11" height="18" fill="#B0873A" stroke="#18221D" stroke-width="1.3"/></svg>`
    },
    {
      id: 'furn-fireplace',
      name: '复古升级壁炉',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 2, priceCoins: 110, priceFish: 0, starterOwned: 0,
      interactiveType: 'fireplace',
      desc: '雕花胡桃木壁炉台配跳动暖火，点击即可一键开关柴火噼啪白噪音！',
      svg: `<svg viewBox="0 0 112 112" fill="none"><rect x="10" y="22" width="92" height="80" rx="4" fill="#C97D64" stroke="#18221D" stroke-width="2.4"/><rect x="5" y="14" width="102" height="11" rx="3" fill="#8C6747" stroke="#18221D" stroke-width="2.2"/><rect x="20" y="5" width="12" height="9" rx="1.5" fill="#FAF6EC" stroke="#18221D" stroke-width="1.5"/><path d="M26 5 Q28 1 25 0" stroke="#E5A23A" stroke-width="1.8" stroke-linecap="round"/><rect x="78" y="6" width="16" height="8" rx="1.5" fill="#23533F" stroke="#18221D" stroke-width="1.5"/><path d="M28 102 V56 C28 40 40 32 56 32 C72 32 84 40 84 56 V102 Z" fill="#221D1A" stroke="#18221D" stroke-width="2.2"/><path d="M36 92 L74 86 M38 86 L76 92" stroke="#6E4930" stroke-width="5" stroke-linecap="round"/><path d="M56 48 C67 60 70 72 63 85 C59 91 49 91 45 84 C40 73 47 59 56 48 Z" fill="#E88435" stroke="#18221D" stroke-width="1.6"/><path d="M56 61 C61 68 62 76 58 83 C55 87 51 86 50 81 C49 75 52 67 56 61 Z" fill="#F8D466"/><rect x="14" y="34" width="9" height="6" fill="#B86B53" stroke="#18221D" stroke-width="1.2"/><rect x="89" y="54" width="9" height="6" fill="#B86B53" stroke="#18221D" stroke-width="1.2"/></svg>`
    },
    {
      id: 'furn-lazy-sofa',
      name: '懒人布艺沙发',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 1, priceCoins: 90, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '蓬松糯软的森系墨绿棉麻沙发，配暖米抱枕与格纹盖毯。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><ellipse cx="56" cy="58" rx="46" ry="4" fill="#18221D" fill-opacity="0.12"/><path d="M16 14 C16 10 96 10 96 14 V38 H16 Z" fill="#2D624B" stroke="#18221D" stroke-width="2.2" stroke-linejoin="round"/><rect x="24" y="18" width="18" height="15" rx="4" transform="rotate(-7 24 18)" fill="#F5EBD5" stroke="#18221D" stroke-width="1.7"/><rect x="70" y="17" width="18" height="15" rx="4" transform="rotate(6 70 17)" fill="#DFB668" stroke="#18221D" stroke-width="1.7"/><rect x="14" y="32" width="84" height="18" rx="6" fill="#3B795E" stroke="#18221D" stroke-width="2.2"/><rect x="8" y="25" width="12" height="26" rx="5" fill="#23533F" stroke="#18221D" stroke-width="2"/><rect x="92" y="25" width="12" height="26" rx="5" fill="#23533F" stroke="#18221D" stroke-width="2"/><path d="M22 50 V56 M90 50 V56" stroke="#7A5736" stroke-width="3.2" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-coffee-table',
      name: '原木茶几',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 1, priceCoins: 50, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '圆角温润的胡桃木小茶几，摆着热茶与闲书。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><ellipse cx="56" cy="56" rx="42" ry="4" fill="#18221D" fill-opacity="0.11"/><rect x="12" y="24" width="88" height="11" rx="5.5" fill="#C9A272" stroke="#18221D" stroke-width="2.2"/><path d="M22 35 L18 54 M90 35 L94 54 M34 35 L32 50 M78 35 L80 50" stroke="#8C6747" stroke-width="3" stroke-linecap="round"/><rect x="26" y="16" width="24" height="8" rx="1.5" fill="#FAF6EC" stroke="#18221D" stroke-width="1.5"/><path d="M68 14 H80 L78 24 H70 Z" fill="#23533F" stroke="#18221D" stroke-width="1.6"/><path d="M80 16 H83 C84.5 16 84.5 21 83 21 H79" stroke="#18221D" stroke-width="1.5"/></svg>`
    },
    {
      id: 'furn-bay-cushion',
      name: '飘窗软垫',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 1, priceCoins: 65, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '蓬松绗缝飘窗垫与双色软枕，最适合周六晒太阳听雨放空。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><rect x="8" y="34" width="96" height="19" rx="7" fill="#EFE4CC" stroke="#18221D" stroke-width="2.2"/><path d="M26 34 V53 M56 34 V53 M86 34 V53" stroke="#B79E74" stroke-width="1.5" stroke-dasharray="3 3"/><rect x="14" y="15" width="24" height="20" rx="6" transform="rotate(-8 14 15)" fill="#2D624B" stroke="#18221D" stroke-width="2"/><rect x="74" y="15" width="24" height="20" rx="6" transform="rotate(8 74 15)" fill="#C97D64" stroke="#18221D" stroke-width="2"/><path d="M46 28 Q56 22 66 28 Q56 35 46 28 Z" fill="#FAF6EC" stroke="#18221D" stroke-width="1.6"/></svg>`
    },
    {
      id: 'furn-full-mirror',
      name: '复古拱形全身镜',
      category: 'furniture',
      shopGroup: 'large',
      w: 1, h: 2, priceCoins: 70, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '黄铜拱顶落地全身镜，出门考证前照一照元气满满！',
      svg: `<svg viewBox="0 0 64 112" fill="none"><ellipse cx="32" cy="105" rx="18" ry="4" fill="#18221D" fill-opacity="0.12"/><path d="M14 98 V28 C14 15 22 8 32 8 C42 8 50 15 50 28 V98 Z" fill="#C9A259" stroke="#18221D" stroke-width="2.2"/><path d="M19 93 V29 C19 19 25 13 32 13 C39 13 45 19 45 29 V93 Z" fill="#E6F0EC" stroke="#18221D" stroke-width="1.8"/><path d="M23 32 L40 19 M23 44 L42 29 M24 72 L36 62" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/><path d="M20 98 L17 104 M44 98 L47 104" stroke="#18221D" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-curio-cabinet',
      name: '手串与纪念物展示柜',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 2, priceCoins: 60, priceFish: 0, starterOwned: 1,
      interactiveType: 'keepsake',
      desc: '玻璃木柜珍藏绿檀紫光檀南红手串与备考信物，点击打开文字存档簿！',
      svg: `<svg viewBox="0 0 112 112" fill="none"><rect x="14" y="10" width="84" height="92" rx="4" fill="#B58E60" stroke="#18221D" stroke-width="2.4"/><rect x="21" y="17" width="70" height="54" rx="2" fill="#EBF3EF" stroke="#18221D" stroke-width="1.8"/><line x1="21" y1="44" x2="91" y2="44" stroke="#18221D" stroke-width="1.8"/><circle cx="38" cy="31" r="7" stroke="#9B3226" stroke-width="2.4" stroke-dasharray="2.5 2"/><circle cx="38" cy="24" r="2.2" fill="#B83B2B"/><polygon points="70,23 76,37 64,37" fill="#23533F" stroke="#18221D" stroke-width="1.6"/><rect x="31" y="51" width="20" height="14" rx="2" fill="#D9BE86" stroke="#18221D" stroke-width="1.6"/><circle cx="72" cy="58" r="6" fill="#63A97E" stroke="#18221D" stroke-width="1.6"/><line x1="56" y1="71" x2="56" y2="102" stroke="#18221D" stroke-width="1.8"/><circle cx="48" cy="86" r="2" fill="#18221D"/><circle cx="64" cy="86" r="2" fill="#18221D"/></svg>`
    },
    {
      id: 'furn-rug-woven',
      name: '草稿格纹编织地毯',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 1, priceCoins: 40, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '软糯厚实的棉麻流苏地毯，哈基米常常摊在上面翻肚皮。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><rect x="12" y="14" width="88" height="36" rx="6" fill="#E8DFC8" stroke="#18221D" stroke-width="2.2"/><rect x="19" y="20" width="74" height="24" rx="3" fill="#2B5B46" fill-opacity="0.22" stroke="#23533F" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M7 20 H12 M7 32 H12 M7 44 H12 M100 20 H105 M100 32 H105 M100 44 H105" stroke="#18221D" stroke-width="2" stroke-linecap="round"/></svg>`
    },

    /* ---------- 三、书桌与家电（8 款） ---------- */
    {
      id: 'furn-cup-emerald',
      name: '墨绿铜章玻璃吸管杯',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 1, priceCoins: 0, priceFish: 0, starterOwned: 1,
      interactiveType: 'water',
      desc: '【专属彩蛋】桌畔零元续蓝圣器，点击摆件即可顺手记录喝水 +1 杯！',
      svg: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="54" rx="16" ry="4" fill="#1D4D3A" fill-opacity="0.16"/><path d="M35 8 L32 20" stroke="#18221D" stroke-width="2.2" stroke-linecap="round"/><path d="M35 8 L43 6" stroke="#18221D" stroke-width="2.2" stroke-linecap="round"/><rect x="18" y="18" width="24" height="5" rx="2" fill="#D9BE86" stroke="#18221D" stroke-width="1.7"/><path d="M19 23 H41 L38 51 H22 L19 23 Z" fill="#1F543F" fill-opacity="0.9" stroke="#18221D" stroke-width="2.1" stroke-linejoin="round"/><path d="M40 27 H45 C48 27 49 29 49 33 C49 37 48 39 45 39 H39" stroke="#18221D" stroke-width="2" stroke-linecap="round"/><circle cx="30" cy="37" r="5.5" fill="#DFB664" stroke="#18221D" stroke-width="1.6"/><path d="M27.5 37 H32.5 M30 34.5 V39.5" stroke="#18221D" stroke-width="1.3"/><path d="M24 27 V46" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.8" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-vinyl-player',
      name: '复古黑胶唱片机',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 1, priceCoins: 80, priceFish: 0, starterOwned: 0,
      interactiveType: 'audio',
      desc: '胡桃木底座复古唱机，点一下即可随手开关书房轻柔白噪音。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="8" y="18" width="48" height="34" rx="5" fill="#B58958" stroke="#18221D" stroke-width="2.2"/><circle cx="28" cy="35" r="13" fill="#232624" stroke="#18221D" stroke-width="1.8"/><circle cx="28" cy="35" r="8" stroke="#48524C" stroke-width="1"/><circle cx="28" cy="35" r="4.5" fill="#2B6B50" stroke="#18221D" stroke-width="1.3"/><circle cx="28" cy="35" r="1.4" fill="#FAF6EC"/><circle cx="48" cy="25" r="3" fill="#D9BE86" stroke="#18221D" stroke-width="1.5"/><path d="M48 28 L44 41 L38 43" stroke="#18221D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 10 V15 M44 10 L49 8 V13" stroke="#23533F" stroke-width="1.6" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-pour-over',
      name: '手冲咖啡套组',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 1, priceCoins: 65, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '细口手冲壶配玻璃分享壶，醇香微苦伴你攻克清晨极限题。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M12 46 H52" stroke="#8C6747" stroke-width="3" stroke-linecap="round"/><path d="M14 28 H28 L26 45 H16 Z" fill="#2A332E" stroke="#18221D" stroke-width="1.8"/><path d="M28 38 C32 38 33 28 36 24" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><path d="M14 31 H10 C8 31 8 40 11 40 H15" stroke="#18221D" stroke-width="1.8"/><polygon points="36,18 52,18 47,29 41,29" fill="#FAF6EC" stroke="#18221D" stroke-width="1.7"/><path d="M39 29 H49 L52 45 H36 Z" fill="#C98A4E" fill-opacity="0.72" stroke="#18221D" stroke-width="1.8"/><path d="M41 12 Q43 8 41 6 M46 13 Q48 9 46 7" stroke="#9A7B56" stroke-width="1.5" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-pc-setup',
      name: '台式电脑/笔记本套装',
      category: 'furniture',
      shopGroup: 'desk',
      w: 2, h: 1, priceCoins: 120, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '双屏学习生产力组合：左边看高数网课，右边整理财经思维导图。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><rect x="14" y="10" width="48" height="32" rx="4" fill="#26332D" stroke="#18221D" stroke-width="2.2"/><rect x="18" y="14" width="40" height="24" rx="2" fill="#E3EFE8"/><path d="M23 32 L32 23 L39 28 L52 18" stroke="#1E523D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 42 V49 M28 49 H48" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/><rect x="20" y="52" width="36" height="5" rx="2" fill="#FAF6EC" stroke="#18221D" stroke-width="1.5"/><rect x="70" y="22" width="30" height="21" rx="3" fill="#3B4942" stroke="#18221D" stroke-width="2"/><rect x="73" y="25" width="24" height="15" rx="1.5" fill="#F5EFE2"/><path d="M66 43 H104 L100 49 H70 Z" fill="#D5D9D4" stroke="#18221D" stroke-width="1.8"/></svg>`
    },
    {
      id: 'furn-retro-radio',
      name: '复古小收音机',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 1, priceCoins: 50, priceFish: 0, starterOwned: 0,
      interactiveType: 'audio',
      desc: '豆绿色复古调频小收音机，练四级听力之余也能播放轻声白噪音。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M20 20 L44 9" stroke="#18221D" stroke-width="2" stroke-linecap="round"/><circle cx="45" cy="9" r="2" fill="#D9BE86" stroke="#18221D" stroke-width="1.2"/><rect x="10" y="20" width="44" height="30" rx="6" fill="#77A78B" stroke="#18221D" stroke-width="2.2"/><rect x="15" y="25" width="22" height="20" rx="3" fill="#FAF6EC" stroke="#18221D" stroke-width="1.6"/><line x1="18" y1="30" x2="34" y2="30" stroke="#18221D" stroke-width="1.5"/><line x1="18" y1="35" x2="34" y2="35" stroke="#18221D" stroke-width="1.5"/><line x1="18" y1="40" x2="34" y2="40" stroke="#18221D" stroke-width="1.5"/><circle cx="45" cy="30" r="4" fill="#D9BE86" stroke="#18221D" stroke-width="1.6"/><circle cx="45" cy="41" r="3.5" fill="#23533F" stroke="#18221D" stroke-width="1.6"/></svg>`
    },
    {
      id: 'furn-floor-lamp',
      name: '暖黄落地灯',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 2, priceCoins: 70, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '弯臂黄铜配百褶米白灯罩，给夜读角落披上一层温柔蜂蜜光。',
      svg: `<svg viewBox="0 0 64 112" fill="none"><ellipse cx="32" cy="102" rx="15" ry="4" fill="#C9A259" stroke="#18221D" stroke-width="2"/><path d="M32 100 V32 C32 18 39 14 45 20" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/><polygon points="20,38 44,38 38,16 26,16" fill="#F8E7B9" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/><line x1="27" y1="16" x2="25" y2="38" stroke="#C9A259" stroke-width="1.3"/><line x1="32" y1="16" x2="32" y2="38" stroke="#C9A259" stroke-width="1.3"/><line x1="37" y1="16" x2="39" y2="38" stroke="#C9A259" stroke-width="1.3"/><ellipse cx="32" cy="43" rx="16" ry="5" fill="#F8DF8A" fill-opacity="0.45"/></svg>`
    },
    {
      id: 'furn-banker-lamp',
      name: '台式护眼灯',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 1, priceCoins: 45, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '经典祖母绿玻璃灯罩配无频闪柔光，熬夜整理错题也不伤眼。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="52" rx="15" ry="4.5" fill="#C9A259" stroke="#18221D" stroke-width="1.9"/><path d="M32 50 V26" stroke="#C9A259" stroke-width="3.5"/><path d="M32 50 V26" stroke="#18221D" stroke-width="1.8"/><path d="M15 28 C17 16 47 16 49 28 Z" fill="#1E5B43" stroke="#18221D" stroke-width="2.1" stroke-linejoin="round"/><path d="M40 28 V34" stroke="#C9A259" stroke-width="1.5"/><circle cx="40" cy="35" r="2" fill="#D9BE86" stroke="#18221D" stroke-width="1.2"/><ellipse cx="32" cy="31" rx="12" ry="4" fill="#F8E7A2" fill-opacity="0.58"/></svg>`
    },
    {
      id: 'furn-wall-clock',
      name: '复古挂钟',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 1, priceCoins: 45, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '黄铜边框滴答挂钟，提醒你专注有度、休息亦有节律。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><line x1="32" y1="45" x2="32" y2="56" stroke="#B0873A" stroke-width="2"/><circle cx="32" cy="57" r="3.5" fill="#D9BE86" stroke="#18221D" stroke-width="1.5"/><circle cx="32" cy="27" r="19" fill="#C9A259" stroke="#18221D" stroke-width="2.2"/><circle cx="32" cy="27" r="15" fill="#FAF6EC" stroke="#18221D" stroke-width="1.6"/><path d="M32 15 V17 M32 37 V39 M20 27 H22 M42 27 H44" stroke="#18221D" stroke-width="1.6" stroke-linecap="round"/><path d="M32 27 V19 M32 27 L39 30" stroke="#1E523D" stroke-width="2.2" stroke-linecap="round"/><circle cx="32" cy="27" r="2" fill="#18221D"/></svg>`
    },

    /* ---------- 四、绿植与灯饰（7 款） ---------- */
    {
      id: 'furn-monstera',
      name: '龟背竹',
      category: 'furniture',
      shopGroup: 'plant',
      w: 1, h: 2, priceCoins: 50, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '叶片舒展的大盆龟背竹，看一眼就像给双眼做了场森林浴。',
      svg: `<svg viewBox="0 0 64 112" fill="none"><ellipse cx="32" cy="102" rx="16" ry="4" fill="#18221D" fill-opacity="0.12"/><path d="M18 72 H46 L42 100 H22 Z" fill="#C87D5B" stroke="#18221D" stroke-width="2.2" stroke-linejoin="round"/><rect x="16" y="66" width="32" height="7" rx="2.5" fill="#D58E6C" stroke="#18221D" stroke-width="2"/><path d="M32 66 C28 48 16 42 10 34 C16 24 29 28 31 46" fill="#3B7B58" stroke="#18221D" stroke-width="2"/><path d="M32 66 C36 48 48 40 54 32 C47 22 35 26 33 44" fill="#23533F" stroke="#18221D" stroke-width="2"/><path d="M32 66 V24" stroke="#18221D" stroke-width="2" stroke-linecap="round"/><ellipse cx="32" cy="24" rx="11" ry="13" fill="#5CA377" stroke="#18221D" stroke-width="2"/><path d="M24 22 L28 24 M40 22 L36 24 M25 29 L29 29" stroke="#F7F3E7" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-fiddle-fig',
      name: '琴叶榕',
      category: 'furniture',
      shopGroup: 'plant',
      w: 1, h: 2, priceCoins: 65, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '修长优雅的北欧风琴叶榕，配手编草篮，大平层气质担当。',
      svg: `<svg viewBox="0 0 64 112" fill="none"><path d="M19 74 H45 L42 100 H22 Z" fill="#DEC79A" stroke="#18221D" stroke-width="2.1"/><path d="M20 82 H44 M21 90 H43" stroke="#A68755" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M32 74 V26" stroke="#6E4E34" stroke-width="3.2" stroke-linecap="round"/><path d="M31 54 C20 52 14 44 17 37 C21 31 30 37 31 48" fill="#2D6A4E" stroke="#18221D" stroke-width="1.9"/><path d="M33 48 C44 46 50 38 47 31 C43 25 34 31 33 42" fill="#3E8563" stroke="#18221D" stroke-width="1.9"/><path d="M32 30 C23 26 21 15 32 10 C43 15 41 26 32 30 Z" fill="#59A378" stroke="#18221D" stroke-width="1.9"/></svg>`
    },
    {
      id: 'furn-succulent',
      name: '多肉小盆栽',
      category: 'furniture',
      shopGroup: 'plant',
      w: 1, h: 1, priceCoins: 30, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '肥嘟嘟的莲座多肉小盆栽，安静陪你度过每一个专注番茄钟。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 36 H46 L42 54 H22 Z" fill="#EFE8D8" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/><circle cx="28" cy="45" r="1.2" fill="#9A8C7A"/><circle cx="37" cy="48" r="1.2" fill="#9A8C7A"/><ellipse cx="22" cy="32" rx="7" ry="5" transform="rotate(-20 22 32)" fill="#78B68F" stroke="#18221D" stroke-width="1.7"/><ellipse cx="42" cy="32" rx="7" ry="5" transform="rotate(20 42 32)" fill="#78B68F" stroke="#18221D" stroke-width="1.7"/><ellipse cx="32" cy="26" rx="7" ry="9" fill="#5CA377" stroke="#18221D" stroke-width="1.8"/><ellipse cx="32" cy="30" rx="5" ry="6" fill="#9CD1AE" stroke="#18221D" stroke-width="1.5"/></svg>`
    },
    {
      id: 'furn-pothos',
      name: '悬垂绿萝',
      category: 'furniture',
      shopGroup: 'plant',
      w: 1, h: 1, priceCoins: 40, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '手工棉绳吊篮垂下层叠心形绿萝藤蔓，微风拂过生机盎然。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 6 L20 24 M32 6 L44 24" stroke="#9B7E58" stroke-width="1.8" stroke-linecap="round"/><path d="M20 24 H44 L40 38 H24 Z" fill="#FAF6EC" stroke="#18221D" stroke-width="2"/><path d="M22 28 C14 34 15 48 18 56 M32 34 C30 44 34 50 31 58 M42 28 C50 36 48 48 45 55" stroke="#23533F" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="38" r="4" fill="#5CA377" stroke="#18221D" stroke-width="1.4"/><circle cx="18" cy="49" r="3.6" fill="#3B7B58" stroke="#18221D" stroke-width="1.4"/><circle cx="32" cy="46" r="4" fill="#5CA377" stroke="#18221D" stroke-width="1.4"/><circle cx="47" cy="40" r="4" fill="#3B7B58" stroke="#18221D" stroke-width="1.4"/><circle cx="45" cy="51" r="3.4" fill="#78B68F" stroke="#18221D" stroke-width="1.4"/></svg>`
    },
    {
      id: 'furn-sunset-lamp',
      name: '落日氛围灯',
      category: 'furniture',
      shopGroup: 'plant',
      w: 1, h: 1, priceCoins: 60, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '点亮即在小屋墙面映出一轮橘金日落光晕，温柔抚平疲惫。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="36" cy="24" r="16" fill="#F2A359" fill-opacity="0.45"/><circle cx="36" cy="24" r="10" fill="#E8724B" fill-opacity="0.55"/><circle cx="24" cy="26" r="6" fill="#2A302D" stroke="#18221D" stroke-width="1.8"/><circle cx="26" cy="26" r="3" fill="#FAD273"/><path d="M24 32 V52 M16 54 H32" stroke="#18221D" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-fairy-lights',
      name: '星星灯串',
      category: 'furniture',
      shopGroup: 'plant',
      w: 2, h: 1, priceCoins: 45, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '垂挂式暖金星星灯串，像把夏夜银河悄悄请进书房。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><path d="M8 18 Q36 34 56 22 Q78 36 104 18" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><line x1="26" y1="26" x2="26" y2="38" stroke="#18221D" stroke-width="1.4"/><polygon points="26,35 28.5,40.5 34.5,41 30,45 31.2,51 26,47.8 20.8,51 22,45 17.5,41 23.5,40.5" fill="#F6D169" stroke="#18221D" stroke-width="1.4"/><line x1="56" y1="22" x2="56" y2="32" stroke="#18221D" stroke-width="1.4"/><circle cx="56" cy="36" r="5" fill="#FFE79B" stroke="#18221D" stroke-width="1.5"/><line x1="84" y1="27" x2="84" y2="38" stroke="#18221D" stroke-width="1.4"/><polygon points="84,35 86.5,40.5 92.5,41 88,45 89.2,51 84,47.8 78.8,51 80,45 75.5,41 81.5,40.5" fill="#F6D169" stroke="#18221D" stroke-width="1.4"/></svg>`
    },
    {
      id: 'furn-wind-chime',
      name: '窗边风铃',
      category: 'furniture',
      shopGroup: 'plant',
      w: 1, h: 1, priceCoins: 35, priceFish: 0, starterOwned: 0,
      interactiveType: 'wind',
      desc: '清透玻璃风铃挂着祖母绿短册，点击即可轻声开关林间微风白噪音！',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 6 V14" stroke="#18221D" stroke-width="1.8"/><path d="M18 30 C18 19 24 14 32 14 C40 14 46 19 46 30 Z" fill="#D5ECEA" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/><path d="M23 23 Q32 20 41 23" stroke="#5CA377" stroke-width="1.8" stroke-linecap="round"/><line x1="32" y1="28" x2="32" y2="40" stroke="#18221D" stroke-width="1.5"/><rect x="27" y="40" width="10" height="17" rx="1.5" fill="#23533F" stroke="#18221D" stroke-width="1.6"/><line x1="32" y1="44" x2="32" y2="53" stroke="#F5EBD5" stroke-width="1.4" stroke-dasharray="2 2"/></svg>`
    },

    /* ---------- 五、哈基米猫用品（6 款） ---------- */
    {
      id: 'furn-cat-tree',
      name: '三层巨型猫爬架',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 2, priceCoins: 85, priceFish: 2, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '三层剑麻立柱 + 吊床 + 观景猫窝，哈基米的专属高空皇宫！',
      svg: `<svg viewBox="0 0 64 112" fill="none"><rect x="8" y="94" width="48" height="10" rx="3" fill="#C9B083" stroke="#18221D" stroke-width="2.1"/><rect x="26" y="24" width="10" height="70" fill="#E3CE9E" stroke="#18221D" stroke-width="1.8"/><path d="M26 36 H36 M26 48 H36 M26 60 H36 M26 74 H36 M26 84 H36" stroke="#B79A63" stroke-width="1.3"/><rect x="10" y="66" width="32" height="18" rx="3" fill="#2B5B46" stroke="#18221D" stroke-width="1.9"/><circle cx="26" cy="76" r="5.5" fill="#18221D"/><rect x="20" y="42" width="34" height="8" rx="3" fill="#3B7A5E" stroke="#18221D" stroke-width="1.9"/><path d="M12 16 H50 L46 26 H16 Z" fill="#23533F" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/><line x1="46" y1="26" x2="46" y2="37" stroke="#18221D" stroke-width="1.5"/><circle cx="46" cy="39" r="3.5" fill="#F0C76B" stroke="#18221D" stroke-width="1.4"/></svg>`
    },
    {
      id: 'furn-cat-bed',
      name: '软糯毛线猫窝',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 1, priceCoins: 45, priceFish: 0, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '粗针手织奶油毛线甜甜圈猫窝，陷进去瞬间发出呼噜声。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="40" rx="22" ry="13" fill="#F2E7CF" stroke="#18221D" stroke-width="2.2"/><ellipse cx="32" cy="39" rx="13" ry="7" fill="#D5E3D8" stroke="#18221D" stroke-width="1.7"/><path d="M16 32 L19 23 L25 29 M48 32 L45 23 L39 29" fill="#F2E7CF" stroke="#18221D" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 44 Q24 49 32 48 Q40 49 48 44" stroke="#C4B08B" stroke-width="1.6" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-cat-scratcher',
      name: '猫抓板',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 1, priceCoins: 30, priceFish: 0, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '波浪瓦楞纸贵妃榻猫抓板，专治哈基米手痒并附赠猫薄荷叶。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M8 44 C14 30 22 30 30 38 C38 45 48 42 56 32 V48 H8 Z" fill="#DEC18E" stroke="#18221D" stroke-width="2.1" stroke-linejoin="round"/><path d="M13 44 C18 35 24 36 30 41 C37 47 46 44 52 38" stroke="#A6824E" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M36 27 C39 21 46 21 47 26 C42 29 38 29 36 27 Z" fill="#5CA377" stroke="#18221D" stroke-width="1.4"/></svg>`
    },
    {
      id: 'furn-fish-jar',
      name: '小鱼干囤货玻璃罐',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 1, priceCoins: 40, priceFish: 1, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '装得满满当当的金黄小鱼干密封罐，哈基米的最高级别安全感！',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="20" y="10" width="24" height="7" rx="2.5" fill="#C9A272" stroke="#18221D" stroke-width="1.9"/><rect x="15" y="17" width="34" height="37" rx="7" fill="#EBF4F0" fill-opacity="0.88" stroke="#18221D" stroke-width="2.1"/><ellipse cx="26" cy="40" rx="5" ry="2.6" transform="rotate(-24 26 40)" fill="#E4B55D" stroke="#18221D" stroke-width="1.3"/><ellipse cx="36" cy="44" rx="5" ry="2.6" transform="rotate(18 36 44)" fill="#DFAC4D" stroke="#18221D" stroke-width="1.3"/><ellipse cx="32" cy="32" rx="5.5" ry="2.8" transform="rotate(-8 32 32)" fill="#E4B55D" stroke="#18221D" stroke-width="1.3"/><path d="M16 23 H48" stroke="#B64937" stroke-width="2.2"/></svg>`
    },
    {
      id: 'furn-cat-fountain',
      name: '自动饮水机',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 1, priceCoins: 55, priceFish: 0, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '小雏菊活水陶瓷饮水机，督促哈基米和绿老头一起多喝水。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="12" y="34" width="40" height="20" rx="8" fill="#FAF6EC" stroke="#18221D" stroke-width="2.1"/><ellipse cx="32" cy="34" rx="20" ry="6" fill="#CFE7E3" stroke="#18221D" stroke-width="1.8"/><path d="M32 34 V21" stroke="#2B5E48" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="19" r="5" fill="#F6D169" stroke="#18221D" stroke-width="1.6"/><path d="M27 22 C22 25 22 30 23 33 M37 22 C42 25 42 30 41 33" stroke="#6AB3C4" stroke-width="1.8" stroke-linecap="round"/></svg>`
    },
    {
      id: 'furn-yarn-basket',
      name: '毛线球玩具框',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 1, priceCoins: 35, priceFish: 0, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '藤编玩具筐塞满三色毛线球和逗猫棒，课间十分钟最佳解压物。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M12 32 H52 L47 54 H17 Z" fill="#D5B483" stroke="#18221D" stroke-width="2.1" stroke-linejoin="round"/><path d="M15 41 H49 M17 48 H47" stroke="#9B7745" stroke-width="1.5"/><circle cx="24" cy="28" r="8" fill="#3B7A5E" stroke="#18221D" stroke-width="1.8"/><path d="M19 25 Q24 29 29 24 M20 31 Q25 28 29 32" stroke="#A6E3C5" stroke-width="1.3"/><circle cx="39" cy="27" r="7.5" fill="#E4B55D" stroke="#18221D" stroke-width="1.8"/><path d="M35 24 Q39 29 44 25" stroke="#8C6730" stroke-width="1.3"/><path d="M44 26 L53 10" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/><circle cx="54" cy="9" r="3" fill="#C96A5B" stroke="#18221D" stroke-width="1.3"/></svg>`
    },

    /* ---------- 六、收藏与墙饰（4 款常规 + 2 款盲盒限定稀有摆件） ---------- */
    {
      id: 'furn-countdown-cal',
      name: '专转本倒计时挂历',
      category: 'furniture',
      shopGroup: 'wallart',
      w: 1, h: 1, priceCoins: 40, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '手撕式复古倒计时挂历，朱砂红印着「2029 · 450+」，踏实向前。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M22 14 L32 8 L42 14" stroke="#18221D" stroke-width="1.6"/><circle cx="32" cy="8" r="2.2" fill="#B64937"/><rect x="13" y="14" width="38" height="42" rx="4" fill="#FAF6EC" stroke="#18221D" stroke-width="2.1"/><rect x="13" y="14" width="38" height="12" rx="3" fill="#23533F" stroke="#18221D" stroke-width="2"/><text x="32" y="23" text-anchor="middle" font-size="7" fill="#F6F3EA" font-weight="700">2029</text><text x="32" y="42" text-anchor="middle" font-size="13" fill="#B64937" font-weight="800">450+</text><line x1="20" y1="49" x2="44" y2="49" stroke="#18221D" stroke-width="1.4" stroke-dasharray="3 2"/></svg>`
    },
    {
      id: 'furn-world-map',
      name: '手绘世界地图',
      category: 'furniture',
      shopGroup: 'wallart',
      w: 2, h: 1, priceCoins: 70, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '复古羊皮纸质感手绘地图，标满上岸后想去走走的远方小图钉。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><rect x="8" y="8" width="96" height="48" rx="4" fill="#8C6747" stroke="#18221D" stroke-width="2.2"/><rect x="13" y="13" width="86" height="38" rx="2" fill="#F2E7CF" stroke="#18221D" stroke-width="1.6"/><path d="M20 24 C25 18 35 19 37 26 C35 33 27 36 22 33 Z" fill="#77A78B" stroke="#18221D" stroke-width="1.3"/><path d="M46 20 C56 17 72 18 82 25 C84 31 76 35 66 33 C59 38 51 35 48 28 Z" fill="#5CA377" stroke="#18221D" stroke-width="1.3"/><path d="M77 38 C82 37 88 39 87 44 C82 46 77 44 77 38 Z" fill="#77A78B" stroke="#18221D" stroke-width="1.3"/><circle cx="72" cy="27" r="2.5" fill="#B64937" stroke="#FAF6EC" stroke-width="1"/><path d="M29 27 Q52 14 72 27" stroke="#B0873A" stroke-width="1.3" stroke-dasharray="3 2"/></svg>`
    },
    {
      id: 'furn-nau-sketch',
      name: '南审校门素描挂画',
      category: 'furniture',
      shopGroup: 'wallart',
      w: 2, h: 1, priceCoins: 88, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '【梦想激励】手绘南京审计大学校门与梧桐秋色，挂在正墙每天看一眼！',
      svg: `<svg viewBox="0 0 112 64" fill="none"><rect x="8" y="7" width="96" height="50" rx="4" fill="#1E523D" stroke="#18221D" stroke-width="2.2"/><rect x="13" y="12" width="86" height="40" rx="2" fill="#FAF6EC" stroke="#D9BE86" stroke-width="1.8"/><path d="M18 46 H94" stroke="#18221D" stroke-width="1.8"/><rect x="26" y="25" width="8" height="21" fill="#E8DFCE" stroke="#18221D" stroke-width="1.5"/><rect x="78" y="25" width="8" height="21" fill="#E8DFCE" stroke="#18221D" stroke-width="1.5"/><path d="M22 25 H90 L86 20 H26 Z" fill="#2B5E48" stroke="#18221D" stroke-width="1.6"/><path d="M40 46 V33 C40 28 72 28 72 33 V46" stroke="#18221D" stroke-width="1.6"/><circle cx="20" cy="34" r="5" fill="#D9A84E" fill-opacity="0.7" stroke="#18221D" stroke-width="1.2"/><circle cx="92" cy="34" r="5" fill="#63A97E" fill-opacity="0.7" stroke="#18221D" stroke-width="1.2"/><text x="56" y="42" text-anchor="middle" font-size="8.5" fill="#1E523D" font-weight="800" font-family="serif">NAU · 南审</text></svg>`
    },
    {
      id: 'furn-corkboard',
      name: '治愈系明信片软木板',
      category: 'furniture',
      shopGroup: 'wallart',
      w: 2, h: 1, priceCoins: 55, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '钉满风景明信片、便签金句与银杏叶标本的治愈记忆墙。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><rect x="8" y="8" width="96" height="48" rx="4" fill="#9E7649" stroke="#18221D" stroke-width="2.2"/><rect x="13" y="13" width="86" height="38" rx="2" fill="#D9B786" stroke="#18221D" stroke-width="1.5"/><rect x="19" y="18" width="22" height="16" rx="1.5" transform="rotate(-4 19 18)" fill="#FAF6EC" stroke="#18221D" stroke-width="1.4"/><circle cx="30" cy="18" r="2" fill="#B64937"/><rect x="46" y="20" width="18" height="22" rx="1.5" transform="rotate(3 46 20)" fill="#E3EFE8" stroke="#18221D" stroke-width="1.4"/><circle cx="55" cy="20" r="2" fill="#1E523D"/><rect x="70" y="18" width="22" height="15" rx="1.5" transform="rotate(-2 70 18)" fill="#F7E4B6" stroke="#18221D" stroke-width="1.4"/><circle cx="81" cy="18" r="2" fill="#385E82"/><path d="M23 42 Q32 37 38 44" stroke="#23533F" stroke-width="1.6" stroke-linecap="round"/></svg>`
    },
    // 盲盒稀有摆件（blindBoxOnly: true，抽中入库）
    {
      id: 'furn-rare-frog',
      name: '【盲盒稀有】上岸招财小绿蛙',
      category: 'furniture',
      shopGroup: 'wallart',
      blindBoxOnly: true,
      w: 1, h: 1, priceCoins: 0, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '头顶荷叶的幸运简笔画小绿蛙，寓意一路稳稳跳向南审！',
      svg: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="40" rx="15" ry="11" fill="#63A97E" stroke="#18221D" stroke-width="2"/><circle cx="24" cy="28" r="5" fill="#63A97E" stroke="#18221D" stroke-width="2"/><circle cx="40" cy="28" r="5" fill="#63A97E" stroke="#18221D" stroke-width="2"/><circle cx="24" cy="28" r="2" fill="#18221D"/><circle cx="40" cy="28" r="2" fill="#18221D"/><path d="M25 40 Q32 45 39 40" stroke="#18221D" stroke-width="1.9" stroke-linecap="round"/><ellipse cx="32" cy="18" rx="11" ry="3.5" fill="#23533F" stroke="#18221D" stroke-width="1.7"/></svg>`
    },
    {
      id: 'furn-rare-globe',
      name: '【盲盒稀有】金陵星轨地球仪',
      category: 'furniture',
      shopGroup: 'wallart',
      blindBoxOnly: true,
      w: 1, h: 1, priceCoins: 0, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '刻有经纬星轨的黄铜地球仪，提醒你世界辽阔、步履不停。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="27" r="13" fill="#3B5E84" fill-opacity="0.82" stroke="#18221D" stroke-width="2"/><path d="M25 19 C29 23 28 30 24 35 M35 18 C39 24 38 30 41 35" stroke="#A6E3C5" stroke-width="2" stroke-linecap="round"/><path d="M20 14 A17 17 0 0 1 43 40" stroke="#D9BE86" stroke-width="2.1" stroke-linecap="round"/><path d="M32 43 V52 M22 52 H42" stroke="#18221D" stroke-width="2.2" stroke-linecap="round"/></svg>`
    }
  ];

  /* ===== 14. 小屋荣誉战利品墙注册表（1 号位默认点亮计算机一级 MS 铜盾） ===== */
  const TROPHY_REGISTRY = [
    { slot: 1, id: 'trophy-ms1',      bossId: 'boss-ms-office-1',   title: '计算机一级 MS 铜盾', defaultUnlocked: true,  badge: '🛡️' },
    { slot: 2, id: 'trophy-eng3',     bossId: 'boss-eng-level3',    title: '英语三级先锋章',     defaultUnlocked: false, badge: '📘' },
    { slot: 3, id: 'trophy-wps2',     bossId: 'boss-wps-2',         title: 'WPS 二级银羽章',     defaultUnlocked: false, badge: '🪶' },
    { slot: 4, id: 'trophy-jr-acc',   bossId: 'boss-junior-acc',    title: '初级会计金算盘',     defaultUnlocked: false, badge: '🧮' },
    { slot: 5, id: 'trophy-c2',       bossId: 'boss-driver-c2',     title: 'C2 自由方向盘',      defaultUnlocked: false, badge: '🛞' },
    { slot: 6, id: 'trophy-cet4',     bossId: 'boss-cet4-tower',    title: 'CET-4 刷分星杯',     defaultUnlocked: false, badge: '🏆' },
    { slot: 7, id: 'trophy-transfer', bossId: 'boss-transfer-2029', title: '南审金线荣耀冠',     defaultUnlocked: false, badge: '👑' }
  ];

  /* ===== 15. 天气滤镜注册表 & 拱形/落地窗手绘动态 SVG ===== */
  const WEATHER_PRESETS = [
    { id: 'sunny',   name: '晴朗暖阳',               icon: '☀️', free: true,  skyBg: 'linear-gradient(180deg,#CFE9F2 0%,#F6F0DF 100%)' },
    { id: 'drizzle', name: '江南细雨',               icon: '🌧️', free: true,  skyBg: 'linear-gradient(180deg,#BDCFD6 0%,#E4EAE6 100%)' },
    { id: 'storm',   name: '雷雨夜读',               icon: '⛈️', free: true,  skyBg: 'linear-gradient(180deg,#1F2D37 0%,#3B4E58 100%)', darkWindow: true },
    { id: 'snow',    name: '金陵飘雪',               icon: '❄️', free: true,  skyBg: 'linear-gradient(180deg,#CFDCE8 0%,#F4F6F8 100%)' },
    { id: 'galaxy',  name: '星河夜（盲盒限定）',     icon: '🌌', free: false, blindBoxId: 'box-weather-galaxy',  skyBg: 'linear-gradient(180deg,#10192B 0%,#233B4D 100%)', darkWindow: true },
    { id: 'firefly', name: '萤火虫夏夜（盲盒限定）', icon: '✨', free: false, blindBoxId: 'box-weather-firefly', skyBg: 'linear-gradient(180deg,#112920 0%,#234A38 100%)', darkWindow: true }
  ];

  function renderWeatherWindowSvg(weatherId, tierNum = 1) {
    const isWide = tierNum >= 4;
    const w = isWide ? 240 : 168;
    const h = 84;
    // Lv4–Lv5 全景落地窗增加秦淮远山与水波手绘剪影
    const riverBg = isWide ? `
      <path d="M0 72 Q45 56 92 67 T184 62 T240 68 V84 H0 Z" fill="#1E523D" fill-opacity="0.22"/>
      <path d="M18 78 H64 M110 76 H170 M190 80 H226" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.3" stroke-linecap="round"/>` : `
      <path d="M0 74 Q54 62 110 72 T168 68 V84 H0 Z" fill="#1E523D" fill-opacity="0.20"/>`;

    let fx = '';
    if (weatherId === 'sunny') {
      fx = `
        <circle cx="${w - 36}" cy="24" r="11" fill="#F8D26A" stroke="#18221D" stroke-width="1.5"/>
        <g class="rpg-win-fx rpg-wx-cloud">
          <path d="M22 34 C22 28 29 25 35 28 C39 22 50 23 52 30 C57 30 59 35 55 38 H24 C20 38 20 34 22 34 Z" fill="#FFFFFF" fill-opacity="0.92" stroke="#18221D" stroke-width="1.3"/>
          <path d="M${Math.round(w * 0.52)} 24 C${Math.round(w * 0.52)} 20 ${Math.round(w * 0.57)} 18 ${Math.round(w * 0.61)} 20 C${Math.round(w * 0.65)} 17 ${Math.round(w * 0.72)} 19 ${Math.round(w * 0.72)} 24 Z" fill="#FFFFFF" fill-opacity="0.82" stroke="#18221D" stroke-width="1.1"/>
        </g>`;
    } else if (weatherId === 'drizzle') {
      fx = `
        <path d="M18 24 C20 17 31 15 38 19 C44 13 59 15 62 23 H18 Z" fill="#E8EEEB" stroke="#18221D" stroke-width="1.2"/>
        <g class="rpg-win-fx rpg-wx-rain" stroke="#4D788A" stroke-width="1.4" stroke-linecap="round">
          <line x1="24" y1="30" x2="18" y2="48"/><line x1="54" y1="22" x2="48" y2="40"/>
          <line x1="84" y1="32" x2="78" y2="52"/><line x1="116" y1="24" x2="110" y2="44"/>
          <line x1="146" y1="34" x2="140" y2="54"/>${isWide ? '<line x1="184" y1="26" x2="178" y2="46"/><line x1="214" y1="32" x2="208" y2="52"/>' : ''}
        </g>`;
    } else if (weatherId === 'storm') {
      fx = `
        <rect class="rpg-win-fx rpg-wx-flash" x="0" y="0" width="${w}" height="${h}" fill="#FFF5C4" fill-opacity="0"/>
        <path d="M16 25 C20 16 36 14 44 19 C52 13 70 15 74 24 H16 Z" fill="#465A63" stroke="#18221D" stroke-width="1.3"/>
        <polygon class="rpg-win-fx rpg-wx-bolt" points="${Math.round(w * 0.55)},14 ${Math.round(w * 0.49)},34 ${Math.round(w * 0.56)},34 ${Math.round(w * 0.51)},54 ${Math.round(w * 0.63)},30 ${Math.round(w * 0.56)},30" fill="#F8DE7E"/>
        <g class="rpg-win-fx rpg-wx-rain" stroke="#A6C4D1" stroke-width="1.4" stroke-linecap="round">
          <line x1="22" y1="28" x2="14" y2="50"/><line x1="66" y1="26" x2="58" y2="48"/>
          <line x1="110" y1="24" x2="102" y2="46"/><line x1="150" y1="28" x2="142" y2="50"/>
          ${isWide ? '<line x1="196" y1="24" x2="188" y2="46"/>' : ''}
        </g>`;
    } else if (weatherId === 'snow') {
      fx = `
        <g class="rpg-win-fx rpg-wx-snow" fill="#FFFFFF" stroke="#B6C8D6" stroke-width="0.6">
          <circle cx="24" cy="20" r="2.8"/><circle cx="56" cy="36" r="2.2"/><circle cx="88" cy="18" r="3"/>
          <circle cx="118" cy="44" r="2.4"/><circle cx="148" cy="24" r="2.8"/><circle cx="42" cy="54" r="2"/>
          ${isWide ? '<circle cx="186" cy="32" r="2.6"/><circle cx="216" cy="20" r="2.2"/>' : ''}
        </g>`;
    } else if (weatherId === 'galaxy') {
      fx = `
        <path d="M-10 68 Q${Math.round(w * 0.45)} 28 ${w + 10} 10" stroke="#A8D5E5" stroke-opacity="0.22" stroke-width="18" stroke-linecap="round"/>
        <path d="M${w - 34} 16 A8 8 0 1 0 ${w - 24} 26 A6.5 6.5 0 1 1 ${w - 34} 16 Z" fill="#F8DF8A"/>
        <g class="rpg-win-fx rpg-wx-twinkle" fill="#FFF8D6">
          <circle cx="28" cy="24" r="1.8"/><circle cx="62" cy="40" r="1.4"/><circle cx="96" cy="22" r="2.1"/>
          <circle cx="128" cy="34" r="1.5"/><circle cx="152" cy="48" r="1.7"/>
          ${isWide ? '<circle cx="188" cy="26" r="2"/><circle cx="218" cy="42" r="1.5"/>' : ''}
        </g>`;
    } else if (weatherId === 'firefly') {
      fx = `
        <g class="rpg-win-fx rpg-wx-firefly">
          <circle cx="32" cy="46" r="3.2" fill="#DDF58C" fill-opacity="0.88"/>
          <circle cx="74" cy="30" r="2.6" fill="#F6E58D" fill-opacity="0.82"/>
          <circle cx="116" cy="50" r="3.4" fill="#A6F0B8" fill-opacity="0.85"/>
          <circle cx="146" cy="34" r="2.4" fill="#DDF58C" fill-opacity="0.8"/>
          ${isWide ? '<circle cx="188" cy="44" r="3.2" fill="#F6E58D" fill-opacity="0.86"/><circle cx="216" cy="28" r="2.4" fill="#A6F0B8" fill-opacity="0.8"/>' : ''}
        </g>`;
    }

    // 窗棂手绘木框叠加
    const mullions = isWide
      ? `<line x1="80" y1="0" x2="80" y2="${h}" stroke="#18221D" stroke-width="2"/><line x1="160" y1="0" x2="160" y2="${h}" stroke="#18221D" stroke-width="2"/><line x1="0" y1="54" x2="${w}" y2="54" stroke="#18221D" stroke-width="1.6"/>`
      : `<line x1="${w / 2}" y1="0" x2="${w / 2}" y2="${h}" stroke="#18221D" stroke-width="2"/><line x1="0" y1="48" x2="${w}" y2="48" stroke="#18221D" stroke-width="1.5"/>`;

    return `<svg class="rpg-window-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${riverBg}${fx}${mullions}</svg>`;
  }

  /* ===== 16. 灵感盲盒奖池注册表 ===== */
  const BLIND_BOX_POOL = [
    { id: 'box-weather-galaxy',  kind: 'weather',   targetId: 'galaxy',          title: '限定天气 · 星河夜',       desc: '小屋窗外解锁璀璨银河星轨滤镜！' },
    { id: 'box-weather-firefly', kind: 'weather',   targetId: 'firefly',         title: '限定天气 · 萤火虫夏夜',   desc: '小屋窗外解锁森系流萤微光滤镜！' },
    { id: 'box-furn-frog',       kind: 'furniture', targetId: 'furn-rare-frog',  title: '稀有摆件 · 上岸招财小绿蛙', desc: '已放入小屋仓库，可在装修模式摆进房间！' },
    { id: 'box-furn-globe',      kind: 'furniture', targetId: 'furn-rare-globe', title: '稀有摆件 · 金陵星轨地球仪', desc: '已放入小屋仓库，可在装修模式摆进房间！' },
    { id: 'box-rest-coupon',     kind: 'coupon',    targetId: 'rest-coupon',     title: '零消费免罪休息券 ×1',     desc: '可自定义专属文案，心安理得享受无负罪感放空时光！' }
  ];

  /* ===== 17. 陪伴小猫「哈基米」5 套可爱手绘动作 SVG & 51 条分类语录库 ===== */
  const HAJIMI_MOOD_META = {
    idle:     { label: '🐾 摇尾巴眨眼中',     cls: 'mood-idle' },
    focus:    { label: '💤 炉边伴读打呼噜',   cls: 'mood-focus' },
    fitness:  { label: '💪 地板平板支撑中',   cls: 'mood-fitness' },
    victory:  { label: '🚩 举小绿旗欢呼中',   cls: 'mood-victory' },
    saturday: { label: '🌿 周六抱枕打滚中',   cls: 'mood-saturday' }
  };

  function renderHajimiSvg(mood = 'idle') {
    if (mood === 'focus') {
      // 专注计时时蜷在壁炉暖垫边打呼噜冒 Zzz
      return `<svg class="rpg-hajimi-svg mood-focus" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="哈基米打呼噜伴读">
        <ellipse cx="46" cy="65" rx="32" ry="8" fill="#E8D8BC" stroke="#18221D" stroke-width="1.8"/>
        <path d="M22 54 C20 37 32 30 48 31 C64 32 72 42 69 54 C66 62 56 64 44 64 C30 64 23 61 22 54 Z" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2"/>
        <path d="M58 58 C72 58 76 48 68 44" stroke="#18221D" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M24 38 L22 25 L32 32 M44 31 L50 24 L52 34" fill="#FAF6EC" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/>
        <path d="M29 45 Q33 48 37 45 M43 45 Q47 48 51 45" stroke="#18221D" stroke-width="2" stroke-linecap="round"/>
        <path d="M38 50 L40 52 L42 50" stroke="#18221D" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M27 56 Q41 60 54 55" stroke="#23533F" stroke-width="3" stroke-linecap="round"/>
        <g class="rpg-hajimi-zzz" fill="#23533F" font-weight="800">
          <text x="58" y="25" font-size="11">Z</text>
          <text x="69" y="18" font-size="9">z</text>
          <text x="77" y="13" font-size="7.5">z</text>
        </g>
      </svg>`;
    }

    if (mood === 'fitness') {
      // 健身/八段锦后戴运动绿发带在地板做迷你平板支撑
      return `<svg class="rpg-hajimi-svg mood-fitness" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="哈基米迷你平板支撑">
        <rect x="8" y="59" width="76" height="8" rx="4" fill="#A6CEB7" stroke="#18221D" stroke-width="1.8"/>
        <path d="M74 44 C82 40 84 32 79 28" stroke="#18221D" stroke-width="2.8" stroke-linecap="round"/>
        <rect x="34" y="38" width="40" height="15" rx="7.5" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2"/>
        <circle cx="27" cy="36" r="13" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2"/>
        <path d="M17 28 L15 16 L24 23 M33 23 L40 16 L39 28" fill="#FAF6EC" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/>
        <path d="M15 31 Q27 27 39 31" stroke="#23533F" stroke-width="3.4" stroke-linecap="round"/>
        <circle cx="22" cy="36" r="2" fill="#18221D"/><circle cx="31" cy="36" r="2" fill="#18221D"/>
        <path d="M25 41 H29" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M28 49 L26 60 H35 M66 52 L69 60 H74" stroke="#18221D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M44 19 C44 19 48 24 46 27 C44 29 41 27 44 19 Z" fill="#73B5C9" stroke="#18221D" stroke-width="1.2"/>
      </svg>`;
    }

    if (mood === 'victory') {
      // 击杀 Boss / 怪物时举着小绿旗冒星星
      return `<svg class="rpg-hajimi-svg mood-victory" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="哈基米举绿旗欢呼">
        <ellipse cx="42" cy="69" rx="22" ry="5" fill="#1D4D3A" fill-opacity="0.14"/>
        <path d="M57 57 C69 54 73 44 67 38" stroke="#18221D" stroke-width="2.8" stroke-linecap="round"/>
        <ellipse cx="42" cy="53" rx="16" ry="13" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2"/>
        <path d="M27 32 L24 17 L35 25 Q42 23 49 25 L60 17 L57 32 C60 39 56 46 42 46 C28 46 24 39 27 32 Z" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M33 34 L36 31 L39 34 M45 34 L48 31 L51 34" stroke="#18221D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M39 39 Q42 43 45 39" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M30 45 Q42 50 54 45 L49 51 L42 48 L35 51 Z" fill="#23533F" stroke="#18221D" stroke-width="1.4"/>
        <path d="M55 48 L67 36" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M67 48 V12" stroke="#6E4E34" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M67 13 L86 19 L67 27 Z" fill="#23533F" stroke="#18221D" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon class="rpg-hajimi-star" points="16,18 18,23 23,23 19,26 20,31 16,28 12,31 13,26 9,23 14,23" fill="#F6D169" stroke="#18221D" stroke-width="1.1"/>
        <polygon class="rpg-hajimi-star" points="78,34 79.5,37.5 83,38 80.2,40 81,43.5 78,41.5 75,43.5 75.8,40 73,38 76.5,37.5" fill="#F6D169" stroke="#18221D" stroke-width="1"/>
      </svg>`;
    }

    if (mood === 'saturday') {
      // 周六休战日抱着墨绿抱枕惬意打滚
      return `<svg class="rpg-hajimi-svg mood-saturday" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="哈基米周六抱枕打滚">
        <ellipse cx="46" cy="67" rx="28" ry="5" fill="#1D4D3A" fill-opacity="0.13"/>
        <rect x="26" y="34" width="38" height="24" rx="9" transform="rotate(-8 26 34)" fill="#2D624B" stroke="#18221D" stroke-width="2"/>
        <path d="M35 35 L39 56 M49 33 L53 54" stroke="#A6E3C5" stroke-width="1.4" stroke-dasharray="3 3"/>
        <circle cx="30" cy="40" r="14" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2"/>
        <path d="M18 32 L15 20 L25 27 M34 26 L41 19 L41 31" fill="#FAF6EC" stroke="#18221D" stroke-width="2" stroke-linejoin="round"/>
        <path d="M23 39 Q26 42 29 39 M33 38 Q36 41 39 38" stroke="#18221D" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M28 45 Q31 48 34 45" stroke="#18221D" stroke-width="1.7" stroke-linecap="round"/>
        <ellipse cx="56" cy="54" rx="14" ry="9" fill="#FAF6EC" stroke="#18221D" stroke-width="2"/>
        <path d="M40 46 Q48 48 52 44 M68 50 C76 47 78 39 73 35" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M62 18 C62 15 66 14 68 17 C70 14 74 15 74 18 C74 22 68 26 68 26 C68 26 62 22 62 18 Z" fill="#E27D6A" stroke="#18221D" stroke-width="1.3"/>
      </svg>`;
    }

    // 默认 idle：日常摇尾巴眨眼
    return `<svg class="rpg-hajimi-svg mood-idle" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="陪伴小猫哈基米">
      <ellipse cx="44" cy="69" rx="23" ry="5" fill="#1D4D3A" fill-opacity="0.14"/>
      <path class="rpg-hajimi-tail" d="M60 58 C73 56, 78 43, 70 37" stroke="#18221D" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="42" cy="52" rx="19" ry="14" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2"/>
      <path d="M31 41 Q36 46 41 41" fill="#E0A96D" opacity="0.75"/>
      <path d="M26 32 L23 16 L35 24 Q42 22 49 24 L61 16 L58 32 C61 38 58 47 42 47 C26 47 23 38 26 32 Z" fill="#FAF6EC" stroke="#18221D" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M26 27 L25 20 L32 24 Z" fill="#E8A598"/>
      <path d="M58 27 L59 20 L52 24 Z" fill="#E8A598"/>
      <path d="M37 24 Q42 29 47 24" stroke="#B08A4A" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M29 45 Q42 50 55 45 L50 51 L42 48 L34 51 Z" fill="#23533F" stroke="#18221D" stroke-width="1.5" stroke-linejoin="round"/>
      <g class="rpg-hajimi-eyes">
        <circle cx="35" cy="35" r="2.4" fill="#18221D"/>
        <circle cx="49" cy="35" r="2.4" fill="#18221D"/>
      </g>
      <path d="M40 39 L42 41 L44 39" stroke="#18221D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M20 36 H27 M19 40 H27 M57 36 H64 M57 40 H65" stroke="#18221D" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;
  }

  /* 51 条情境分类语录库（清晨/深夜/下雨/下雪/专注结束/健身/周六休战/买新家具/摸头/投喂） */
  const HAJIMI_QUOTES = {
    morning: [
      '早安绿老头！窗外阳光刚好，先来一杯温水再轻击破冰 25 分钟喵☀️！',
      '清晨第一缕光落进草稿纸，今天也极其稳健喵！',
      '哈基米伸了个三米长的懒腰：早起的猫猫有高分和小鱼干吃喵🐾！',
      '借贷必相等，早起必从容，今天慢慢按序推进就好喵～',
      '新的一天开始啦，先把手机静音结界展开，我们稳稳起航喵🌿！'
    ],
    night: [
      '夜深啦绿老头，点盏暖黄台灯收个尾，早睡也是超强的备考技能喵🌙！',
      '今天已经攒下不少真本事啦，剩下的难题留给明天的自己盘它喵～',
      '深夜静蓝最适合轻轻合上草稿本，哈基米已经帮你把被窝踩暖啦🐾！',
      '不要熬夜透支血条哦，守住睡眠又涨经验，赢麻了喵✨！',
      '晚安序曲响起，今天也辛苦你啦，明早醒来再继续打怪喵💤！'
    ],
    rain: [
      '窗外江南细雨沙沙响，配上壁炉白噪音，刷高数简直像拍文艺电影喵🌧️！',
      '下雨天最适合窝在小屋听雨声，哈基米负责在窗台替你数雨滴喵～',
      '雷雨夜读超有安全感！墨绿护墙板配一杯热温水，稳心抗内耗喵☔！',
      '雨丝斜斜划过拱形窗，你的专注值正在悄咪咪飙升喵✨！',
      '听着雨声写分录，连借贷平衡都变得温柔起来啦喵🐾！'
    ],
    snow: [
      '金陵飘雪啦！哈基米把梅花小脚印踩在窗台上给你加油喵❄️！',
      '下雪天壁炉烧得旺旺的，咱俩在暖呼呼的小屋里稳步蓄力喵🔥！',
      '瑞雪兆丰年，也兆你 2029 一举跨过 450 南审录取金线喵⛄！',
      '窗外雪花慢慢飘，屋里草稿纸沙沙响，这就是最踏实的岁月喵～',
      '冷空气靠近也别怕，搓搓手喝口热水，哈基米给你当暖手宝喵🐾！'
    ],
    focusEnd: [
      '叮咚！这轮专注稳稳落袋，今天也极其稳健喵🎉！',
      '实打实的分钟数已经刻进流水账本，又离秦淮大平层近了一步喵🏠！',
      '刚刚专注的样子超帅气！哈基米举起小绿旗疯狂摇摆喵🚩！',
      '守住专注又赚买房喵币，零内耗纯收益，赢麻了喵✨！',
      '快站起来眺望远处 20 秒、喝口墨绿玻璃杯温水，再决定下一轮喵💧！'
    ],
    fitness: [
      '八段锦 / 平板支撑打卡成功！哈基米也在地板跟着颤巍巍撑了三秒喵💪！',
      '永久 Max HP 又涨啦！身体才是通往南审的最硬核底盘喵💚！',
      '低电量保底也超级棒，只要动起来就是满分胜利喵🐾！',
      '精力护盾展开！高数和财经难题看到你的体魄值都要退后三步喵✨！',
      '动完浑身舒坦，哈基米给你翻个软乎乎的小肚皮当奖励喵～'
    ],
    saturday: [
      '周六法定全休日到啦！结界已展开，今天就心安理得抱枕打滚放空喵🌿！',
      '周六绝不刷日常怪！去晒太阳、散散步、吃顿喜欢的饭吧喵☀️！',
      '会休息的旅人才走得最远，今天允许自己彻底把发条松下来喵～',
      '哈基米已经把抱枕叼好啦，周六就是零负罪感充电专场喵🛋️！',
      '即使什么学习也不做也不会扣一滴血，这就是此间纪元的温柔喵💛！'
    ],
    buyFurniture: [
      '哇塞添置新家当啦！快点【进入装修模式】摆进小屋欣赏一下喵🛋️！',
      '零真钱消耗，全靠学习赚喵币置业，守住钱包又涨经验，赢麻了喵🪙！',
      '小屋越来越有书香气息啦，又离独栋花园洋房近了一大步喵🏡！',
      '哈基米已经抢先在新家具上蹭了蹭脸，宣布认证通过喵🐾！',
      '每一件手绘摆件都是你专注时光的实体勋章，太有成就感啦喵✨！'
    ],
    pat: [
      '呼噜呼噜～被摸头啦！今天翻开书就已经赢过昨天的犹豫啦喵！',
      '摸摸头回血 +999！顺手端起墨绿铜章玻璃杯喝口温水喵💧！',
      '高数卡壳不丢人，抓进错题小怪笼子里慢慢盘它喵👾！',
      '借贷必相等，付出必留痕，哈基米在草稿纸上替你踩梅花印啦🐾！',
      '今天也极其稳健喵！不跟别人卷焦虑，只按自己的节律往前走～',
      '南审校门的梧桐树已经在等你啦，咱们一步一脚印慢慢走过去喵🌿！'
    ],
    feed: [
      '嗷呜一口炫掉小鱼干！亲密度飙升，哈基米把肚皮翻给你揉喵🐟！',
      '嘎嘣脆的小鱼干最香啦！今天一定保佑你刷题手感丝滑如风喵✨！',
      '谢谢绿老头投喂！吃饱喝足继续替你守着 450 分金线阵地喵🛡️！',
      '小鱼干入账，快乐翻倍！哈基米给你送上双倍呼噜治愈波喵💛！',
      '囤货玻璃罐又立功啦，等买上大平层我们还要建三层猫爬架喵🏠！'
    ]
  };

  const HAJIMI_SVG = renderHajimiSvg('idle');
  const HAJIMI_PAT_LINES = HAJIMI_QUOTES.pat;

  /* ===== 18. 冒险原野全屏手绘背景、主角战斗态与大尺寸 Boss 舞台立绘 ===== */
  function renderFieldBgSvg(isSat = false) {
    const skyTop = isSat ? '#F6E8CA' : '#DCEBE6';
    const skyMid = isSat ? '#F9F3E1' : '#F3F1E5';
    const skyBot = isSat ? '#F4ECD6' : '#F7F3E7';
    const sunColor = isSat ? '#F7C96B' : '#F9DF8B';
    const hillFar = isSat ? '#9EC1A3' : '#8CB59B';
    const hillMid = isSat ? '#6FA07F' : '#53866B';
    const hillNear = isSat ? '#4B7D60' : '#35694F';

    return `<svg class="rpg-field-bg-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="rpgFieldSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}"/>
          <stop offset="58%" stop-color="${skyMid}"/>
          <stop offset="100%" stop-color="${skyBot}"/>
        </linearGradient>
        <linearGradient id="rpgMeadowGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#DCE7D5"/>
          <stop offset="100%" stop-color="#C9DAC2"/>
        </linearGradient>
      </defs>

      <!-- 草稿纸淡彩天空 -->
      <rect width="1200" height="675" fill="url(#rpgFieldSky)"/>
      <g stroke="#2C4A3C" stroke-opacity="0.045" stroke-width="1">
        <line x1="0" y1="84" x2="1200" y2="84"/><line x1="0" y1="168" x2="1200" y2="168"/>
        <line x1="0" y1="252" x2="1200" y2="252"/><line x1="0" y1="336" x2="1200" y2="336"/>
      </g>

      <!-- 暖阳与周六休战结界柔和光环 -->
      <circle cx="930" cy="128" r="54" fill="${sunColor}" fill-opacity="0.30"/>
      <circle cx="930" cy="128" r="34" fill="${sunColor}" stroke="#18221D" stroke-width="2" stroke-opacity="0.55"/>
      ${isSat ? `<path d="M770 210 A170 170 0 0 1 1090 210" fill="none" stroke="#E5B95C" stroke-width="4" stroke-dasharray="10 8" stroke-opacity="0.65"/>` : ''}

      <!-- 慢飘手绘云朵 -->
      <g class="rpg-field-clouds" fill="#FCFBF6" stroke="#18221D" stroke-width="1.8" stroke-opacity="0.48" stroke-linejoin="round">
        <path d="M126 142 C126 125 148 117 166 125 C177 106 212 108 220 128 C238 128 244 146 230 152 H134 C120 152 120 142 126 142 Z"/>
        <path d="M510 112 C510 98 529 92 544 98 C554 82 586 84 594 102 C610 102 615 117 602 122 H516 C504 122 504 112 510 112 Z"/>
        <path d="M792 178 C792 167 807 162 819 167 C827 155 852 156 858 170 C871 170 875 182 864 186 H797 C788 186 788 178 792 178 Z"/>
      </g>

      <!-- 远方祖母绿层叠山丘 -->
      <path d="M-20 430 Q180 280 410 375 T860 345 T1220 390 V675 H-20 Z" fill="${hillFar}" fill-opacity="0.45" stroke="#18221D" stroke-width="1.8" stroke-opacity="0.32"/>
      <path d="M-20 465 Q230 335 490 420 T980 395 T1220 445 V675 H-20 Z" fill="${hillMid}" fill-opacity="0.52" stroke="#18221D" stroke-width="2" stroke-opacity="0.38"/>

      <!-- 远处小木屋剪影（左山坡） -->
      <g transform="translate(152, 332)" stroke="#18221D" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <path d="M46 -4 Q50 -14 45 -22 M54 -8 Q58 -16 54 -24" fill="none" stroke-opacity="0.38"/>
        <rect x="44" y="0" width="9" height="18" fill="#8C6747"/>
        <polygon points="0,26 32,0 64,26" fill="#23533F"/>
        <rect x="8" y="26" width="48" height="32" fill="#F5EEDB"/>
        <rect x="25" y="39" width="12" height="19" rx="6" fill="#8C6747"/>
        <circle cx="17" cy="37" r="4.5" fill="#F7D982"/>
        <circle cx="47" cy="37" r="4.5" fill="#F7D982"/>
      </g>

      <!-- 远景小树点缀 -->
      <g stroke="#18221D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M112 400 V372 M112 346 C98 358 98 378 112 378 C126 378 126 358 112 346 Z" fill="#2D624B"/>
        <path d="M242 406 V382 M242 360 C230 370 230 386 242 386 C254 386 254 370 242 360 Z" fill="#3B7A5E"/>
        <path d="M1050 402 V372 M1050 344 C1034 358 1034 380 1050 380 C1066 380 1066 358 1050 344 Z" fill="#23533F"/>
        <path d="M1092 414 V388 M1092 366 C1080 376 1080 392 1092 392 C1104 392 1104 376 1092 366 Z" fill="#3B7A5E"/>
      </g>

      <!-- 近景开阔草坪 -->
      <path d="M-20 458 Q360 418 700 444 T1220 448 V675 H-20 Z" fill="url(#rpgMeadowGrad)" stroke="#18221D" stroke-width="2.2" stroke-opacity="0.58"/>

      <!-- 蜿蜒手绘草地小路 -->
      <path d="M170 434 Q285 456 365 496 Q490 554 650 538 Q845 516 1060 592 L1220 675 H760 Q630 595 450 582 Q245 568 120 456 Z" fill="#EFE6D0" fill-opacity="0.88" stroke="#18221D" stroke-width="1.8" stroke-opacity="0.42"/>
      <path d="M360 526 Q520 562 720 556" fill="none" stroke="#B7A480" stroke-width="2" stroke-dasharray="10 10" stroke-linecap="round"/>

      <!-- 路标木牌 -->
      <g transform="translate(566, 376)" stroke="#18221D" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <line x1="22" y1="20" x2="22" y2="74" stroke="#6E4E34" stroke-width="4.5"/>
        <line x1="22" y1="20" x2="22" y2="74" stroke="#18221D" stroke-width="1.8"/>
        <path d="M4 22 H46 L56 32 L46 42 H4 Z" fill="#DFC493"/>
        <text x="27" y="35.5" text-anchor="middle" font-size="9.5" fill="#18221D" font-weight="700" stroke="none">${isSat ? '休战日' : 'NAU 450'}</text>
      </g>

      <!-- 近景手绘草丛与小花 -->
      <g stroke="#1E523D" stroke-width="2" stroke-linecap="round" fill="none">
        <path d="M84 554 L78 538 M84 554 L86 534 M84 554 L93 540"/>
        <path d="M448 486 L443 474 M448 486 L450 471 M448 486 L456 476"/>
        <path d="M984 510 L978 494 M984 510 L987 492 M984 510 L994 497"/>
        <path d="M1112 584 L1106 568 M1112 584 L1115 566 M1112 584 L1122 572"/>
      </g>
      <circle cx="96" cy="542" r="3.5" fill="#F6D169" stroke="#18221D" stroke-width="1.2"/>
      <circle cx="1010" cy="498" r="3.2" fill="#E89B8B" stroke="#18221D" stroke-width="1.2"/>
      <circle cx="462" cy="476" r="3" fill="#FAF6EC" stroke="#18221D" stroke-width="1.2"/>
      <path d="M-20 622 Q240 582 560 618 T1220 606 V675 H-20 Z" fill="${hillNear}" fill-opacity="0.16"/>
    </svg>`;
  }

  function renderHeroCombatSvg(stage, isFocusing = false) {
    const base = renderHeroSvg(stage);
    if (!isFocusing) return base;
    // 专注战斗态：追加手绘挥笔破甲弧光与墨绿星芒
    const slash = `
      <g class="rpg-combat-slash">
        <path d="M98 22 C116 36, 120 62, 104 82" stroke="#E5B95C" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="10 5"/>
        <path d="M106 32 C121 44, 123 64, 111 78" stroke="#1E523D" stroke-width="2" stroke-linecap="round"/>
        <polygon points="116,18 118,23 123,23 119,26 120,31 116,28 112,31 113,26 109,23 114,23" fill="#F6D169" stroke="#18221D" stroke-width="1"/>
      </g></svg>`;
    return base.replace('</svg>', slash).replace('class="rpg-hero-svg"', 'class="rpg-hero-svg is-fighting"');
  }

  function renderTargetMonsterSvg(target) {
    const id = String(target?.id || '');
    // 1. 每日英语小怪：复用其精美手绘 SVG
    if (id.startsWith('daily:')) {
      const dm = DAILY_ENGLISH_MONSTERS.find(m => m.name === target.name) || DAILY_ENGLISH_MONSTERS[0];
      return dm.svg.replace('<svg ', '<svg class="rpg-stage-monster-svg" ');
    }

    // 2. 专转本终极三核大魔王：手绘三核城堡墨绿巨龙
    if (id === 'boss-transfer-2029') {
      return `<svg class="rpg-stage-monster-svg is-boss" viewBox="0 0 180 164" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="江苏专转本终极魔王">
        <ellipse cx="90" cy="150" rx="58" ry="10" fill="#18221D" fill-opacity="0.16"/>
        <!-- 展开手绘双翼 -->
        <path d="M46 84 C14 58 8 34 26 24 C36 40 48 48 58 60" fill="#23533F" stroke="#18221D" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M134 84 C166 58 172 34 154 24 C144 40 132 48 122 60" fill="#23533F" stroke="#18221D" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- 魔王身躯与皇冠 -->
        <path d="M52 142 L46 72 C46 50 64 38 90 38 C116 38 134 50 134 72 L128 142 Z" fill="#2D624B" stroke="#18221D" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="64,42 72,18 84,34 90,14 96,34 108,18 116,42" fill="#E5B95C" stroke="#18221D" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- 威风又可爱的眉眼 -->
        <circle cx="74" cy="68" r="6" fill="#FAF6EC" stroke="#18221D" stroke-width="2"/>
        <circle cx="106" cy="68" r="6" fill="#FAF6EC" stroke="#18221D" stroke-width="2"/>
        <circle cx="74" cy="68" r="2.6" fill="#18221D"/><circle cx="106" cy="68" r="2.6" fill="#18221D"/>
        <path d="M64 58 L81 63 M116 58 L99 63" stroke="#18221D" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M76 83 Q90 91 104 83" stroke="#18221D" stroke-width="2.2" stroke-linecap="round"/>
        <!-- 胸前三核能量宝石：高数(蓝) / 财经(金) / 英语(翠) -->
        <rect x="57" y="98" width="66" height="28" rx="9" fill="#FAF6EC" stroke="#18221D" stroke-width="2"/>
        <circle cx="72" cy="112" r="7.5" fill="#385E82" stroke="#18221D" stroke-width="1.6"/>
        <circle cx="90" cy="112" r="8.5" fill="#D9A84E" stroke="#18221D" stroke-width="1.6"/>
        <circle cx="108" cy="112" r="7.5" fill="#235E46" stroke="#18221D" stroke-width="1.6"/>
        <text x="72" y="115" text-anchor="middle" font-size="7.5" fill="#FFF" font-weight="700">数</text>
        <text x="90" y="115" text-anchor="middle" font-size="8" fill="#18221D" font-weight="800">财</text>
        <text x="108" y="115" text-anchor="middle" font-size="7.5" fill="#FFF" font-weight="700">英</text>
      </svg>`;
    }

    // 3. CET-4 四连刷分塔
    if (id === 'boss-cet4-tower') {
      return `<svg class="rpg-stage-monster-svg" viewBox="0 0 160 156" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="CET-4 四连刷分塔">
        <ellipse cx="80" cy="144" rx="46" ry="8" fill="#18221D" fill-opacity="0.14"/>
        <polygon points="44,140 50,112 110,112 116,140" fill="#E8DFC8" stroke="#18221D" stroke-width="2.2"/>
        <polygon points="50,112 56,84 104,84 110,112" fill="#DFECE4" stroke="#18221D" stroke-width="2.2"/>
        <polygon points="56,84 62,56 98,56 104,84" fill="#F4E8C9" stroke="#18221D" stroke-width="2.2"/>
        <polygon points="52,56 80,22 108,56" fill="#23533F" stroke="#18221D" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="80,8 83,15 90,15 84,19 86,26 80,22 74,26 76,19 70,15 77,15" fill="#F6D169" stroke="#18221D" stroke-width="1.4"/>
        <text x="80" y="75" text-anchor="middle" font-size="11" fill="#18221D" font-weight="800">CET-4</text>
        <text x="80" y="102" text-anchor="middle" font-size="10" fill="#1E523D" font-weight="700">×17%</text>
        <circle cx="71" cy="126" r="2.6" fill="#18221D"/><circle cx="89" cy="126" r="2.6" fill="#18221D"/>
        <path d="M76 132 Q80 136 84 132" stroke="#18221D" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`;
    }

    // 4. 驾照 C2 可爱复古小车怪
    if (id === 'boss-driver-c2') {
      return `<svg class="rpg-stage-monster-svg" viewBox="0 0 160 144" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="驾照 C2">
        <ellipse cx="80" cy="126" rx="54" ry="8" fill="#18221D" fill-opacity="0.14"/>
        <path d="M36 74 L48 44 H112 L124 74 Z" fill="#D5E5DB" stroke="#18221D" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="22" y="72" width="116" height="36" rx="12" fill="#2D624B" stroke="#18221D" stroke-width="2.4"/>
        <circle cx="48" cy="110" r="14" fill="#2A302D" stroke="#18221D" stroke-width="2.4"/><circle cx="48" cy="110" r="6" fill="#FAF6EC"/>
        <circle cx="112" cy="110" r="14" fill="#2A302D" stroke="#18221D" stroke-width="2.4"/><circle cx="112" cy="110" r="6" fill="#FAF6EC"/>
        <circle cx="34" cy="86" r="5" fill="#F8DE7E" stroke="#18221D" stroke-width="1.6"/>
        <text x="80" y="93" text-anchor="middle" font-size="14" fill="#FAF6EC" font-weight="800">C2</text>
      </svg>`;
    }

    // 5. 错题小怪：手绘草稿纸墨团精灵
    if (id.startsWith('wrong-')) {
      return `<svg class="rpg-stage-monster-svg" viewBox="0 0 150 144" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="错题小怪">
        <ellipse cx="75" cy="130" rx="38" ry="7" fill="#18221D" fill-opacity="0.14"/>
        <path d="M40 108 C32 76 42 42 75 38 C108 34 118 72 110 108 C102 122 52 124 40 108 Z" fill="#FAF6EC" stroke="#18221D" stroke-width="2.5"/>
        <path d="M52 54 L66 64 M66 54 L52 64 M84 54 L98 64 M98 54 L84 64" stroke="#B64937" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M62 86 Q75 78 88 86" stroke="#18221D" stroke-width="2.2" stroke-linecap="round"/>
        <text x="75" y="106" text-anchor="middle" font-size="11" fill="#385E82" font-weight="700">∫ dx = ?</text>
      </svg>`;
    }

    // 6. 其他考证 Boss / 期末 6 科怪：手绘盾牌卷轴守卫
    const isFinance = /会计|财|CPA|税务/.test(target?.name || '');
    const isPe = /八段锦|体育/.test(target?.name || '');
    const bodyFill = isFinance ? '#E5C47C' : isPe ? '#7AB58F' : '#8EB0C9';
    const emblem = isFinance ? '¥' : isPe ? '☯' : '★';
    return `<svg class="rpg-stage-monster-svg" viewBox="0 0 156 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="副本守卫">
      <ellipse cx="78" cy="136" rx="44" ry="8" fill="#18221D" fill-opacity="0.14"/>
      <path d="M38 42 C38 28 118 28 118 42 V92 C118 114 96 126 78 132 C60 126 38 114 38 92 Z" fill="${bodyFill}" stroke="#18221D" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="46" y="46" width="64" height="32" rx="8" fill="#FAF6EC" stroke="#18221D" stroke-width="2"/>
      <circle cx="64" cy="62" r="4" fill="#18221D"/><circle cx="92" cy="62" r="4" fill="#18221D"/>
      <path d="M72 70 Q78 75 84 70" stroke="#18221D" stroke-width="2" stroke-linecap="round"/>
      <circle cx="78" cy="102" r="14" fill="#FAF6EC" stroke="#18221D" stroke-width="2"/>
      <text x="78" y="107" text-anchor="middle" font-size="15" fill="#18221D" font-weight="800">${emblem}</text>
      <path d="M26 74 L38 68 M130 74 L118 68" stroke="#18221D" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`;
  }

  global.SUIWIND_RPG_DATA = {
    LEVEL_TITLES,
    renderHeroSvg,
    renderHeroCombatSvg,
    renderFieldBgSvg,
    renderTargetMonsterSvg,
    ARTIFACTS_DEFAULT,
    FITNESS_MODES,
    DAILY_ENGLISH_MONSTERS,
    TERM_MONSTERS_PRESETS,
    BOSS_PRESETS,
    SKILL_TREE_LINES,
    FOCUS_STELE_TEXT,
    FOCUS_STELE_NOTE,
    TAVERN_SIDE_QUESTS_DEFAULT,
    HOUSE_TIERS,
    WALLPAPER_STYLES,
    FLOOR_STYLES,
    SHOP_GROUPS,
    SHOP_CATALOG,
    TROPHY_REGISTRY,
    WEATHER_PRESETS,
    renderWeatherWindowSvg,
    BLIND_BOX_POOL,
    HAJIMI_MOOD_META,
    renderHajimiSvg,
    HAJIMI_QUOTES,
    HAJIMI_SVG,
    HAJIMI_PAT_LINES
  };
})(window);
