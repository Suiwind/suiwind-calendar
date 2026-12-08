# 苏伊温德日历（V4.0 · v430 精修版）· 代码地图与防改崩红线（ARCH）

> 本文档是给 AI 看的“施工地图与禁区清单”。动手改代码前必须核对模块归属与红线。

## 1. 仓库核心文件地图
* **主应用入口与样式**：`index.html`、`styles.css`、`app.js`、`app-data.js`
* **锦账（财富账本）模块**：`wealth-book.css`、`wealth-book.js`、`wealth-core.js`
* **矩阵工作台模块**：`matrix-workbench.html`、`matrix-workbench.css`、`matrix-theme.css`、`matrix-workbench.js`、`matrix-page.js`
* **RPG 模块**：`rpg.css`、`rpg-data.js`、`rpg-engine.js`
* **八字合盘 & 小六壬模块**：`bazi-hepan-v5.html`、`bazi-hepan.js`、`xiaoliuren.js`
* **数据持久化与同步**：`supabase-local.js`
* **PWA 与部署配置**：`manifest.json`、`sw.js`、`.github/`

## 2. 禁止乱动区（防改崩红线）
1. **数据 100% 向下兼容**：严禁擅自更改现有 `localStorage` 键名、数据结构或 Supabase 表字段映射，确保历史账本、日程与配置无损读取。
2. **局部修改原则**：修某一个模块的样式或逻辑时，禁止顺手重构其他未提及的模块或重写全局基础样式，避免牵一发而动全身。
3. **风格一致性**：不得破坏现有的「新中式极简手账」与「祖母绿高定」双风格切换机制及暗色护眼主题变量。

## 3. 每次改动的默认验收标准（AI 必须自测后交付）
1. **代码与控制台**：无语法报错，页面运行时浏览器 Console 无新增 `Error`。
2. **双端视口检查**：在桌面端和手机端（如 390px 宽度）下均检查过核心页面与本次改动区域，确认无横向滚动条、无文字重叠、按钮可点击。
3. **写回进度**：验收通过后，同步更新 `docs/PROGRESS.md` 中的记录。
