OUR 100 DAYS — THREE.JS EDITION

运行方式：
1. 解压整个文件夹。
2. 使用 VS Code 打开 Our100Days_ThreeJS 文件夹。
3. 使用 Live Server 打开 index.html（推荐），或在该目录运行：
   python3 -m http.server 8000
4. 浏览器访问 http://localhost:8000/index.html

注意：
- Three.js 从 jsDelivr CDN 加载，预览时需要联网。
- 首页礼盒支持鼠标/触控拖动旋转，点击礼盒可播放开箱动画。
- 情书页可点击信封画布或按钮触发打开动画。
- 原始 data.js 中的 17 条时间轴和 6 组统计内容已保留。
- 原 ZIP 实际没有包含 22 张照片文件（assets/photos 目录只有 macOS 元数据），所以照片页目前显示相纸占位。请把 01.jpg 至 22.jpg 放入 assets/photos/ 即可自动替换。
- 原 ZIP 的 bgm.mp3 已移动到 assets/bgm.mp3。
- letter.txt 原本为空，已原样保留；写入情书后刷新页面即可显示。
- 字体使用 Google Fonts；若无法联网会回退到系统字体。
