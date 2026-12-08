export const MILESTONES = [
  {
    id: 'ncre',
    label: 'NCRE 二级 WPS Office',
    date: '2027-03-27',
    shortLabel: '二级开考',
    tone: 'emerald',
  },
];

export const REGISTRATION_WINDOW = {
  start: '2026-12-25',
  end: '2027-01-15',
  examWindow: '以中国教育考试网及各省考院通知为准',
  url: 'https://ncre.neea.edu.cn/',
};

export const TARGET_BREAKDOWN = {
  total: 84,
  pass: 60,
  good: 80,
  excellent: 90,
  modules: [
    { key: 'mcq', label: '选择题', target: 15, max: 20, note: '无单科门槛，碎片时间刷题稳拿 14–16 分' },
    { key: 'ppt', label: 'WPS 演示', target: 19, max: 20, note: '最易拿满，母版+动画稳保 18–20 分' },
    { key: 'word', label: 'WPS 文字', target: 26, max: 30, note: '样式/分节/目录/邮件合并套路固定' },
    { key: 'excel', label: 'WPS 表格', target: 24, max: 30, note: '重点抓高频函数与数据透视表' },
  ],
};

export const PHASES = [
  {
    id: 'phase-01',
    code: '01',
    dateRange: '阶段一 · 基础搭建',
    startDate: '2026-12-01',
    endDate: '2027-01-05',
    title: '报名确认、安装专用版与概念地图',
    subtitle: '完成报名核对 + 安装教育考试专用版 + 认清核心概念与菜单结构。',
    strategyTip: '确认科目代码 67（WPS Office），从中国教育考试网下载教育考试专用版。',
    tasks: [
      { id: 'p2-reg', date: '步骤 1', title: '核对本省 NCRE 网上报名通知并报名', note: '登录中国教育考试网，确认科目代码 67', tag: '报名' },
      { id: 'p2-env', date: '步骤 2', title: '核对官方最新考试版软件（关注红标 12.1.0 版）并安装', note: '12月下旬报名开启后去 ncre.neea.edu.cn 看是否已更新为新版红标 12.1.0「WPS教育考试版」，以官网为准，勿盲装老网盘蓝标包', tag: '环境搭建' },
      { id: 'p2-diff', date: '步骤 3', title: '通读速查宝典：10 个底层核心概念', note: '样式/分节符/取消同前节/母版/绝对引用', tag: '概念地图' },
      { id: 'p2-diag', date: '步骤 4', title: '刷 1 次「20题全真小测」摸底', note: '了解当前公共基础与 WPS 专项起点分数', tag: '摸底评估' },
    ],
  },
  {
    id: 'phase-02',
    code: '02',
    dateRange: '阶段二 · 真题二刷',
    startDate: '2027-01-06',
    endDate: '2027-02-15',
    title: '真题跟练 + 48h 脱视频独立二刷',
    subtitle: '每套按「演示→文字→表格」推进，48 小时后脱视频独立二刷。',
    strategyTip: '48h 后脱视频二刷 + 80分验卷自查清单核对细节，是稳拿 80+ 的关键。',
    tasks: [
      { id: 'p3-w1', date: '第 1–3 套', title: '真题第 1—3 套跟练 + 48h 独立二刷', note: '先吃透演示(母版/动画/切换)与文字基础排版', tag: '入门奠基' },
      { id: 'p3-w2', date: '第 4–6 套', title: '真题第 4—6 套跟练 + 48h 独立二刷', note: '主攻文字长文档：样式+多级编号+分节页眉页脚+目录', tag: '文字破局' },
      { id: 'p3-w3', date: '第 7–9 套', title: '真题第 7—9 套跟练 + 48h 独立二刷', note: '主攻邮件合并+表格高频函数(VLOOKUP/SUMIFS/IF)', tag: '核心攻坚' },
      { id: 'p3-w4', date: '第 10–12 套', title: '真题第 10—12 套跟练 + 48h 独立二刷', note: '主攻表格透视表+条件格式+模拟分析+图表修饰', tag: '表格冲高' },
      { id: 'p3-mcq', date: '阶段复盘', title: '第 1—12 套高频卡点三刷 + 选择题错题清零', note: '用「80分验卷自查清单」逐条排除隐形扣分', tag: '阶段验收' },
    ],
  },
  {
    id: 'phase-03',
    code: '03',
    dateRange: '阶段三 · 模考冲刺',
    startDate: '2027-02-16',
    endDate: '2027-03-31',
    title: '限时 120 分钟全真模考冲 80+',
    subtitle: '用内置考场配时计时器做完整套卷（第 13—15 套及模考），按趋势曲线补齐最短板。',
    strategyTip: '考场配时建议：选择 15m → 演示 20m → 文字 30m → 表格 45m → 验卷保存 10m。',
    tasks: [
      { id: 'p5-s13', date: '第 13–15 套', title: '真题第 13—15 套完整跟练与脱视频二刷', note: '补齐最后三套新题型与生僻操作', tag: '收尾套题' },
      { id: 'p5-m1', date: '模考 1', title: '全真模考 1（120 分钟严格计时）', note: '记录选择/演示/文字/表格四项估分', tag: '全真模考' },
      { id: 'p5-m2', date: '模考 2', title: '全真模考 2 + 针对失分最高模块专项回炉', note: '目标总分 ≥ 75 分', tag: '全真模考' },
      { id: 'p5-m3', date: '模考 3', title: '全真模考 3 + 选择题错题池清零', note: '目标总分稳定 ≥ 80 分', tag: '冲刺 80+' },
      { id: 'p5-final', date: '考前终检', title: '打印准考证、再过一遍高频错题与秒杀口诀', note: '轻装上阵，稳拿良好/优秀证书！', tag: '考前终检' },
    ],
  },
];

