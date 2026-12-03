/* 苏伊温德日历 · 此间纪元（静态注册表与二次元 Q 版分级建模库 V4）
 * 模块化数据清单：
 *   - LEVEL_TITLES (12阶高端称号) / renderHeroSvg (12阶进阶二次元 Q 版分层 SVG 建模)
 *   - ARTIFACTS_DEFAULT (3槽实物法器) / FITNESS_MODES / DAILY_ENGLISH_MONSTERS
 *   - TERM_MONSTERS_PRESETS (期末6科) / BOSS_PRESETS (全阶段Boss) / SKILL_TREE_LINES
 *   - HOUSE_TIERS (5阶房产层次) / WALLPAPER_STYLES (5款) / FLOOR_STYLES (4款)
 *   - SHOP_GROUPS (6大商店分类) / SHOP_CATALOG (手绘家具库：含常规与盲盒稀有)
 *   - WEATHER_PRESETS & renderWeatherWindowSvg (6种拱形/落地窗动态天气)
 *   - renderHajimiSvg (小猫 5 套动作态) & HAJIMI_QUOTES (10情境暖心语录)
 */
(function (global) {
  'use strict';

  /* ===== 1. 主角 12 阶成长称号（Lv.1 ～ Lv.96+，逐阶进化视觉建模） ===== */
  const LEVEL_TITLES = [
    {
      minLv: 1, tier: 1, id: 'lv-01', stage: 1,
      title: '初入青冥',
      weaponName: '百乐 S20 红木笔 · 学院立领短外套',
      outfitNote: '墨绿香槟金滚边学院风立领短外套配修身炭黑长裤，右手执百乐 S20 红木笔，左手腕佩绿檀南红手串，轻装启程。',
      desc: '青冥初启，落笔有声，一切笃定皆从第一页草稿开始。'
    },
    {
      minLv: 5, tier: 2, id: 'lv-05', stage: 1,
      title: '执笔问道',
      weaponName: '墨绿短斗篷 · 笔尖初辉',
      outfitNote: '解锁墨绿镶金利落短斗篷，红木笔尖凝起清浅金芒，行止渐具锋芒。',
      desc: '把散落的光阴收拢笔端，于寂静处问出自己的节奏。'
    },
    {
      minLv: 10, tier: 3, id: 'lv-10', stage: 1,
      title: '明心见微',
      weaponName: '鎏金领徽 · 木火手串微光',
      outfitNote: '领口缀香槟鎏金领徽，左手绿檀南红手串浮现温润木火微光环。',
      desc: '心神澄明，洞见细微，有借必有贷，心境亦如账目清朗。'
    },
    {
      minLv: 16, tier: 4, id: 'lv-16', stage: 2,
      title: '破妄行者',
      weaponName: '鎏金肩章风衣 · 银翠笔弧',
      outfitNote: '换装剪裁利落的墨绿鎏金肩章修身长风衣，笔锋挥洒银翠破妄光弧。',
      desc: '斩断多余焦虑与杂念，笔锋所至之处，迷雾自散。'
    },
    {
      minLv: 23, tier: 5, id: 'lv-23', stage: 2,
      title: '星轨推演师',
      weaponName: '悬浮金色星轨 · 推演星点',
      outfitNote: '周身环绕倾斜悬浮的香槟金色星轨与微芒星点，层次感立体呈现。',
      desc: '极限、导数与二重积分化作指尖星轨，逻辑井然有序。'
    },
    {
      minLv: 31, tier: 6, id: 'lv-31', stage: 2,
      title: '衡理执掌',
      weaponName: '墨绿高定风衣 · 鎏金衡理徽',
      outfitNote: '进阶祖母绿金线滚边高定修身风衣与金扣短靴，胸前与衣摆浮现衡理菱金徽记。',
      desc: '会计、财管与法理三环相扣，胸中自有衡平万物的尺规。'
    },
    {
      minLv: 41, tier: 7, id: 'lv-41', stage: 3,
      title: '凌云破阵',
      weaponName: '青金流光披风 · 翡翠剑意环',
      outfitNote: '披挂飘逸青金流光长披风，红木笔周身缠绕灵动翡翠流光环。',
      desc: '长风起于袖底，四级与三科壁垒皆可从容破阵。'
    },
    {
      minLv: 51, tier: 8, id: 'lv-51', stage: 3,
      title: '玄枢镇岳',
      weaponName: '古金符文光轮 · 玄玉肩饰',
      outfitNote: '背后初成缓缓旋转的古金符文光轮，肩饰玄玉金纹，翠瞳泛起微金星芒。',
      desc: '以定力镇守核心壁垒，理论与实务双核交融，波澜不惊。'
    },
    {
      minLv: 63, tier: 9, id: 'lv-63', stage: 3,
      title: '青云破壁',
      weaponName: '鎏金月桂冠 · 翠金星河拖尾',
      outfitNote: '短发间加冕精致鎏金月桂轻冠，身后流转翠金星河光带拖尾。',
      desc: '目光越过录取金线，每一笔长久积累都在此刻汇成青云。'
    },
    {
      minLv: 75, tier: 10, id: 'lv-75', stage: 3,
      title: '玉京大司命',
      weaponName: '光羽星辰 · 玉京星冕长风衣',
      outfitNote: '舒展半透明洁白鎏金双翼光羽，星辰点缀修身风衣衣袂，眼底浮现鎏金星芒。',
      desc: '自持节律、掌管此间秩序，秦淮灯火与远山正为你而亮。'
    },
    {
      minLv: 86, tier: 11, id: 'lv-86', stage: 3,
      title: '万象裁决者',
      weaponName: '双层星穹阵 · 浮空翡翠棱晶',
      outfitNote: '背后展开双重星穹法阵，四枚璀璨翡翠金棱晶悬浮守卫周身。',
      desc: '穿透阶段迷雾，以专业主义与清醒意志裁决万象难题。'
    },
    {
      minLv: 96, tier: 12, id: 'lv-96', stage: 3,
      title: '此间主宰 · 万星朝宗',
      weaponName: '鎏金王冠 · 悬空赤金圣笔 · 日冕星环',
      outfitNote: '终极神阶形态：鎏金王冠、翠瞳眼底鎏金星芒、拖地星穹流光大氅、悬空绽放赤金光芒的圣化百乐 S20 红木笔、宏大旋转日冕星环与漂浮翡翠晶体光晕。',
      desc: '生命如暗室，不妨我明写春诗。万星朝宗，此间由你主宰。'
    }
  ];

  /* ===== 2. 12 阶精致二次元 Q 版（Chibi）分层矢量建模 ===== */
  let heroSvgUid = 0;

  function resolveHeroTier(tierOrStage) {
    if (tierOrStage && typeof tierOrStage === 'object') {
      if (tierOrStage.tier) return Math.max(1, Math.min(12, Math.round(Number(tierOrStage.tier))));
      if (tierOrStage.level) {
        let found = 1;
        for (const t of LEVEL_TITLES) { if (tierOrStage.level >= t.minLv) found = t.tier; }
        return found;
      }
    }
    const n = Math.round(Number(tierOrStage) || 1);
    return Math.max(1, Math.min(12, n));
  }

  function renderHeroSvg(tierOrStage = 1, opts = {}) {
    const tier = resolveHeroTier(tierOrStage);
    const isDivine = tier >= 12;
    const isHighStar = tier >= 8;
    const isAvatar = !!opts.avatarOnly;
    const isFighting = !!opts.isFighting;
    const p = `ch${++heroSvgUid}_`;
    const titleMeta = LEVEL_TITLES[tier - 1] || LEVEL_TITLES[0];

    // 1. 地面光影与高阶脚下星阵
    const groundLayer = `
      <ellipse cx="110" cy="219" rx="${tier >= 12 ? 62 : tier >= 7 ? 48 : 38}" ry="${tier >= 12 ? 10 : 7}" fill="url(#${p}shadow)"/>
      ${tier >= 8 ? `
        <g class="rpg-chibi-aura-pulse" opacity="${isDivine ? 0.92 : 0.56}">
          <ellipse cx="110" cy="218" rx="${isDivine ? 68 : 48}" ry="${isDivine ? 13 : 9}" fill="none" stroke="url(#${p}gold)" stroke-width="${isDivine ? 1.8 : 1.3}" stroke-dasharray="${isDivine ? '8 4 2 4' : '6 5'}"/>
          ${tier >= 11 ? `<ellipse cx="110" cy="218" rx="${isDivine ? 54 : 37}" ry="${isDivine ? 9 : 6.5}" fill="none" stroke="#8CE0B8" stroke-width="1.1" stroke-opacity="0.78"/>` : ''}
        </g>` : ''}`;

    // 2. 背后日冕 / 古金符文光轮 / 光羽双翼 / 星河拖尾 / 倾斜星轨后段
    const divineBackdrop = isDivine ? `
      <circle cx="110" cy="116" r="94" fill="url(#${p}divineGlow)" class="rpg-chibi-aura-pulse"/>
      <g class="rpg-chibi-corona-spin">
        <circle cx="110" cy="116" r="84" fill="none" stroke="url(#${p}goldBright)" stroke-width="2.1" stroke-dasharray="14 6 3 6"/>
        <circle cx="110" cy="116" r="76" fill="none" stroke="#F8E4A8" stroke-width="0.95" stroke-opacity="0.7"/>
        ${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => {
          const rad = deg * Math.PI / 180;
          const x1 = (110 + Math.cos(rad) * 76).toFixed(1), y1 = (116 + Math.sin(rad) * 76).toFixed(1);
          const x2 = (110 + Math.cos(rad) * (deg % 60 === 0 ? 92 : 85)).toFixed(1), y2 = (116 + Math.sin(rad) * (deg % 60 === 0 ? 92 : 85)).toFixed(1);
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#F6D57A" stroke-width="${deg % 60 === 0 ? 2 : 1.1}" stroke-linecap="round"/>`;
        }).join('')}
        ${[0, 90, 180, 270].map(deg => {
          const rad = deg * Math.PI / 180;
          const cx = (110 + Math.cos(rad) * 84).toFixed(1), cy = (116 + Math.sin(rad) * 84).toFixed(1);
          return `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#FFF7D6" stroke="#C49334" stroke-width="1"/>`;
        }).join('')}
      </g>` : '';

    const runicHalo = tier >= 8 ? `
      <g class="rpg-chibi-halo-spin" opacity="${isDivine ? 0.96 : tier >= 11 ? 0.88 : 0.76}">
        <circle cx="110" cy="114" r="${isDivine ? 60 : 54}" fill="none" stroke="url(#${p}gold)" stroke-width="${isDivine ? 2.4 : 1.8}"/>
        <circle cx="110" cy="114" r="${isDivine ? 51 : 46}" fill="none" stroke="url(#${p}gold)" stroke-width="1" stroke-dasharray="4 4"/>
        ${[0, 45, 90, 135, 180, 225, 270, 315].map(deg => {
          const rad = deg * Math.PI / 180;
          const rOuter = isDivine ? 66 : 59;
          const rInner = isDivine ? 51 : 46;
          const x1 = (110 + Math.cos(rad) * rInner).toFixed(1), y1 = (114 + Math.sin(rad) * rInner).toFixed(1);
          const x2 = (110 + Math.cos(rad) * rOuter).toFixed(1), y2 = (114 + Math.sin(rad) * rOuter).toFixed(1);
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#EBC975" stroke-width="1.35" stroke-linecap="round"/>`;
        }).join('')}
        ${tier >= 11 ? `
          <polygon points="110,50 115,58 110,64 105,58" fill="#A4E8C6" stroke="#C59638" stroke-width="0.9"/>
          <polygon points="110,178 115,170 110,164 105,170" fill="#A4E8C6" stroke="#C59638" stroke-width="0.9"/>
          <polygon points="46,114 54,109 60,114 54,119" fill="#A4E8C6" stroke="#C59638" stroke-width="0.9"/>
          <polygon points="174,114 166,109 160,114 166,119" fill="#A4E8C6" stroke="#C59638" stroke-width="0.9"/>` : ''}
      </g>` : '';

    const lightWings = tier >= 10 ? `
      <g class="rpg-chibi-wing-float" opacity="${isDivine ? 0.94 : 0.84}">
        <path d="M90 132 L62 111 L25 117 L48 131 L30 144 L56 146 L42 159 L86 145 Z" fill="url(#${p}wing)" stroke="#DFC078" stroke-width="1.25" stroke-linejoin="round"/>
        <path d="M84 139 L40 124 M80 143 L44 143" stroke="#FFF9E6" stroke-width="1.05" stroke-linecap="round" opacity="0.85"/>
        <path d="M130 132 L158 111 L195 117 L172 131 L190 144 L164 146 L178 159 L134 145 Z" fill="url(#${p}wing)" stroke="#DFC078" stroke-width="1.25" stroke-linejoin="round"/>
        <path d="M136 139 L180 124 M140 143 L176 143" stroke="#FFF9E6" stroke-width="1.05" stroke-linecap="round" opacity="0.85"/>
      </g>` : '';

    const starRibbonBack = tier >= 9 ? `
      <g class="rpg-chibi-ribbon-float">
        <path d="M46 188 C28 162 36 130 68 138 C98 146 134 126 162 144 C188 160 192 186 174 202" fill="none" stroke="url(#${p}starRibbon)" stroke-width="${isDivine ? 7.5 : 5.5}" stroke-linecap="round" opacity="${isDivine ? 0.84 : 0.64}"/>
        <path d="M46 188 C28 162 36 130 68 138 C98 146 134 126 162 144 C188 160 192 186 174 202" fill="none" stroke="#FFF7D4" stroke-width="1.25" stroke-dasharray="3 8" stroke-linecap="round"/>
      </g>` : '';

    const orbitBack = tier >= 5 ? `
      <path d="M38 148 A78 26 -16 0 1 182 118" fill="none" stroke="url(#${p}gold)" stroke-width="${isDivine ? 2 : 1.5}" stroke-opacity="0.72" stroke-dasharray="${tier >= 7 ? 'none' : '6 4'}"/>` : '';

    // 3. 背后披风 / 长风衣后摆 / 星穹大氅（英挺利落剪裁，随 12 阶进化）
    let backCloak = '';
    if (isDivine) {
      backCloak = `
        <g class="rpg-chibi-cloak">
          <path d="M78 134 L54 156 L36 214 L74 218 L110 212 L146 218 L184 214 L166 156 L142 134 Z" fill="url(#${p}starCloak)" stroke="#17221E" stroke-width="2" stroke-linejoin="round"/>
          <path d="M42 210 L75 214 L110 208 L145 214 L178 210" fill="none" stroke="url(#${p}goldBright)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          <g fill="#FFF5C8" opacity="0.88">
            <circle cx="62" cy="186" r="1.5"/><circle cx="74" cy="202" r="1.2"/><circle cx="152" cy="182" r="1.6"/>
            <circle cx="164" cy="198" r="1.2"/><circle cx="52" cy="198" r="1.1"/><circle cx="144" cy="204" r="1.2"/>
            <path d="M68 175 L70 179 L74 181 L70 183 L68 187 L66 183 L62 181 L66 179 Z" fill="#F9DF8B" opacity="0.88"/>
            <path d="M156 189 L157.5 192 L160.5 193.5 L157.5 195 L156 198 L154.5 195 L151.5 193.5 L154.5 192 Z" fill="#9EE6C3" opacity="0.9"/>
          </g>
        </g>`;
    } else if (tier >= 7) {
      backCloak = `
        <g class="rpg-chibi-cloak">
          <path d="M80 135 L60 156 L48 206 L78 202 L110 208 L142 202 L172 206 L160 156 L140 135 Z" fill="url(#${p}cloak)" stroke="#17221E" stroke-width="1.9" stroke-linejoin="round"/>
          <path d="M53 201 L79 198 L110 203 L141 198 L167 201" fill="none" stroke="url(#${p}gold)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
    } else if (tier >= 4) {
      backCloak = `
        <path d="M84 148 L74 196 L94 193 L110 197 L126 193 L146 196 L136 148 Z" fill="url(#${p}emeraldDeep)" stroke="#17221E" stroke-width="1.7" stroke-linejoin="round"/>
        <line x1="110" y1="176" x2="110" y2="196" stroke="#11271E" stroke-width="1.3"/>`;
    } else if (tier >= 2) {
      backCloak = `
        <path d="M82 134 L66 150 L62 167 L84 163 L110 168 L136 163 L158 167 L154 150 L138 134 Z" fill="url(#${p}emeraldDeep)" stroke="#17221E" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M66 163 L85 159.5 L110 164 L135 159.5 L154 163" fill="none" stroke="url(#${p}gold)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    // 4. 少年清爽短黑发（后发层：严禁长发，耳后与后颈利落收短在肩颈以上）
    const backHair = `
      <path d="M73 94 C70 68 84 46 110 46 C136 46 150 68 147 94 C147 103 145 110 140 116 L136 121 L128 118 H92 L84 121 L80 116 C75 110 73 103 73 94 Z" fill="url(#${p}hair)" stroke="#161A20" stroke-width="1.9" stroke-linejoin="round"/>
      <!-- 后颈极短少年碎发尖（绝不过颈） -->
      <path d="M77 109 L73 115 L81 116 Z M143 109 L147 115 L139 116 Z" fill="url(#${p}hair)" stroke="#161A20" stroke-width="1.3" stroke-linejoin="round"/>`;

    // 5. 修身深墨绿/炭黑长裤 + 短靴 + 墨绿鎏金学院立领短外套 / 敞开式修身长风衣（绝无百褶裙）
    const bootFill = tier >= 6 ? '#172E26' : '#1E2524';
    const isLongCoat = tier >= 4;
    const outfitLayer = `
      <!-- 修身深墨绿/炭黑长裤（左右裤管分明，挺拔少年比例） -->
      <path d="M90 169 H130 L127.5 202 H114 L111 180 H109 L106 202 H92.5 Z" fill="url(#${p}trousers)" stroke="#151B19" stroke-width="1.85" stroke-linejoin="round"/>
      <!-- 裤缝立体折线与微光 -->
      <path d="M99 178 V199 M121 178 V199" stroke="#364C45" stroke-width="1.15" stroke-linecap="round" opacity="0.62"/>
      <path d="M94.5 191 H103.5 M116.5 191 H125.5" stroke="#101514" stroke-width="1.05" stroke-linecap="round" opacity="0.5"/>
      ${tier >= 6 ? `<path d="M92.5 177 L93.5 198 M127.5 177 L126.5 198" stroke="url(#${p}gold)" stroke-width="1.1" opacity="0.72"/>` : ''}

      <!-- 利落短靴（炭黑/墨绿短靴 + 鞋底层次 + 金扣点缀） -->
      <path d="M91.5 199 H107 V212.5 C107 215.8 103.5 216.8 96.5 216.8 C90 216.8 87 215.2 87 212.5 C87 209.2 89.5 207.2 91.5 205 Z" fill="${bootFill}" stroke="#151B19" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M113 199 H128.5 V205 C130.5 207.2 133 209.2 133 212.5 C133 215.2 130 216.8 123.5 216.8 C116.5 216.8 113 215.8 113 212.5 Z" fill="${bootFill}" stroke="#151B19" stroke-width="1.8" stroke-linejoin="round"/>
      <!-- 短靴靴口、鞋带与鞋底线 -->
      <path d="M91.5 201.5 H106.8 M113.2 201.5 H128.5" stroke="${tier >= 6 ? '#E6C26B' : '#40544C'}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M95 206 H103 M95 209 H102 M117 206 H125 M118 209 H125" stroke="${tier >= 4 ? '#E8C56E' : '#859690'}" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M88 213.5 C92 215.4 103 215.4 106.5 213.6 M113.5 213.6 C117 215.4 128 215.4 132 213.5" stroke="#0E1211" stroke-width="1.4" stroke-linecap="round"/>

      <!-- 内搭象牙白挺括衬衫 + 墨绿金纹学院领带 -->
      <polygon points="101,133 119,133 116.5,170 103.5,170" fill="url(#${p}cream)" stroke="#17221E" stroke-width="1.35" stroke-linejoin="round"/>
      <path d="M107.6 139.5 L110 142.8 L112.4 139.5 L113.2 159.5 L110 164.5 L106.8 159.5 Z" fill="#174534" stroke="#17221E" stroke-width="1.15" stroke-linejoin="round"/>
      <path d="M108 147.5 L112.3 145.5 M107.6 153.5 L112.6 151.5" stroke="#E8C46A" stroke-width="1.1" stroke-linecap="round"/>

      <!-- 少年束腰皮带与香槟金扣 -->
      <path d="M90 169.5 H130" stroke="#14231D" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M91 169.5 H129" stroke="url(#${p}gold)" stroke-width="1.15" stroke-linecap="round" opacity="0.72"/>
      <rect x="106.2" y="166.6" width="7.6" height="5.8" rx="1.3" fill="url(#${p}goldBright)" stroke="#17221E" stroke-width="1.1"/>

      <!-- 学院风短款立领外套（1-3阶） / 敞开式修身长风衣（4-12阶，前襟左右帅气分开露出长裤） -->
      ${isLongCoat ? `
        <!-- 左长风衣前襟与敞开下摆 -->
        <path d="M87 135 C92 133 99 133 103.5 135 L105 170 L97 171 L90 197 L75 193 C79 180 83 168 85 154 C85.5 146 86 140 87 135 Z" fill="url(#${p}emeraldCoat)" stroke="#17221E" stroke-width="1.85" stroke-linejoin="round"/>
        <!-- 右长风衣前襟与敞开下摆 -->
        <path d="M133 135 C128 133 121 133 116.5 135 L115 170 L123 171 L130 197 L145 193 C141 180 137 168 135 154 C134.5 146 134 140 133 135 Z" fill="url(#${p}emeraldCoat)" stroke="#17221E" stroke-width="1.85" stroke-linejoin="round"/>
        <!-- 香槟鎏金滚边与翻领折线 -->
        <path d="M103 137 L104.2 169.5 L96.8 171 L89.5 195.2 L77 191.8 M117 137 L115.8 169.5 L123.2 171 L130.5 195.2 L143 191.8" fill="none" stroke="url(#${p}goldBright)" stroke-width="${tier >= 6 ? 1.75 : 1.35}" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- 帅气双排扣与胸前翻领 -->
        <path d="M101 135 L92 146 L103 151 M119 135 L128 146 L117 151" fill="${tier >= 6 ? '#143C2E' : '#1E4E3B'}" stroke="#17221E" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="99.5" cy="155" r="1.45" fill="#F2D17B"/><circle cx="99.5" cy="162.5" r="1.45" fill="#F2D17B"/>
        <circle cx="120.5" cy="155" r="1.45" fill="#F2D17B"/><circle cx="120.5" cy="162.5" r="1.45" fill="#F2D17B"/>
        ${tier >= 6 ? `
          <!-- 衡理菱金风衣摆纹 -->
          <polygon points="84,185 87.5,188.5 84,192 80.5,188.5" fill="#F4D37B" opacity="0.9"/>
          <polygon points="136,185 139.5,188.5 136,192 132.5,188.5" fill="#F4D37B" opacity="0.9"/>` : ''}
        ${tier >= 10 ? `
          <!-- 玉京星辰点缀风衣衣袂 -->
          <circle cx="84" cy="176" r="1.15" fill="#FFF4BF"/><circle cx="136" cy="176" r="1.15" fill="#FFF4BF"/>
          <circle cx="88" cy="182" r="0.95" fill="#9EE6C3"/><circle cx="132" cy="182" r="0.95" fill="#9EE6C3"/>` : ''}
      ` : `
        <!-- 1-3阶：墨绿香槟金滚边学院风短款立领外套 -->
        <path d="M87 135 C92 133 99 133 103.5 135 L105 172 L86.5 171 C85.5 160 85.8 146 87 135 Z" fill="url(#${p}emeraldCoat)" stroke="#17221E" stroke-width="1.85" stroke-linejoin="round"/>
        <path d="M133 135 C128 133 121 133 116.5 135 L115 172 L133.5 171 C134.5 160 134.2 146 133 135 Z" fill="url(#${p}emeraldCoat)" stroke="#17221E" stroke-width="1.85" stroke-linejoin="round"/>
        <!-- 香槟金滚边 -->
        <path d="M103 137 L104.2 170.5 L88 169.8 M117 137 L115.8 170.5 L132 169.8" fill="none" stroke="url(#${p}gold)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M101 135 L93 145 L103 149.5 M119 135 L127 145 L117 149.5" fill="#1D4B39" stroke="#17221E" stroke-width="1.35" stroke-linejoin="round"/>
        <circle cx="99.5" cy="155" r="1.35" fill="#EFC96E"/><circle cx="99.5" cy="162.5" r="1.35" fill="#EFC96E"/>
        <circle cx="120.5" cy="155" r="1.35" fill="#EFC96E"/><circle cx="120.5" cy="162.5" r="1.35" fill="#EFC96E"/>
      `}

      <!-- 挺拔学院立领（香槟鎏金滚边） -->
      <path d="M98.5 128 L104.5 139 L94 137 L96 128 Z" fill="url(#${p}emeraldDeep)" stroke="#17221E" stroke-width="1.45" stroke-linejoin="round"/>
      <path d="M121.5 128 L115.5 139 L126 137 L124 128 Z" fill="url(#${p}emeraldDeep)" stroke="#17221E" stroke-width="1.45" stroke-linejoin="round"/>
      <path d="M97 129.5 L103.5 137.8 M123 129.5 L116.5 137.8" stroke="url(#${p}goldBright)" stroke-width="1.2" stroke-linecap="round"/>

      <!-- 鎏金肩章（Lv.16+ 破妄行者起）与玄玉肩饰（Lv.51+） -->
      ${tier >= 4 ? `
        <path d="M80.5 136 C82.5 131.5 93 130.8 97.5 134 L94.5 140.2 C88.5 139.8 82.5 139.5 80.5 136 Z" fill="url(#${p}goldBright)" stroke="#17221E" stroke-width="1.25"/>
        <path d="M139.5 136 C137.5 131.5 127 130.8 122.5 134 L125.5 140.2 C131.5 139.8 137.5 139.5 139.5 136 Z" fill="url(#${p}goldBright)" stroke="#17221E" stroke-width="1.25"/>
        ${tier >= 8 ? `
          <polygon points="88,133.5 92.5,136.2 88,139 83.5,136.2" fill="#32996E" stroke="#FFF4C2" stroke-width="0.8"/>
          <polygon points="132,133.5 136.5,136.2 132,139 127.5,136.2" fill="#32996E" stroke="#FFF4C2" stroke-width="0.8"/>` : ''}` : ''}

      <!-- 领徽 / 领针 / 终极星盘圣徽 -->
      ${isDivine ? `
        <polygon points="110,136.5 115.5,143.5 110,150.5 104.5,143.5" fill="#52D196" stroke="#F8DE84" stroke-width="1.5"/>
        <circle cx="110" cy="143.5" r="2.1" fill="#FFFDF0"/>
      ` : tier >= 3 ? `
        <polygon points="110,138.5 114.2,143 110,147.5 105.8,143" fill="url(#${p}goldBright)" stroke="#17221E" stroke-width="1.1"/>
        <circle cx="110" cy="143" r="1.9" fill="#3CA475"/>
      ` : `
        <rect x="108" y="140.5" width="4" height="4" rx="0.8" transform="rotate(45 110 142.5)" fill="#E3BE68" stroke="#17221E" stroke-width="1"/>
      `}`;

    // 6. 左手与清晰可见的「绿檀南红手串」
    const leftArmLayer = `
      <g class="rpg-chibi-left-arm">
        <path d="M87 139 C76.5 146 72.5 155.5 75.2 164.2 L83.8 162 C84 155.8 86.8 149.2 90 144.8 Z" fill="url(#${p}emeraldCoat)" stroke="#17221E" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 香槟金袖口滚边与白色衬衫袖边（留出清晰手腕位置展示手串） -->
        <path d="M74.8 161.5 Q79.5 164 84.2 160.8" fill="none" stroke="url(#${p}gold)" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M75.8 164.2 Q79.8 166.2 83.8 163.5" fill="none" stroke="#FCF8EE" stroke-width="2.2" stroke-linecap="round"/>
        <!-- 露出的少年手腕与手掌 -->
        <path d="M77.4 164.5 L77.6 170.5 H83.2 L82.8 164.2 Z" fill="#FBE2CE" stroke="#17221E" stroke-width="1.25"/>
        <path d="M75.4 171.2 C75.2 168.4 84.2 168.2 84.8 171.6 C85.3 174.8 82.8 177.2 79.8 177.2 C76.8 177.2 75.5 174.6 75.4 171.2 Z" fill="#FFEBD9" stroke="#17221E" stroke-width="1.55" stroke-linejoin="round"/>
        <!-- 清晰可见的绿檀南红手串（绿檀木珠 + 鎏金隔珠 + 朱红南红主珠） -->
        <g>
          ${tier >= 3 ? `<circle cx="80.2" cy="167.4" r="8.6" fill="none" stroke="#EB8A5E" stroke-width="1.15" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>` : ''}
          <circle cx="74.6" cy="166.6" r="2.25" fill="#355F44" stroke="#17221E" stroke-width="0.9"/>
          <circle cx="77.2" cy="168.2" r="1.2" fill="#F0CA6E" stroke="#17221E" stroke-width="0.65"/>
          <circle cx="80.2" cy="168.5" r="2.8" fill="#CF3827" stroke="#17221E" stroke-width="0.95"/>
          <circle cx="79.4" cy="167.5" r="0.88" fill="#FFD9CF"/>
          <circle cx="83.1" cy="168.0" r="1.2" fill="#F0CA6E" stroke="#17221E" stroke-width="0.65"/>
          <circle cx="85.4" cy="166.4" r="2.2" fill="#2A4D38" stroke="#17221E" stroke-width="0.9"/>
        </g>
      </g>`;

    // 7. 右手与标志性「深红木杆百乐 S20 红木笔」
    const penSvg = `
      <!-- 经典深红木杆百乐 S20 机械笔 -->
      <g class="${isDivine ? 'rpg-chibi-pen-float' : 'rpg-hero-weapon'}" transform="${isDivine ? 'translate(168, 126) rotate(22)' : 'translate(152, 148) rotate(28)'}">
        ${isDivine ? `
          <ellipse cx="0" cy="-6" rx="14" ry="38" fill="url(#${p}sacredPenGlow)" opacity="0.82"/>
          <path d="M-12 -32 L0 -46 L12 -32" fill="none" stroke="#FFE394" stroke-width="1.6" stroke-linecap="round"/>` : ''}
        ${tier >= 7 && !isDivine ? `<ellipse cx="0" cy="-12" rx="11" ry="22" fill="none" stroke="#6ED2A0" stroke-width="1.3" stroke-dasharray="6 4" opacity="0.85"/>` : ''}
        ${tier >= 4 ? `<path d="M-9 -24 C-16 -10 -12 8 -4 16" fill="none" stroke="${isDivine ? '#F9D672' : '#85DFB3'}" stroke-width="1.8" stroke-linecap="round" opacity="0.82"/>` : ''}
        <!-- 拉丝银按帽 -->
        <rect x="-2.4" y="21" width="4.8" height="6.5" rx="1.4" fill="url(#${p}silver)" stroke="#17221E" stroke-width="1.1"/>
        <!-- S20 深红桦木微收腰笔杆 -->
        <path d="M-3.5 21 C-4.3 10 -2.6 0 -3.2 -10 L-3.6 -22 H3.6 L3.2 -10 C2.6 0 4.3 10 3.5 21 Z" fill="url(#${p}s20Wood)" stroke="#17221E" stroke-width="1.35" stroke-linejoin="round"/>
        <!-- 木纹高光 -->
        <path d="M-1.2 18 C-1.6 8 -0.8 -2 -1.2 -18" stroke="#E3816E" stroke-width="0.95" stroke-opacity="0.72" stroke-linecap="round"/>
        <!-- 经典拉丝银中环 -->
        <rect x="-3.4" y="-2" width="6.8" height="2.6" rx="0.6" fill="url(#${p}silver)" stroke="#17221E" stroke-width="0.8"/>
        <!-- 金属笔夹 -->
        <path d="M3.4 18 H5.8 V3.5 L3.6 5.5" fill="none" stroke="#D9E2E0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- 拉丝银锥形笔尖 + 0.5 针管护芯头 -->
        <polygon points="-3.4,-22 3.4,-22 1.1,-32 -1.1,-32" fill="url(#${p}silver)" stroke="#17221E" stroke-width="1.15" stroke-linejoin="round"/>
        <line x1="0" y1="-32" x2="0" y2="-38.5" stroke="#222B28" stroke-width="1.35" stroke-linecap="round"/>
        ${tier >= 2 ? `<circle cx="0" cy="-39.5" r="${isDivine ? 4.2 : 2.3}" fill="${isDivine ? '#FFF5BE' : '#F6D67A'}" opacity="0.95"/>` : ''}
        ${isDivine ? `<path d="M0 -49 L1.8 -41.5 L9 -39.5 L1.8 -37.5 L0 -30 L-1.8 -37.5 L-9 -39.5 L-1.8 -41.5 Z" fill="#FFE99B"/>` : ''}
      </g>`;

    const rightArmLayer = `
      <g class="rpg-chibi-right-arm">
        <path d="M133 139 C143.5 145 148 154 145.5 163.5 L136.8 161.2 C136.5 155 133.5 149 130 144.8 Z" fill="url(#${p}emeraldCoat)" stroke="#17221E" stroke-width="1.75" stroke-linejoin="round"/>
        <path d="M136.5 160 Q141 163 145.8 160.2" fill="none" stroke="url(#${p}gold)" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M136.5 162.8 Q141 165.4 145.6 162.8" fill="none" stroke="#FCF8EE" stroke-width="2.2" stroke-linecap="round"/>
      </g>
      ${penSvg}
      <!-- 右手握住 S20 笔杆 -->
      <path d="M138.2 166.5 C138.2 163 147.2 163 147.6 166.8 C148 170.2 145.5 172.8 142.5 172.6 C139.6 172.4 138.2 169.8 138.2 166.5 Z" fill="#FFEBD9" stroke="#17221E" stroke-width="1.55" stroke-linejoin="round"/>`;

    // 8. 清秀帅气的二次元 Q 版少年头部（短黑发微碎刘海 + 小呆毛 + 翠绿/墨绿眼瞳 + 温暖克制微笑）
    const eyeGradId = isHighStar ? `${p}eyeJadeStar` : `${p}eyeJade`;
    const avatarBustSnippet = isAvatar ? `
      <path d="M84 144 L90 132 L110 135 L130 132 L136 144 Z" fill="url(#${p}emeraldCoat)" stroke="#17221E" stroke-width="1.7" stroke-linejoin="round"/>
      <polygon points="102,132 118,132 115,144 105,144" fill="#FCF8EE" stroke="#17221E" stroke-width="1.2"/>
      <path d="M107.8 137 L110 139.5 L112.2 137 L112.6 144 H107.4 Z" fill="#174534"/>
      <path d="M98.5 128 L104.5 138 L94 136 L96 128 Z M121.5 128 L115.5 138 L126 136 L124 128 Z" fill="url(#${p}emeraldDeep)" stroke="#17221E" stroke-width="1.4" stroke-linejoin="round"/>` : '';

    const headLayer = `
      <!-- 脖颈与柔和下颌阴影 -->
      <rect x="104.5" y="122" width="11" height="12.5" rx="4.5" fill="#F5D3BC" stroke="#17221E" stroke-width="1.35"/>
      <path d="M105.5 126 Q110 130 114.5 126" fill="none" stroke="#E4B89E" stroke-width="2" opacity="0.7"/>
      ${avatarBustSnippet}

      <!-- 干净露出的少年双耳（耳侧绝无长鬓发遮挡） -->
      <ellipse cx="75.5" cy="101.5" rx="4.8" ry="6.2" fill="#FFEBD9" stroke="#17221E" stroke-width="1.55"/>
      <path d="M74.8 98.8 Q73.2 101.5 75.2 104" stroke="#DBA891" stroke-width="1.1" stroke-linecap="round"/>
      <ellipse cx="144.5" cy="101.5" rx="4.8" ry="6.2" fill="#FFEBD9" stroke="#17221E" stroke-width="1.55"/>
      <path d="M145.2 98.8 Q146.8 101.5 144.8 104" stroke="#DBA891" stroke-width="1.1" stroke-linecap="round"/>

      <!-- 清秀利落的二次元 Q 版少年脸型（微收下颌） -->
      <path d="M77 92 C77 67 90 54 110 54 C130 54 143 67 143 92 C143 111 131 124 114 127.6 C111.5 128.2 108.5 128.2 106 127.6 C89 124 77 111 77 92 Z" fill="url(#${p}skin)" stroke="#1B1B1D" stroke-width="1.95"/>

      <!-- 极淡自然少年暖晕（无夸张少女腮红） -->
      <ellipse cx="87.5" cy="109.5" rx="5.2" ry="2.4" fill="#EDA194" fill-opacity="0.16"/>
      <ellipse cx="132.5" cy="109.5" rx="5.2" ry="2.4" fill="#EDA194" fill-opacity="0.16"/>

      <!-- 清澈坚定的翠绿/墨绿二次元少年眼瞳（居中于 y=100 配合眨眼动效；高阶眼底带鎏金星芒） -->
      <g class="rpg-chibi-eyes">
        <!-- 左眼 -->
        <path d="M85.2 98.2 Q94 93.4 102.6 97.6 Q102 105.4 94.5 106.4 Q86.6 105.4 85.2 98.2 Z" fill="#FFFFFF"/>
        <ellipse cx="94.8" cy="100.4" rx="5.6" ry="6.2" fill="url(#${eyeGradId})"/>
        <ellipse cx="94.8" cy="100.8" rx="2.6" ry="3.0" fill="#0B2218"/>
        <!-- 虹膜底部清透反光 -->
        <path d="M90.8 103.8 Q94.8 106.6 98.8 103.8" fill="none" stroke="${isHighStar ? '#FFE799' : '#9CF0C8'}" stroke-width="1.65" stroke-linecap="round" opacity="0.9"/>
        <!-- 清晰双高光 -->
        <circle cx="92.2" cy="97.6" r="1.85" fill="#FFFFFF"/>
        <circle cx="97.6" cy="102.8" r="0.95" fill="#FFFFFF"/>
        <!-- 高阶形态眼底鎏金星芒 -->
        ${tier >= 10 ? `<path d="M94.8 100.6 L95.5 102.8 L97.8 103.5 L95.5 104.2 L94.8 106.4 L94.1 104.2 L91.8 103.5 L94.1 102.8 Z" fill="#FFF3AE"/>` : tier >= 8 ? `<circle cx="94.8" cy="104.1" r="1.35" fill="#FFE692"/>` : ''}
        <!-- 少年英气上眼睑与双眼皮折痕（无翘睫毛） -->
        <path d="M84.2 97.2 C87.8 92.6 98.6 92.6 103.2 96.8" fill="none" stroke="#161A20" stroke-width="2.65" stroke-linecap="round"/>
        <path d="M87.5 91.8 Q94.5 89.8 101 92" fill="none" stroke="#6B544B" stroke-width="0.95" stroke-linecap="round" opacity="0.58"/>
        <path d="M88.5 105.8 Q94.5 107.2 100.2 105.5" fill="none" stroke="#2D3532" stroke-width="1.0" stroke-linecap="round" opacity="0.45"/>

        <!-- 右眼 -->
        <path d="M134.8 98.2 Q126 93.4 117.4 97.6 Q118 105.4 125.5 106.4 Q133.4 105.4 134.8 98.2 Z" fill="#FFFFFF"/>
        <ellipse cx="125.2" cy="100.4" rx="5.6" ry="6.2" fill="url(#${eyeGradId})"/>
        <ellipse cx="125.2" cy="100.8" rx="2.6" ry="3.0" fill="#0B2218"/>
        <path d="M121.2 103.8 Q125.2 106.6 129.2 103.8" fill="none" stroke="${isHighStar ? '#FFE799' : '#9CF0C8'}" stroke-width="1.65" stroke-linecap="round" opacity="0.9"/>
        <circle cx="122.6" cy="97.6" r="1.85" fill="#FFFFFF"/>
        <circle cx="128.0" cy="102.8" r="0.95" fill="#FFFFFF"/>
        ${tier >= 10 ? `<path d="M125.2 100.6 L125.9 102.8 L128.2 103.5 L125.9 104.2 L125.2 106.4 L124.5 104.2 L122.2 103.5 L124.5 102.8 Z" fill="#FFF3AE"/>` : tier >= 8 ? `<circle cx="125.2" cy="104.1" r="1.35" fill="#FFE692"/>` : ''}
        <path d="M116.8 96.8 C121.4 92.6 132.2 92.6 135.8 97.2" fill="none" stroke="#161A20" stroke-width="2.65" stroke-linecap="round"/>
        <path d="M119 92 Q125.5 89.8 132.5 91.8" fill="none" stroke="#6B544B" stroke-width="0.95" stroke-linecap="round" opacity="0.58"/>
        <path d="M119.8 105.5 Q125.5 107.2 131.5 105.8" fill="none" stroke="#2D3532" stroke-width="1.0" stroke-linecap="round" opacity="0.45"/>
      </g>

      <!-- 挺拔英气的少年眉、鼻尖与温暖克制的微笑 -->
      <path d="M86 86.6 Q94.5 84.4 102 86.8 M118 86.8 Q125.5 84.4 134 86.6" fill="none" stroke="#1C222A" stroke-width="1.95" stroke-linecap="round"/>
      <path d="M109.6 106.5 L110.3 108.3" stroke="#CFA08B" stroke-width="1.25" stroke-linecap="round"/>
      <path d="M104.8 115.4 Q110.4 118.8 116 114.6" fill="none" stroke="#7D4940" stroke-width="1.75" stroke-linecap="round"/>

      <!-- 清爽利落短黑发（前微碎刘海 + 极短干净耳侧鬓角 + 灵动小呆毛） -->
      <path d="M74 96 C70.5 72 82.5 47 110 47 C137.5 47 149.5 72 146 96 C144 88.5 142 82.5 139 78 L138 91.5 L134 77.5 C130 83.5 126 88.5 122 92 L123 76 C117 83 112 88.5 107.2 92.8 L108.2 75 C102.2 82 97.2 87.5 92.2 91 L94 76 C89 82 85 87 81 91 L82 79 C78 84 76 89.5 74 96 Z" fill="url(#${p}hair)" stroke="#161A20" stroke-width="1.85" stroke-linejoin="round"/>
      <!-- 贴合耳前的极短少年鬓角（止于耳中，耳侧绝对干净） -->
      <path d="M74.5 84 C73.5 90.5 74.5 96.5 77.5 101.8 C79 96.2 79.4 90.5 80 84.8 Z" fill="url(#${p}hair)" stroke="#161A20" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M145.5 84 C146.5 90.5 145.5 96.5 142.5 101.8 C141 96.2 140.6 90.5 140 84.8 Z" fill="url(#${p}hair)" stroke="#161A20" stroke-width="1.4" stroke-linejoin="round"/>
      <!-- 头顶一根灵动小呆毛 -->
      <path d="M107.5 48 C104.5 37 114.5 32 122.5 38.8 C116.8 38.6 113.2 42.4 112.5 48 Z" fill="#1C232D" stroke="#161A20" stroke-width="1.45" stroke-linejoin="round"/>
      <!-- 清爽少年发丝切面高光与层次发丝线 -->
      <path d="M84 68 L93 63.5 L99 66.5 L90 71 Z M115 65 L125 63 L133 68.5 L123 70 Z" fill="${tier >= 10 ? '#F2D99B' : '#6D958B'}" opacity="0.46"/>
      <path d="M95 57 Q98 65 96 73 M123 56 Q122 65 124 74" fill="none" stroke="#364252" stroke-width="1.05" stroke-linecap="round" opacity="0.58"/>`;

    // 9. 鎏金月桂轻冠（9-11阶） / 终极鎏金王冠（12阶）
    let crownLayer = '';
    if (isDivine) {
      crownLayer = `
        <g class="rpg-chibi-crown">
          <path d="M87 53 L92 34 L102 45 L110 28 L118 45 L128 34 L133 53 Q110 58 87 53 Z" fill="url(#${p}goldBright)" stroke="#5E4010" stroke-width="1.55" stroke-linejoin="round"/>
          <polygon points="110,36 113.8,43.5 110,50 106.2,43.5" fill="#46CE92" stroke="#FFF8D2" stroke-width="1"/>
          <circle cx="92" cy="33" r="2.1" fill="#FFF7D0"/><circle cx="110" cy="26.5" r="2.7" fill="#FFF7D0"/><circle cx="128" cy="33" r="2.1" fill="#FFF7D0"/>
          <ellipse cx="110" cy="21" rx="22" ry="4.4" fill="none" stroke="#FFE79B" stroke-width="1.4" opacity="0.88"/>
        </g>`;
    } else if (tier >= 9) {
      crownLayer = `
        <g class="rpg-chibi-crown">
          <path d="M89 54 C96 47 104 44.5 110 43 C116 44.5 124 47 131 54" fill="none" stroke="url(#${p}goldBright)" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M94 51 L90 44 M101 47.5 L99 40.5 M119 47.5 L121 40.5 M126 51 L130 44" stroke="#F4D37B" stroke-width="1.65" stroke-linecap="round"/>
          <polygon points="110,38.5 113.4,45 110,50 106.6,45" fill="#4DC08B" stroke="#5E4010" stroke-width="1.05"/>
        </g>`;
    }

    // 10. 前景环绕星轨、漂浮翡翠棱晶与星辰光晕
    const orbitFront = tier >= 5 ? `
      <g class="rpg-chibi-orbit-float">
        <path d="M182 118 A78 26 -16 0 1 38 148" fill="none" stroke="url(#${p}goldBright)" stroke-width="${isDivine ? 2.2 : 1.7}" stroke-linecap="round"/>
        <circle cx="56" cy="151" r="2.8" fill="#FFF4C2" stroke="#C59638" stroke-width="0.9"/>
        <circle cx="164" cy="126" r="2.4" fill="#A0EBC5" stroke="#1E523D" stroke-width="0.8"/>
      </g>` : '';

    const floatingCrystals = tier >= 11 ? `
      <g class="rpg-chibi-crystal-float">
        <polygon points="36,88 42,98 36,108 30,98" fill="url(#${p}crystal)" stroke="#FFF7D6" stroke-width="1.1"/>
        <polygon points="184,82 190,92 184,102 178,92" fill="url(#${p}crystal)" stroke="#FFF7D6" stroke-width="1.1"/>
        <polygon points="44,168 49,176 44,184 39,176" fill="url(#${p}crystal)" stroke="#FFF7D6" stroke-width="1"/>
        <polygon points="178,166 183,174 178,182 173,174" fill="url(#${p}crystal)" stroke="#FFF7D6" stroke-width="1"/>
        ${isDivine ? `
          <polygon points="62,48 67,56 62,64 57,56" fill="url(#${p}crystal)" stroke="#FFF7D6" stroke-width="1"/>
          <polygon points="158,48 163,56 158,64 153,56" fill="url(#${p}crystal)" stroke="#FFF7D6" stroke-width="1"/>` : ''}
      </g>` : '';

    const frontSparkles = tier >= 6 ? `
      <g class="rpg-chibi-twinkle" fill="#FFF4BF">
        <path d="M46 66 L47.6 70.4 L52 72 L47.6 73.6 L46 78 L44.4 73.6 L40 72 L44.4 70.4 Z"/>
        <path d="M174 62 L175.4 65.6 L179 67 L175.4 68.4 L174 72 L172.6 68.4 L169 67 L172.6 65.6 Z" fill="#9EE6C3"/>
        ${isDivine ? `
          <path d="M110 10 L111.5 14 L115.5 15.5 L111.5 17 L110 21 L108.5 17 L104.5 15.5 L108.5 14 Z"/>
          <circle cx="28" cy="142" r="2.2" fill="#FFE89E"/>
          <circle cx="192" cy="136" r="2.2" fill="#A6F0C8"/>` : ''}
      </g>` : '';

    const combatSlash = isFighting ? `
      <g class="rpg-combat-slash">
        <path d="M164 62 C194 86, 198 134, 168 168" stroke="#F4CD69" stroke-width="4" stroke-linecap="round" stroke-dasharray="14 6"/>
        <path d="M176 78 C200 100, 202 136, 180 162" stroke="#2D865F" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M188 58 L190.5 64.5 L197 67 L190.5 69.5 L188 76 L185.5 69.5 L179 67 L185.5 64.5 Z" fill="#FFF2B2" stroke="#B0873A" stroke-width="0.9"/>
      </g>` : '';

    const vb = isAvatar ? '56 32 108 108' : '0 0 220 240';
    const cls = `rpg-hero-svg rpg-chibi-tier-${tier}${isDivine ? ' is-divine' : ''}${isFighting ? ' is-fighting' : ''}`;

    return `<svg class="${cls}" viewBox="${vb}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="${titleMeta.title} · 二次元 Q 版少年建模">
      <defs>
        <radialGradient id="${p}shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${isDivine ? '#B0873A' : '#1B4B38'}" stop-opacity="0.30"/>
          <stop offset="100%" stop-color="#1B4B38" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${p}divineGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFE99B" stop-opacity="0.38"/>
          <stop offset="55%" stop-color="#45B383" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#1E523D" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${p}skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF7EE"/>
          <stop offset="72%" stop-color="#FFEAD7"/>
          <stop offset="100%" stop-color="#F7D6BF"/>
        </linearGradient>
        <linearGradient id="${p}hair" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stop-color="#2B3442"/>
          <stop offset="55%" stop-color="#192029"/>
          <stop offset="100%" stop-color="#11151C"/>
        </linearGradient>
        <linearGradient id="${p}eyeJade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0E3426"/>
          <stop offset="50%" stop-color="#217252"/>
          <stop offset="88%" stop-color="#58BE8F"/>
          <stop offset="100%" stop-color="#A8EDC9"/>
        </linearGradient>
        <linearGradient id="${p}eyeJadeStar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0D3426"/>
          <stop offset="46%" stop-color="#237B58"/>
          <stop offset="78%" stop-color="#5EC893"/>
          <stop offset="100%" stop-color="#F7DA7E"/>
        </linearGradient>
        <linearGradient id="${p}trousers" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#23302D"/>
          <stop offset="55%" stop-color="#182220"/>
          <stop offset="100%" stop-color="#111817"/>
        </linearGradient>
        <linearGradient id="${p}emeraldCoat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${isDivine ? '#1B5A42' : '#245E48'}"/>
          <stop offset="100%" stop-color="${isDivine ? '#0E3527' : '#153C2D'}"/>
        </linearGradient>
        <linearGradient id="${p}emeraldDeep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1C4C39"/>
          <stop offset="100%" stop-color="#0F2D21"/>
        </linearGradient>
        <linearGradient id="${p}cloak" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#205C49"/>
          <stop offset="55%" stop-color="#133D34"/>
          <stop offset="100%" stop-color="#1E4B59"/>
        </linearGradient>
        <linearGradient id="${p}starCloak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#18473A"/>
          <stop offset="48%" stop-color="#102C36"/>
          <stop offset="100%" stop-color="#0B1B2A"/>
        </linearGradient>
        <linearGradient id="${p}cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDFBF4"/>
          <stop offset="100%" stop-color="#ECE4D2"/>
        </linearGradient>
        <linearGradient id="${p}gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F2D27A"/>
          <stop offset="50%" stop-color="#C89B42"/>
          <stop offset="100%" stop-color="#F6DF96"/>
        </linearGradient>
        <linearGradient id="${p}goldBright" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF3B8"/>
          <stop offset="52%" stop-color="#E5B954"/>
          <stop offset="100%" stop-color="#B9882C"/>
        </linearGradient>
        <linearGradient id="${p}wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFDF5" stop-opacity="0.92"/>
          <stop offset="62%" stop-color="#F6E5B2" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#9BE3BF" stop-opacity="0.52"/>
        </linearGradient>
        <linearGradient id="${p}starRibbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#60C798" stop-opacity="0.25"/>
          <stop offset="50%" stop-color="#F5D378" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#60C798" stop-opacity="0.25"/>
        </linearGradient>
        <linearGradient id="${p}crystal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#C4FBE0"/>
          <stop offset="50%" stop-color="#3BB37F"/>
          <stop offset="100%" stop-color="#175B40"/>
        </linearGradient>
        <linearGradient id="${p}s20Wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#681915"/>
          <stop offset="45%" stop-color="#A83328"/>
          <stop offset="100%" stop-color="#58120F"/>
        </linearGradient>
        <linearGradient id="${p}silver" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#C2CCCA"/>
          <stop offset="48%" stop-color="#F7FAFA"/>
          <stop offset="100%" stop-color="#8B9896"/>
        </linearGradient>
        <radialGradient id="${p}sacredPenGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFDE7A" stop-opacity="0.85"/>
          <stop offset="55%" stop-color="#DF5B36" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#DF5B36" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${isAvatar ? '' : groundLayer}
      ${divineBackdrop}
      ${runicHalo}
      ${isAvatar ? '' : lightWings}
      ${isAvatar ? '' : starRibbonBack}
      ${isAvatar ? '' : orbitBack}
      ${isAvatar ? '' : backCloak}
      ${backHair}
      ${isAvatar ? '' : outfitLayer}
      ${isAvatar ? '' : leftArmLayer}
      ${headLayer}
      ${crownLayer}
      ${isAvatar ? '' : rightArmLayer}
      ${isAvatar ? '' : orbitFront}
      ${isAvatar ? '' : floatingCrystals}
      ${isAvatar ? '' : frontSparkles}
      ${isAvatar ? '' : combatSlash}
    </svg>`;
  }

  /* ===== 3. 三槽实物法器默认配置 ===== */
  const ARTIFACTS_DEFAULT = [
    {
      slot: 'wrist',
      slotLabel: '左手护腕',
      defaultName: '绿檀南红手串',
      passiveTitle: '木火通明 · 稳心抗内耗',
      passiveDesc: '温润绿檀凝神定气，朱红南红主珠暖意护心。遇难题心浮气躁时轻轻盘捻，即刻平复内耗。',
      interactive: 'inspect',
      svg: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="14.5" stroke="#8C2E26" stroke-width="1.8" stroke-dasharray="2.5 2"/><circle cx="24" cy="9.5" r="4.8" fill="#C93B2B" stroke="#1B2420" stroke-width="1.5"/><circle cx="22.7" cy="8.2" r="1.3" fill="#FFD3C8"/><circle cx="34.2" cy="13.8" r="3.8" fill="#3D6144" stroke="#1B2420" stroke-width="1.5"/><circle cx="38.5" cy="24" r="3.8" fill="#2A4633" stroke="#1B2420" stroke-width="1.5"/><circle cx="34.2" cy="34.2" r="3.8" fill="#3D6144" stroke="#1B2420" stroke-width="1.5"/><circle cx="24" cy="38.5" r="4" fill="#2A4633" stroke="#1B2420" stroke-width="1.5"/><circle cx="13.8" cy="34.2" r="3.8" fill="#3D6144" stroke="#1B2420" stroke-width="1.5"/><circle cx="9.5" cy="24" r="3.8" fill="#2A4633" stroke="#1B2420" stroke-width="1.5"/><circle cx="13.8" cy="13.8" r="3.8" fill="#3D6144" stroke="#1B2420" stroke-width="1.5"/><circle cx="29.4" cy="10.8" r="1.4" fill="#E5BE67"/><circle cx="18.6" cy="10.8" r="1.4" fill="#E5BE67"/></svg>`
    },
    {
      slot: 'phone',
      slotLabel: '随身魔导器',
      defaultName: '小米 15',
      passiveTitle: '长情陪伴 · 专注免打扰结界',
      passiveDesc: '平时是随身效率中枢，开启三档专注计时即展开静音结界，隔绝外界喧嚣。',
      interactive: 'inspect',
      svg: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="13" y="6" width="22" height="36" rx="5" fill="#E6EFEA" stroke="#1B2420" stroke-width="1.8"/><rect x="16" y="9.5" width="9.5" height="9.5" rx="2.5" fill="#222E29" stroke="#1B2420" stroke-width="1.2"/><circle cx="18.8" cy="12.3" r="1.4" fill="#70A88D"/><circle cx="22.8" cy="12.3" r="1.4" fill="#9BB5AA"/><circle cx="18.8" cy="16.2" r="1.4" fill="#9BB5AA"/><circle cx="22.8" cy="16.2" r="1" fill="#F2D07A"/><path d="M19 28.5 L22.5 32 L29.5 24.5" stroke="#1E543E" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.5 38 H27.5" stroke="#1B2420" stroke-width="1.7" stroke-linecap="round"/></svg>`
    },
    {
      slot: 'weapon',
      slotLabel: '右手主武',
      defaultName: '百乐 S20 红木笔',
      passiveTitle: '落笔生锋 · 演算与刷题手感拉满',
      passiveDesc: '深红桦木微收腰笔杆配拉丝银金属护芯管与笔夹，重心沉稳，沙沙落笔间演算与刷题手感拉满。',
      interactive: 'inspect',
      svg: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><g transform="translate(24 24) rotate(45)"><rect x="-2.4" y="-21" width="4.8" height="4.8" rx="1.2" fill="#DDE5E3" stroke="#1B2420" stroke-width="1.3"/><path d="M-3.5 -16.2 C-4.3 -7 -2.6 1 -3.3 9 L-3.6 14 H3.6 L3.3 9 C2.6 1 4.3 -7 3.5 -16.2 Z" fill="#9A2D24" stroke="#1B2420" stroke-width="1.5" stroke-linejoin="round"/><path d="M-1.2 -14 C-1.7 -6 -0.8 2 -1.2 12" stroke="#E07C6A" stroke-width="1" stroke-linecap="round" opacity="0.72"/><rect x="-3.5" y="0.5" width="7" height="2.6" rx="0.6" fill="#E3EAE8" stroke="#1B2420" stroke-width="0.9"/><path d="M3.5 -14 H5.8 V-2 L3.6 -3.8" fill="none" stroke="#8F9E9A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><polygon points="-3.4,14 3.4,14 1.1,21.5 -1.1,21.5" fill="#E3EAE8" stroke="#1B2420" stroke-width="1.3" stroke-linejoin="round"/><line x1="0" y1="21.5" x2="0" y2="25.5" stroke="#1B2420" stroke-width="1.5" stroke-linecap="round"/></g><circle cx="9.5" cy="38.5" r="2.2" fill="#E8C268" opacity="0.88"/></svg>`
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

  /* ===== 9. 小酒馆 · 贴图账号与秩序工坊默认配置 ===== */
  const TAVERN_ACCOUNTS_DEFAULT = [
    { id: 'acc-1', name: '账号 1' },
    { id: 'acc-2', name: '账号 2' },
    { id: 'acc-3', name: '账号 3' },
    { id: 'acc-4', name: '账号 4' },
    { id: 'acc-5', name: '账号 5' },
    { id: 'acc-6', name: '账号 6' }
  ];

  const TAVERN_SIDE_QUESTS_DEFAULT = [
    {
      id: 'tavern-infra',
      title: '秩序工坊',
      desc: '记清锦账、整理错题或打磨效率工具，稳步领取小屋喵币。',
      actions: [
        { id: 'tidy-tool', label: '打卡领喵币', coins: 20, fish: 0, grit: 0 }
      ]
    }
  ];

  /* ===== 10. 小屋 5 阶买房扩建户型（含建筑层次元信息） ===== */
  const HOUSE_TIERS = [
    { tier: 1, id: 'house-1', name: 'Lv1 温馨单人阁楼',   cols: 4,  rows: 4, terraceCols: 0, priceCoins: 0,    archStyle: 'loft',    windowType: 'arch-single', windowLabel: '阁楼拱形小窗',   desc: '斜顶木梁配拱形小窗，麻雀虽小五脏俱全的备考起点阁楼（4×4 网格，免费开局）。' },
    { tier: 2, id: 'house-2', name: 'Lv2 阳光一室一厅',   cols: 6,  rows: 5, terraceCols: 0, priceCoins: 180,  archStyle: 'sunlit',  windowType: 'arch-double', windowLabel: '南向双拱窗',     desc: '南向双拱窗洒满暖阳，放得下大书桌、懒人沙发与猫爬架（6×5 网格）。' },
    { tier: 3, id: 'house-3', name: 'Lv3 墨绿复古两居室', cols: 8,  rows: 6, terraceCols: 0, priceCoins: 420,  archStyle: 'vintage', windowType: 'arch-double', windowLabel: '复古双拱雕花窗', desc: '墨绿护墙腰线与复古木格窗，书房与起居分区从容惬意（8×6 网格）。' },
    { tier: 4, id: 'house-4', name: 'Lv4 秦淮江景大平层', cols: 10, rows: 6, terraceCols: 0, priceCoins: 780,  archStyle: 'river',   windowType: 'panoramic',   windowLabel: '秦淮全景落地窗', desc: '超宽弧顶落地窗远眺金陵晚霞与秦淮远山，视野豁然开朗（10×6 网格）。' },
    { tier: 5, id: 'house-5', name: 'Lv5 独栋花园洋房',   cols: 12, rows: 7, terraceCols: 4, priceCoins: 1280, archStyle: 'villa',   windowType: 'panoramic',   windowLabel: '洋房落地观景窗', desc: '终极梦想居所：左侧 8×7 室内藏书厅 + 右侧 4×7 星空花园露台（12×7 网格）。' }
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
    { id: 'cat',     label: '🐱 小猫用品' },
    { id: 'wallart', label: '🖼️ 收藏墙饰' }
  ];

  /* ===== 13. 小屋买房装修小铺（统一手绘风 SVG：常规 + 盲盒稀有） ===== */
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
      desc: '玻璃木柜珍藏绿檀南红手串与备考信物，点击打开文字存档簿！',
      svg: `<svg viewBox="0 0 112 112" fill="none"><rect x="14" y="10" width="84" height="92" rx="4" fill="#B58E60" stroke="#18221D" stroke-width="2.4"/><rect x="21" y="17" width="70" height="54" rx="2" fill="#EBF3EF" stroke="#18221D" stroke-width="1.8"/><line x1="21" y1="44" x2="91" y2="44" stroke="#18221D" stroke-width="1.8"/><circle cx="38" cy="31" r="7" stroke="#9B3226" stroke-width="2.4" stroke-dasharray="2.5 2"/><circle cx="38" cy="24" r="2.2" fill="#B83B2B"/><polygon points="70,23 76,37 64,37" fill="#23533F" stroke="#18221D" stroke-width="1.6"/><rect x="31" y="51" width="20" height="14" rx="2" fill="#D9BE86" stroke="#18221D" stroke-width="1.6"/><circle cx="72" cy="58" r="6" fill="#63A97E" stroke="#18221D" stroke-width="1.6"/><line x1="56" y1="71" x2="56" y2="102" stroke="#18221D" stroke-width="1.8"/><circle cx="48" cy="86" r="2" fill="#18221D"/><circle cx="64" cy="86" r="2" fill="#18221D"/></svg>`
    },
    {
      id: 'furn-rug-woven',
      name: '草稿格纹编织地毯',
      category: 'furniture',
      shopGroup: 'large',
      w: 2, h: 1, priceCoins: 40, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '软糯厚实的棉麻流苏地毯，小猫常常摊在上面翻肚皮。',
      svg: `<svg viewBox="0 0 112 64" fill="none"><rect x="12" y="14" width="88" height="36" rx="6" fill="#E8DFC8" stroke="#18221D" stroke-width="2.2"/><rect x="19" y="20" width="74" height="24" rx="3" fill="#2B5B46" fill-opacity="0.22" stroke="#23533F" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M7 20 H12 M7 32 H12 M7 44 H12 M100 20 H105 M100 32 H105 M100 44 H105" stroke="#18221D" stroke-width="2" stroke-linecap="round"/></svg>`
    },

    /* ---------- 三、书桌与家电（8 款） ---------- */
    {
      id: 'furn-cup-emerald',
      name: '复古墨绿玻璃杯摆件',
      category: 'furniture',
      shopGroup: 'desk',
      w: 1, h: 1, priceCoins: 30, priceFish: 0, starterOwned: 0,
      interactiveType: 'none',
      desc: '复古墨绿手工玻璃桌畔摆件，为书桌添一抹沉静翠色。',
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

    /* ---------- 五、小猫用品（6 款） ---------- */
    {
      id: 'furn-cat-tree',
      name: '三层巨型猫爬架',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 2, priceCoins: 85, priceFish: 2, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '三层剑麻立柱 + 吊床 + 观景猫窝，小猫的专属高空乐园！',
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
      desc: '波浪瓦楞纸贵妃榻猫抓板，专治小猫手痒并附赠猫薄荷叶。',
      svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M8 44 C14 30 22 30 30 38 C38 45 48 42 56 32 V48 H8 Z" fill="#DEC18E" stroke="#18221D" stroke-width="2.1" stroke-linejoin="round"/><path d="M13 44 C18 35 24 36 30 41 C37 47 46 44 52 38" stroke="#A6824E" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M36 27 C39 21 46 21 47 26 C42 29 38 29 36 27 Z" fill="#5CA377" stroke="#18221D" stroke-width="1.4"/></svg>`
    },
    {
      id: 'furn-fish-jar',
      name: '小鱼干囤货玻璃罐',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 1, priceCoins: 40, priceFish: 1, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '装得满满当当的金黄小鱼干密封罐，小猫的最高级别安全感！',
      svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="20" y="10" width="24" height="7" rx="2.5" fill="#C9A272" stroke="#18221D" stroke-width="1.9"/><rect x="15" y="17" width="34" height="37" rx="7" fill="#EBF4F0" fill-opacity="0.88" stroke="#18221D" stroke-width="2.1"/><ellipse cx="26" cy="40" rx="5" ry="2.6" transform="rotate(-24 26 40)" fill="#E4B55D" stroke="#18221D" stroke-width="1.3"/><ellipse cx="36" cy="44" rx="5" ry="2.6" transform="rotate(18 36 44)" fill="#DFAC4D" stroke="#18221D" stroke-width="1.3"/><ellipse cx="32" cy="32" rx="5.5" ry="2.8" transform="rotate(-8 32 32)" fill="#E4B55D" stroke="#18221D" stroke-width="1.3"/><path d="M16 23 H48" stroke="#B64937" stroke-width="2.2"/></svg>`
    },
    {
      id: 'furn-cat-fountain',
      name: '自动饮水机',
      category: 'furniture',
      shopGroup: 'cat',
      w: 1, h: 1, priceCoins: 55, priceFish: 0, starterOwned: 0,
      interactiveType: 'hajimi',
      desc: '小雏菊活水陶瓷饮水机，清冽活水让小猫元气满满。',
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

  /* ===== 15. 天气滤镜注册表 & 巨型观雨落地窗动态 SVG ===== */
  const WEATHER_PRESETS = [
    { id: 'sunny',   name: '晴朗暖阳',               icon: '☀️', free: true,  skyBg: 'linear-gradient(180deg,#BCE0EE 0%,#E8F3EE 52%,#F9F0DC 100%)' },
    { id: 'drizzle', name: '江南细雨',               icon: '🌧️', free: true,  skyBg: 'linear-gradient(180deg,#5C7382 0%,#8398A6 55%,#B9C7CE 100%)', isRain: true },
    { id: 'storm',   name: '雷雨夜读',               icon: '⛈️', free: true,  skyBg: 'linear-gradient(180deg,#182430 0%,#293B49 58%,#3E5260 100%)', darkWindow: true, isRain: true },
    { id: 'snow',    name: '金陵飘雪',               icon: '❄️', free: true,  skyBg: 'linear-gradient(180deg,#9DB3C7 0%,#CFDCE7 54%,#EEF3F7 100%)' },
    { id: 'galaxy',  name: '星河夜（盲盒限定）',     icon: '🌌', free: false, blindBoxId: 'box-weather-galaxy',  skyBg: 'linear-gradient(180deg,#0C1426 0%,#172844 58%,#223E56 100%)', darkWindow: true },
    { id: 'firefly', name: '萤火虫夏夜（盲盒限定）', icon: '✨', free: false, blindBoxId: 'box-weather-firefly', skyBg: 'linear-gradient(180deg,#0E231C 0%,#1B3D30 58%,#26513F 100%)', darkWindow: true }
  ];

  function renderWeatherWindowSvg(weatherId, tierNum = 1) {
    const isWide = tierNum >= 3;
    const w = 360;
    const h = 196;
    const isNight = weatherId === 'storm' || weatherId === 'galaxy' || weatherId === 'firefly';
    const isRain = weatherId === 'drizzle' || weatherId === 'storm';

    // 多层次远景：远山剪影 + 暮色/夜空层次 + 城市/林间零星暖光
    const distantScenery = `
      <defs>
        <linearGradient id="winGlassShine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${isRain ? '0.20' : '0.16'}"/>
          <stop offset="45%" stop-color="#FFFFFF" stop-opacity="0.03"/>
          <stop offset="100%" stop-color="#D8EEF5" stop-opacity="${isRain ? '0.14' : '0.06'}"/>
        </linearGradient>
      </defs>
      <!-- 远景层 1：最远淡影山峦 -->
      <path d="M0 144 Q68 108 142 132 T278 122 T360 138 V196 H0 Z" fill="${isNight ? '#16282E' : '#4C796B'}" fill-opacity="${isNight ? '0.68' : '0.32'}"/>
      <!-- 远景层 2：中景连绵黛山与树冠轮廓 -->
      <path d="M0 162 Q58 134 118 152 T242 146 T360 156 V196 H0 Z" fill="${isNight ? '#101F24' : '#2D5947'}" fill-opacity="${isNight ? '0.82' : '0.44'}"/>
      <!-- 近景秦淮水波与树梢 -->
      <path d="M0 176 Q90 166 180 174 T360 170 V196 H0 Z" fill="${isNight ? '#0C171C' : '#1E4636'}" fill-opacity="0.52"/>
      ${isWide ? `<path d="M26 184 H98 M152 186 H232 M268 183 H334" stroke="#FFFFFF" stroke-opacity="${isNight ? '0.22' : '0.36'}" stroke-width="1.4" stroke-linecap="round"/>` : ''}
      <!-- 远方零星暖光灯火 -->
      <g class="rpg-wx-warm-lights" fill="#FFD984" opacity="${isNight ? '0.88' : isRain ? '0.65' : '0.22'}">
        <circle cx="48" cy="158" r="1.9"/><circle cx="56" cy="161" r="1.4"/>
        <circle cx="132" cy="154" r="2.1"/><circle cx="218" cy="157" r="1.8"/>
        <circle cx="294" cy="153" r="2.2"/><circle cx="312" cy="160" r="1.5"/>
      </g>`;

    let fx = '';
    if (weatherId === 'sunny') {
      fx = `
        <circle cx="292" cy="44" r="26" fill="#FFE694" fill-opacity="0.34"/>
        <circle cx="292" cy="44" r="15" fill="#F9D56E" stroke="#18221D" stroke-width="1.5"/>
        <g class="rpg-win-fx rpg-wx-cloud">
          <path d="M36 58 C36 48 48 44 58 49 C64 38 84 40 88 51 C97 51 101 60 94 64 H39 C32 64 32 58 36 58 Z" fill="#FFFFFF" fill-opacity="0.92" stroke="#18221D" stroke-width="1.3"/>
          <path d="M168 42 C168 34 178 31 186 35 C191 27 206 28 210 37 C217 37 220 44 214 47 H171 C165 47 165 42 168 42 Z" fill="#FFFFFF" fill-opacity="0.84" stroke="#18221D" stroke-width="1.2"/>
        </g>`;
    } else if (weatherId === 'drizzle') {
      fx = `
        <path d="M26 36 C32 22 58 18 72 26 C84 16 114 20 120 35 H26 Z" fill="#D5E0E5" fill-opacity="0.82" stroke="#18221D" stroke-width="1.1"/>
        <path d="M206 42 C212 30 236 27 248 34 C260 24 288 28 294 42 H206 Z" fill="#CEDADF" fill-opacity="0.75" stroke="#18221D" stroke-width="1.1"/>
        <!-- 远景细雨 -->
        <g class="rpg-win-fx rpg-wx-rain-far" stroke="#CFE1EA" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round">
          <line x1="28" y1="20" x2="18" y2="54"/><line x1="76" y1="42" x2="66" y2="76"/>
          <line x1="128" y1="16" x2="118" y2="52"/><line x1="184" y1="36" x2="174" y2="70"/>
          <line x1="242" y1="22" x2="232" y2="58"/><line x1="302" y1="44" x2="292" y2="78"/>
          <line x1="338" y1="18" x2="328" y2="54"/>
        </g>
        <!-- 中景/近景斜落雨丝 -->
        <g class="rpg-win-fx rpg-wx-rain" stroke="#E4F2F7" stroke-opacity="0.75" stroke-width="1.5" stroke-linecap="round">
          <line x1="42" y1="30" x2="24" y2="86"/><line x1="94" y1="68" x2="76" y2="124"/>
          <line x1="148" y1="28" x2="130" y2="84"/><line x1="204" y1="74" x2="186" y2="130"/>
          <line x1="258" y1="32" x2="240" y2="88"/><line x1="316" y1="70" x2="298" y2="126"/>
          <line x1="68" y1="108" x2="50" y2="164"/><line x1="176" y1="104" x2="158" y2="160"/>
          <line x1="282" y1="112" x2="264" y2="168"/>
        </g>
        <!-- 玻璃窗面水痕与滑落雨滴 -->
        <g class="rpg-win-fx rpg-wx-glass-drops">
          <path d="M62 24 C60 44 64 62 61 84" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="61" cy="85" r="2.2" fill="#E8F6FC" fill-opacity="0.82"/>
          <path d="M162 44 C164 68 159 88 162 114" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="1.1" stroke-linecap="round"/>
          <circle cx="162" cy="115" r="2.4" fill="#E8F6FC" fill-opacity="0.84"/>
          <path d="M266 30 C264 56 268 78 265 104" stroke="#FFFFFF" stroke-opacity="0.40" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="265" cy="105" r="2" fill="#E8F6FC" fill-opacity="0.80"/>
          <circle cx="110" cy="56" r="1.7" fill="#FFFFFF" fill-opacity="0.65"/>
          <circle cx="222" cy="78" r="1.9" fill="#FFFFFF" fill-opacity="0.68"/>
          <circle cx="318" cy="64" r="1.6" fill="#FFFFFF" fill-opacity="0.62"/>
        </g>`;
    } else if (weatherId === 'storm') {
      fx = `
        <rect class="rpg-win-fx rpg-wx-flash" x="0" y="0" width="${w}" height="${h}" fill="#FFF5C4" fill-opacity="0"/>
        <path d="M22 38 C28 20 56 16 74 26 C88 15 124 19 132 36 H22 Z" fill="#32434E" stroke="#18221D" stroke-width="1.3"/>
        <path d="M196 34 C204 18 232 15 250 24 C264 14 298 18 306 34 H196 Z" fill="#2A3942" stroke="#18221D" stroke-width="1.3"/>
        <polygon class="rpg-win-fx rpg-wx-bolt" points="212,24 198,64 214,64 202,108 230,56 214,56" fill="#F8DE7E"/>
        <g class="rpg-win-fx rpg-wx-rain" stroke="#B6D3E0" stroke-opacity="0.82" stroke-width="1.6" stroke-linecap="round">
          <line x1="34" y1="28" x2="12" y2="90"/><line x1="88" y1="62" x2="66" y2="124"/>
          <line x1="142" y1="24" x2="120" y2="86"/><line x1="196" y1="68" x2="174" y2="130"/>
          <line x1="252" y1="28" x2="230" y2="90"/><line x1="308" y1="64" x2="286" y2="126"/>
          <line x1="58" y1="108" x2="36" y2="170"/><line x1="168" y1="112" x2="146" y2="174"/>
          <line x1="284" y1="108" x2="262" y2="170"/>
        </g>
        <g class="rpg-win-fx rpg-wx-glass-drops">
          <path d="M84 26 C82 56 87 82 83 116" stroke="#D9F0FA" stroke-opacity="0.46" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="83" cy="118" r="2.4" fill="#EBF8FF" fill-opacity="0.85"/>
          <path d="M236 38 C239 68 234 94 237 128" stroke="#D9F0FA" stroke-opacity="0.44" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="237" cy="130" r="2.2" fill="#EBF8FF" fill-opacity="0.82"/>
        </g>`;
    } else if (weatherId === 'snow') {
      fx = `
        <g class="rpg-win-fx rpg-wx-snow" fill="#FFFFFF" stroke="#B6C8D6" stroke-width="0.6">
          <circle cx="38" cy="34" r="3.2"/><circle cx="86" cy="72" r="2.6"/><circle cx="136" cy="28" r="3.6"/>
          <circle cx="182" cy="84" r="2.8"/><circle cx="234" cy="40" r="3.4"/><circle cx="286" cy="74" r="2.6"/>
          <circle cx="326" cy="34" r="3.1"/><circle cx="62" cy="122" r="2.4"/><circle cx="158" cy="128" r="3"/>
          <circle cx="258" cy="118" r="2.8"/><circle cx="312" cy="132" r="2.4"/>
        </g>`;
    } else if (weatherId === 'galaxy') {
      fx = `
        <path d="M-12 146 Q165 62 372 22" stroke="#A8D5E5" stroke-opacity="0.24" stroke-width="34" stroke-linecap="round"/>
        <path d="M304 28 A13 13 0 1 0 320 44 A10 10 0 1 1 304 28 Z" fill="#F8DF8A"/>
        <g class="rpg-win-fx rpg-wx-twinkle" fill="#FFF8D6">
          <circle cx="44" cy="40" r="2.2"/><circle cx="96" cy="76" r="1.6"/><circle cx="148" cy="36" r="2.4"/>
          <circle cx="204" cy="64" r="1.8"/><circle cx="248" cy="96" r="2.1"/><circle cx="276" cy="44" r="1.7"/>
          <circle cx="68" cy="112" r="1.6"/><circle cx="184" cy="118" r="2"/><circle cx="322" cy="102" r="1.8"/>
        </g>`;
    } else if (weatherId === 'firefly') {
      fx = `
        <g class="rpg-win-fx rpg-wx-firefly">
          <circle cx="52" cy="92" r="4.2" fill="#DDF58C" fill-opacity="0.88"/>
          <circle cx="112" cy="58" r="3.2" fill="#F6E58D" fill-opacity="0.84"/>
          <circle cx="176" cy="106" r="4.4" fill="#A6F0B8" fill-opacity="0.86"/>
          <circle cx="236" cy="68" r="3.1" fill="#DDF58C" fill-opacity="0.82"/>
          <circle cx="294" cy="96" r="3.9" fill="#F6E58D" fill-opacity="0.86"/>
          <circle cx="330" cy="62" r="2.9" fill="#A6F0B8" fill-opacity="0.80"/>
        </g>`;
    }

    // 玻璃反光层与欧式落地窗格棂
    const glassOverlay = `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#winGlassShine)"/>
      <path d="M24 0 L0 44 M78 0 L12 118 M268 0 L212 96" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="8" stroke-linecap="round"/>`;

    const mullions = `
      <line x1="120" y1="0" x2="120" y2="${h}" stroke="#2B2118" stroke-width="3.2"/>
      <line x1="240" y1="0" x2="240" y2="${h}" stroke="#2B2118" stroke-width="3.2"/>
      <line x1="0" y1="126" x2="${w}" y2="126" stroke="#2B2118" stroke-width="2.4"/>`;

    return `<svg class="rpg-window-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${distantScenery}${fx}${glassOverlay}${mullions}</svg>`;
  }

  /* ===== 16. 灵感盲盒奖池注册表（限定天气 / 稀有家具 / 大量喵币 / 小鱼干） ===== */
  const BLIND_BOX_POOL = [
    { id: 'box-weather-galaxy',  kind: 'weather',   targetId: 'galaxy',          title: '限定天气 · 星河夜',                  desc: '小屋窗外解锁璀璨银河星轨滤镜！' },
    { id: 'box-weather-firefly', kind: 'weather',   targetId: 'firefly',         title: '限定天气 · 萤火虫夏夜',              desc: '小屋窗外解锁森系流萤微光滤镜！' },
    { id: 'box-furn-frog',       kind: 'furniture', targetId: 'furn-rare-frog',  title: '稀有摆件 · 上岸招财小绿蛙',          desc: '已放入小屋仓库，可在装修模式摆进房间！' },
    { id: 'box-furn-globe',      kind: 'furniture', targetId: 'furn-rare-globe', title: '稀有摆件 · 金陵星轨地球仪',          desc: '已放入小屋仓库，可在装修模式摆进房间！' },
    { id: 'box-coins-bag',       kind: 'currency',  coins: 120, fish: 0,         title: '丰盈喵币袋 · +120 喵币',             desc: '沉甸甸一袋小屋装潢基金，离理想居所更近一步！' },
    { id: 'box-coins-chest',     kind: 'currency',  coins: 220, fish: 2,         title: '鎏金藏宝匣 · +220 喵币 +2 鱼干',     desc: '欧气爆发！大额装潢喵币与精选小鱼干一并入库！' },
    { id: 'box-fish-pack',       kind: 'currency',  coins: 50,  fish: 6,         title: '甄选小鱼干礼盒 · +6 鱼干 +50 喵币',  desc: '装满金黄酥脆小鱼干与零花喵币，小猫开心转圈！' }
  ];

  /* ===== 17. 小屋陪伴伙伴「极其猫」4 态立绘配置 & 分类暖心语录库 ===== */
  const JIQIMAO_ASSET_BASES = {
    idle:  'assets/jiqimao-idle',
    focus: 'assets/jiqimao-focus',
    happy: 'assets/jiqimao-happy',
    cheer: 'assets/jiqimao-cheer'
  };

  const HAJIMI_MOOD_META = {
    idle:  { label: '🐾 日常待机',   cls: 'mood-idle' },
    focus: { label: '🌧️ 专注听雨',   cls: 'mood-focus' },
    happy: { label: '💖 开心贴贴',   cls: 'mood-happy' },
    cheer: { label: '✨ 欢呼庆祝',   cls: 'mood-cheer' }
  };

  const HERO_INDOOR_POSES = [
    { id: 'window', label: '窗边看雨', bubble: '听着雨声，心绪也跟着澄明起来。' },
    { id: 'desk',   label: '桌前研读', bubble: '执起百乐 S20 红木笔，稳步推演。' },
    { id: 'hearth', label: '炉边小憩', bubble: '壁炉暖意融融，小歇片刻再启程。' }
  ];

  function renderHajimiSvg(mood = 'idle') {
    if (mood === 'focus') {
      return `<svg class="rpg-hajimi-svg mood-focus" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="小屋小猫打呼噜伴读">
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
      return `<svg class="rpg-hajimi-svg mood-fitness" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="小屋小猫迷你平板支撑">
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
      return `<svg class="rpg-hajimi-svg mood-victory" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="小屋小猫举绿旗欢呼">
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
      return `<svg class="rpg-hajimi-svg mood-saturday" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="小屋小猫周六抱枕打滚">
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

    return `<svg class="rpg-hajimi-svg mood-idle" viewBox="0 0 92 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="小屋陪伴小猫">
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

  /* 情境分类语录库（清晨/深夜/下雨/下雪/专注结束/健身/周六休战/买新家具/摸头/投喂） */
  const HAJIMI_QUOTES = {
    morning: [
      '早安！窗外日光清透，执起百乐 S20 红木笔先轻击破冰 25 分钟喵☀️！',
      '清晨第一缕光落进草稿纸，今天也稳步前行喵！',
      '小猫伸了个长长的懒腰：晨光正好，早起的旅人自有星辰与小鱼干喵🐾！',
      '有借必有贷，早起必从容，按自己的节奏推进就好喵～',
      '新的一天启程，展开小米 15 静音结界，我们稳稳出发喵🌿！'
    ],
    night: [
      '夜色已深，点盏暖黄台灯收个尾，早睡也是顶级的备考修行喵🌙！',
      '今天已经攒下不少真功夫，剩下的难题留给明天的你从容化解喵～',
      '深夜静蓝最适合合上草稿本，小猫已经替你把窗帘拉好啦🐾！',
      '不要熬夜透支精力，守住睡眠又涨底气，今天已很圆满喵✨！',
      '晚安序曲响起，今天也辛苦了，明早醒来再继续前行喵💤！'
    ],
    rain: [
      '窗外江南细雨沙沙响，配上壁炉白噪音，演算高数格外静心喵🌧️！',
      '下雨天最适合窝在小屋听雨声，小猫在窗台替你数雨滴喵～',
      '雷雨夜读很有安全感，盘捻两圈绿檀南红手串，稳心抗内耗喵☔！',
      '雨丝斜斜划过拱形窗，你的专注值正在悄然上升喵✨！',
      '听着雨声写分录，连借贷平衡都变得温柔起来喵🐾！'
    ],
    snow: [
      '金陵飘雪啦！小猫把梅花脚印踩在窗台上为你加油喵❄️！',
      '落雪时节壁炉燃得正暖，在小屋里从容蓄力吧喵🔥！',
      '瑞雪兆丰年，也祝你一路稳稳跨过 450 录取金线喵⛄！',
      '窗外雪花轻飘，桌前红木笔沙沙作响，这就是最踏实的岁月喵～',
      '寒意靠近也不怕，搓搓手，小猫窝在手边给你当暖手宝喵🐾！'
    ],
    focusEnd: [
      '清脆结算！这轮专注稳稳落袋，节奏极其稳健喵🎉！',
      '实打实的专注时长已经刻入账本，离理想居所又近了一步喵🏠！',
      '刚刚专注的样子光芒万丈，小猫举起小绿旗为你喝彩喵🚩！',
      '守住心神又收获喵币，零内耗纯成长，干得漂亮喵✨！',
      '站起来远眺二十秒、伸个懒腰，再决定下一轮出击喵🌿！'
    ],
    fitness: [
      '运动打卡完成！小猫也在地板跟着认真拉伸了三秒喵💪！',
      '永久体魄上限又涨了，好身体才是长跑最硬核的底盘喵💚！',
      '低电量保底同样算数，只要动起来就是满分胜利喵🐾！',
      '精力护盾已展开，高数和财经难题见了也要退让三分喵✨！',
      '舒展完浑身轻快，小猫翻个小肚皮为你庆功喵～'
    ],
    saturday: [
      '周六法定休整日到了！结界展开，今天就心安理得抱枕放空喵🌿！',
      '周六不刷日常怪，去晒太阳、散散步、吃顿喜欢的饭吧喵☀️！',
      '懂得休整的行者才走得最远，今天允许自己彻底松开弦喵～',
      '小猫已经叼好抱枕，周六就是零负罪感充电专场喵🛋️！',
      '即使什么学习也不做也不会扣一分，这就是此间纪元的温柔喵💛！'
    ],
    buyFurniture: [
      '添置新家当啦！快点【装修布置】摆进小屋欣赏一下喵🛋️！',
      '全凭专注积攒喵币置业，守住定力又添雅物，成就感满满喵🪙！',
      '小屋越来越有书香雅致之气，离独栋花园洋房又近一大步喵🏡！',
      '小猫已经抢先在新家具上蹭了蹭，认证满分好评喵🐾！',
      '每一件小屋陈设都是专注时光的实体勋章，真好看喵✨！'
    ],
    pat: [
      '呼噜呼噜～被摸头啦！翻开书本的那一刻就已经胜过昨天的犹豫喵！',
      '摸摸头元气回满！盘捻两圈绿檀南红手串，心神立刻澄明喵✨！',
      '高数卡壳很正常，收入错题笼里慢慢拆解就好喵👾！',
      '有借必有贷，付出必留痕，小猫在草稿纸角替你盖朵梅花印喵🐾！',
      '今天也很稳健喵！不跟外界卷焦虑，只按自己的星轨前行～',
      '远山与梧桐已在前方静候，一步一印稳稳走过去喵🌿！'
    ],
    feed: [
      '嗷呜一口吃掉小鱼干！亲密度飙升，小猫把肚皮翻给你揉喵🐟！',
      '酥脆的小鱼干最香啦！保佑你今天落笔生锋、刷题丝滑如风喵✨！',
      '谢谢投喂！吃饱喝足继续替你守望 450 金线阵地喵🛡️！',
      '小鱼干入账，快乐加倍！送上双倍呼噜治愈波喵💛！',
      '囤货玻璃罐又立功啦，等扩建大平层还要摆上三层猫爬架喵🏠！'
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

  function renderHeroCombatSvg(tierOrStage, isFocusing = false) {
    return renderHeroSvg(tierOrStage, { isFighting: !!isFocusing });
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
    TAVERN_ACCOUNTS_DEFAULT,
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
    JIQIMAO_ASSET_BASES,
    HERO_INDOOR_POSES,
    HAJIMI_MOOD_META,
    renderHajimiSvg,
    HAJIMI_QUOTES,
    HAJIMI_SVG,
    HAJIMI_PAT_LINES
  };
})(window);
