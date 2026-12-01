OUR 100 DAYS — 本地使用说明

文件结构：
- index.html / timeline.html / gallery.html / letter.html：四个页面
- data.js：恋爱开始日期、时间轴和统计数据
- letter.txt：情书正文（目前为空白）
- styles.css / app.js：样式与交互
- assets/photos/：从你上传的 ZIP 提取的照片（22 张）

如何预览：
1. 将整个文件夹解压到电脑。
2. 建议在文件夹目录启动本地静态服务器（因为情书页使用 fetch 读取 letter.txt）：
   macOS / Linux：python3 -m http.server 8000
   Windows：py -m http.server 8000
3. 浏览器打开 http://localhost:8000/index.html

如何写情书：
用文字编辑器打开 letter.txt，写入正文并保存。支持换行，页面会逐字显示。
不要直接双击 HTML 文件打开，否则浏览器可能阻止 fetch 读取本地 txt。

如何添加背景音乐：
把你拥有使用权的 MP3 文件命名为 bgm.mp3，放进 assets/ 文件夹。
四个页面都共用 sessionStorage 保存音乐开关意图；页面跳转后会尝试继续播放。
浏览器可能限制跨页面自动播放，若被拦截，在新页面再点一次音乐按钮即可。

照片：
已从上传的 ZIP 中提取 22 张照片，排除 macOS 生成的 ._ 元数据文件。
照片以 01、02……编号存放在 assets/photos/，页面自动扫描 jpg/png/webp/gif。
