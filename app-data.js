/* 苏伊温德日历 V4.1 · 静态基础数据层
 * 仅存放公历、农历、节气、法定节假日与通用模板；不含任何个人学习进度、考证路线或隐私配置。
 * 专属学习计划由登录后的私人档案（privateProfile.learning）动态注入。
 */
(function(global){
'use strict';

const APP_VERSION = 'V4.1.0';
const APP_CACHE_TAG = 'v432';
const LEARNING_TIME_ZONE = 'Asia/Shanghai';

const BASE_DEFAULTS = {
  LEARNING_CONFIG: {
    militaryStart: '',
    militaryEnd: '',
    resumeDate: '',
    examDate: '',
    contentDeadline: '',
    round1SoftTarget: '',
    transferPlanStart: '',
    transferWindowStart: '',
    transferWindowEnd: '',
    transferStatus: ''
  },
  DEFAULT_LEARNING_COUNTDOWNS: [],
  V150_MILESTONES: [],
  REVIEW_OFFSETS: [1, 3, 7, 14, 30],
  STUDY_SUBJECTS: ['综合', '阅读', '专业', '其他'],
  ROADMAP_THEMES: {},
  V158_TIME_CLASSES: {
    'CORE-DEEP': {label:'CORE-DEEP 深度学习', count:true, group:'核心', help:'做题、学新内容、案例分析等持续认知加工。'},
    'CORE-RETRIEVAL': {label:'CORE-RETRIEVAL 提取复习', count:true, group:'核心', help:'闭卷回忆、错题提取、间隔复习、模拟测验。'},
    'ACTIVE-CLASS': {label:'ACTIVE-CLASS 主动网课/课堂', count:true, group:'核心', help:'专注听课并做笔记/题目，课后能闭卷回忆。'},
    'OTHER-ACADEMIC': {label:'OTHER-ACADEMIC 其他学习/拓展', count:false, group:'其他', help:'其他课程、竞赛或拓展学习。'},
    'ADMIN': {label:'ADMIN 行政/排版/找资料', count:false, group:'其他', help:'排版、下载资料、整理文件、计划等。'},
    'REST': {label:'REST 休息/娱乐', count:false, group:'其他', help:'恢复、游戏、约会、散步等，不冒充学习。'}
  },
  ENGLISH_SKILL_PLAN_ORDER: [],
  ENGLISH_SKILL_DAILY_BLOCKS: [],
  FINANCE_PLAN: [],
  FINANCE_EXEC_ORDER: [],
  FINANCE_PHASES: [],
  MATH_PLAN: [],
  ENGLISH_SKILLS: [],
  ENGLISH_LESSON_TOTAL: 0,
  ENGLISH_VIDEO_SEGMENT_TOTAL: 0,
  ENGLISH_VOCAB_LESSONS: [],
  DEFAULT_SCHEDULE_PROFILE: {
    term: {start:'', end:'', weeks:20},
    activityPeriod: {start:'', end:''},
    breaks: [],
    autoRules: {
      morningStudy: {enabled:false, triggerStart:'08:20', start:'07:40', end:'08:10', name:'早自习', room:'', note:''},
      eveningStudy: {enabled:false, days:[1,2,3,4], start:'19:00', end:'20:30', name:'晚自习', room:''},
      sundayCommentary: {enabled:false, day:0, start:'19:30', end:'19:45', name:'晚点评', room:'', note:''}
    },
    courses: []
  }
};

const SOLAR_TERM_NAMES = ['小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至'];
const SOLAR_TERM_MINUTES = [0,21208,42467,63836,85337,107014,128867,150921,173149,195551,218072,240693,263343,285989,308563,331033,353350,375494,397447,419210,440795,462224,483532,504758];
const LUNAR_FESTIVALS = {
  '正月-1':'春节','正月-15':'元宵节','五月-5':'端午节','七月-7':'七夕',
  '八月-15':'中秋节','九月-9':'重阳节','十二月-8':'腊八节'
};
const SOLAR_FESTIVALS = {'01-01':'元旦','05-01':'劳动节','10-01':'国庆节'};

const HOLIDAY_RANGES = [
  ['2026-01-01','2026-01-03','holiday','元旦假期'],
  ['2026-02-15','2026-02-23','holiday','春节假期'],
  ['2026-04-04','2026-04-06','holiday','清明假期'],
  ['2026-05-01','2026-05-05','holiday','劳动节假期'],
  ['2026-06-19','2026-06-21','holiday','端午假期'],
  ['2026-09-25','2026-09-27','holiday','中秋假期'],
  ['2026-10-01','2026-10-07','holiday','国庆假期']
];
const HOLIDAY_WORKDAYS = ['2026-01-04','2026-02-14','2026-02-28','2026-05-09','2026-09-20','2026-10-10'];

const clone = v => JSON.parse(JSON.stringify(v));

const DATA_OBJ = {
  APP_VERSION, APP_CACHE_TAG, LEARNING_TIME_ZONE,
  ...clone(BASE_DEFAULTS),
  SOLAR_TERM_NAMES, SOLAR_TERM_MINUTES, LUNAR_FESTIVALS, SOLAR_FESTIVALS,
  HOLIDAY_RANGES, HOLIDAY_WORKDAYS,
  resetPrivateProfile() {
    for (const k of Object.keys(BASE_DEFAULTS)) {
      DATA_OBJ[k] = clone(BASE_DEFAULTS[k]);
    }
  },
  applyPrivateProfile(learning) {
    DATA_OBJ.resetPrivateProfile();
    if (!learning || typeof learning !== 'object') return;
    for (const k of Object.keys(BASE_DEFAULTS)) {
      if (learning[k] !== undefined) {
        DATA_OBJ[k] = clone(learning[k]);
      }
    }
  }
};

global.SUIWIND_DATA = DATA_OBJ;
})(window);
