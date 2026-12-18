# Our 100 Days — 奶油画廊 × 胶片电影感（折中版）

一个写给 CXJ 的 100 天纪念小站（HYC & CXJ · 2026.09.16 — 12.25）。

在「奶油画廊」的浅色底子上，融入了电影感细节：全站细颗粒、首页礼盒的暗场聚光舞台与取景框角标、照片页的胶片画格（片号 / 日期钢印 / 统一调色）、时间轴的 SCENE 分镜编号与齿孔装饰、页面切换时的暗场遮片，以及情书页信封后的暖光。情书阅读体验与内容配置方式都没有变。

## 上传到 GitHub Pages 前

只需要把**这些改动过的文件**覆盖回仓库（`assets/` 里的照片和 `bgm.mp3` 保持原样，不用动）：

- `index.html`、`timeline.html`、`gallery.html`、`letter.html`
- `styles.css`、`app.js`、`three-scene.js`、`data.js`
- 新增：`assets/vendor/three.module.js`（three.js 已改为本地加载，不再依赖 CDN）
- 新增：`letter.txt`（情书正文，已写好）
- 删除仓库里的 `README.txt`（旧的开发备注会被公开访问）

建议顺手删除仓库里 06–22 的大写 `.JPG` 副本和 `assets/bgm.MP3`（与 `.mp3` 重复，共约 43MB 冗余）。

## 怎么改内容

### 情书

把正文写进 `letter.txt`，**段落之间空一行**。页面会按段落逐段淡入，点击信纸可立即展开全文。

### 名字缩写与日期

都在 `data.js` 顶部：

```js
initials: "HYC & CXJ",   // 礼盒吊牌、火漆印章、信封上的字
startDate: "2026-09-16", // 首页天数、时间轴统计自动计算
targetDays: 100,
```

### 时间轴

在 `data.js` 的 `timeline` 数组里增删条目；可选的 `desc` 是副标题，`photo: "12"` 会给这条回忆配上 `assets/photos/12.jpg`。

### 照片说明与胶片日期钢印

在 `data.js` 的 `photoCaptions` 里按编号填写说明，例如 `"01": "第一次一起看海"`；没填的显示默认文案。

在 `photoDates` 里按编号填写拍摄日期，例如 `"01": "2026.09.16"`，照片右下角会显示橙色胶片钢印 `'26 09 16`；不填则不显示，只保留左上角片号（`01A`）。

### 统计数字

`stats` 里带 `compute` 的三张卡（天数 / 小时 / 分钟）会自动按 `startDate` 计算，不用手改。

## 本地预览

```bash
cd Our100DaysWebsite
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000/index.html
```

注意：`three-scene.js` 是 ES Module，必须通过 http 访问，不能直接双击打开 HTML。

## 其他说明

- 首页首屏是「拆封」封面，点击「拆开礼物」后进入，同时开始播放背景音乐；同一标签页内返回首页不再重复出现。
- 页面带 `<meta name="robots" content="noindex">`，不会被搜索引擎收录；如需公开收录，删掉各 HTML 里这一行即可。
- 礼盒与信封支持拖动旋转、点击/回车打开；照片灯箱支持 ← → / Esc 和手机左右滑动。
- 如果浏览器不支持 WebGL，礼盒与信封会自动退回静态插画（首页舞台会退回奶油底色），其余功能不受影响。
- 系统开启「减少动态效果」时，颗粒、浮动、转场与微尘动画会自动关闭。