export const RESOURCES = [
  {
    tag: '官方核心',
    title: '中国教育考试网 NCRE 官网（报名 / 大纲 / 样题 / 软件）',
    url: 'https://ncre.neea.edu.cn/',
    desc: '查看本省报名通知；在「相关下载」核对并获取最新官方考试软件（关注是否已更新为红标 12.1.0 教育考试版）及最新大纲/样题。',
  },
  {
    tag: '真题检索',
    title: 'B站搜索：计算机二级 WPS 真题精讲',
    url: 'https://search.bilibili.com/all?keyword=%E8%AE%A1%E7%AE%97%E6%9C%BA%E4%BA%8C%E7%BA%A7WPS%E7%9C%9F%E9%A2%98%E7%B2%BE%E8%AE%B2',
    desc: '按最新播放量/发布时间挑口碑教程，配合 48h 脱视频二刷效果最佳。',
  },
  {
    tag: '专项检索',
    title: 'B站搜索：二级 WPS 文字长文档与邮件合并',
    url: 'https://search.bilibili.com/all?keyword=%E4%BA%8C%E7%BA%A7WPS%E6%96%87%E5%AD%97%E9%82%AE%E4%BB%B6%E5%90%88%E5%B9%B6%E5%88%86%E8%8A%82%E7%AC%A6',
    desc: '专治分节符、取消同前节、多级编号绑定样式与邮件合并，卡哪步搜哪步。',
  },
  {
    tag: '专项检索',
    title: 'B站搜索：二级 WPS 表格函数与数据透视表',
    url: 'https://search.bilibili.com/all?keyword=%E4%BA%8C%E7%BA%A7WPS%E8%A1%A8%E6%A0%BC%E5%87%BD%E6%95%B0%E6%95%B0%E6%8D%AE%E9%80%8F%E8%A7%86%E8%A1%A8',
    desc: '重点查 VLOOKUP、SUMIFS、DATEDIF 与透视表细节。',
  },
  {
    tag: '官方查漏',
    title: 'WPS 学堂｜计算机二级高效通关课',
    url: 'https://www.wps.cn/learning/course/detail/id/330010.html?sid=460',
    desc: '建议用来查漏补缺单个薄弱知识点。',
  },
  {
    tag: '进阶参考',
    title: '微软官方 Excel 函数与实战学习中心',
    url: 'https://support.microsoft.com/zh-cn/excel',
    desc: '用于办公函数语法查漏与实战进阶。',
  },
];
