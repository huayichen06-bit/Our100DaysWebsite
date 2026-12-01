
(() => {
  const $ = (s, root = document) => root.querySelector(s);

  const audio = $("#bgm");
  const bgmButton = $("#bgm-toggle");
  const STORAGE_KEY = "love100_bgm_wanted";

  // 兼容 file:// 环境下浏览器限制 sessionStorage 的情况
  let memoryWanted = false;

  const safeGetWanted = () => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {
      return memoryWanted;
    }
  };

  const safeSetWanted = value => {
    memoryWanted = Boolean(value);
    try {
      sessionStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    } catch (_) {}
  };

  const savedWanted = safeGetWanted();

  // ==============================
  // 背景音乐
  // ==============================

  function setBgmButton(playing) {
    if (!bgmButton) return;

    bgmButton.textContent = playing
      ? "♫ 音乐已开启"
      : "♫ 开启音乐";

    bgmButton.setAttribute("aria-pressed", String(playing));
  }

  async function startBgm() {
    if (!audio) return;

    safeSetWanted(true);

    try {
      await audio.play();
      setBgmButton(true);
    } catch (err) {
      setBgmButton(false);

      if (bgmButton) {
        bgmButton.title =
          "请先在 assets 文件夹放入 bgm.mp3，再点击开启音乐";

        bgmButton.textContent = "♫ 添加音乐后开启";
      }

      safeSetWanted(false);
    }
  }

  function stopBgm() {
    if (audio) audio.pause();

    safeSetWanted(false);
    setBgmButton(false);
  }

  if (audio) {
    audio.loop = true;
    audio.volume = 0.32;

    if (savedWanted) startBgm();
  }

  setBgmButton(savedWanted);

  bgmButton?.addEventListener("click", () => {
    if (audio && !audio.paused) {
      stopBgm();
    } else {
      startBgm();
    }
  });

  // ==============================
  // 底部导航
  // ==============================

  const page = document.body.dataset.page;

  document.querySelectorAll(".site-nav a").forEach(a => {
    if (a.dataset.page === page) {
      a.classList.add("active");
    }
  });

  // ==============================
  // 首页：计算相爱天数
  // ==============================

  const dayNumber = $("#day-number");

  if (dayNumber && window.siteData) {
    const start = new Date(`${siteData.startDate}T00:00:00`);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const elapsed = Math.floor((today - start) / 86400000);
    dayNumber.textContent = Math.min(elapsed, 100);

    const day100 = new Date(start);
    day100.setDate(day100.getDate() + 100);

    const fmt = d =>
      `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;

    if (elapsed > 0) {
      dayNumber.textContent = Math.min(elapsed, 100);

      const note = $("#day-note");

      if (note) {
        note.textContent =
          elapsed >= 100
            ? "第 100 天，往后的每一天也请多多指教。"
            : `距离第 100 天还有 ${100 - elapsed} 天 · ${fmt(day100)}`;
      }
    } else {
      dayNumber.textContent = "100";

      const note = $("#day-note");

      if (note) {
        note.textContent =
          `我们的故事将在 ${fmt(start)} 开始。`;
      }
    }
  }

  // ==============================
  // 时间轴与统计数字
  // ==============================

  if (page === "timeline" && window.siteData) {
    const statsRoot = $("#stats-grid");

    if (statsRoot) {
      siteData.stats.forEach((item, index) => {
        const card = document.createElement("article");

        card.className =
          `paper-card stat-card ${item.value == null ? "text-stat" : ""}`;

        if (item.value != null) {
          card.innerHTML = `
            <div>
              <span class="num" data-target="${item.value}">0</span>
              <span class="unit">${item.unit || ""}</span>
            </div>
            <div class="label">${item.label}</div>
          `;
        } else {
          card.innerHTML = `
            <div class="label">${item.label}</div>
            <p>${item.desc || ""}</p>
          `;
        }

        statsRoot.appendChild(card);
      });
    }

    // 数字递增动画
    const counters = [
      ...document.querySelectorAll(".num[data-target]")
    ];

    const countObserver =
      "IntersectionObserver" in window
        ? new IntersectionObserver(entries => {
            entries.forEach(entry => {
              if (!entry.isIntersecting || entry.target.dataset.done) {
                return;
              }

              const el = entry.target;
              const target = Number(el.dataset.target);
              const duration = 1300;
              const startAt = performance.now();

              el.dataset.done = "1";

              const tick = now => {
                const p = Math.min(
                  (now - startAt) / duration,
                  1
                );

                const eased = 1 - Math.pow(1 - p, 3);

                el.textContent = Math.round(
                  target * eased
                ).toLocaleString("en-US");

                if (p < 1) {
                  requestAnimationFrame(tick);
                }
              };

              requestAnimationFrame(tick);
              countObserver.unobserve(el);
            });
          }, { threshold: 0.35 })
        : null;

    counters.forEach(el => {
      if (countObserver) {
        countObserver.observe(el);
      } else {
        el.textContent =
          Number(el.dataset.target).toLocaleString("en-US");
      }
    });

    // 生成时间轴内容
    const root = $("#timeline-list");

    if (root) {
      siteData.timeline.forEach((item, i) => {
        const card = document.createElement("article");

        const text = `${item.title} ${item.desc || ""}`;

        let kind = "kind-date";
        let tag = "我们的日常";

        if (/游戏|比赛|MC|文明|双人成行/.test(text)) {
          kind = "kind-game";
          tag = "PLAY TOGETHER";
        } else if (/演唱会|电影|剧|唱了歌/.test(text)) {
          kind = "kind-show";
          tag = "一起看世界";
        } else if (/迪士尼|灯笼|烟花/.test(text)) {
          kind = "kind-disney";
          tag = "特别企划";
        }

        card.className = "timeline-item";

        card.innerHTML = `
          <span class="timeline-dot"></span>
          <div class="memory-card ${kind}">
            <div class="memory-date">${item.date}</div>
            <h3>${item.title}</h3>
            ${item.desc ? `<p>${item.desc}</p>` : ""}
            <span class="memory-tag">${tag}</span>
          </div>
        `;

        root.appendChild(card);
      });
    }

    // 时间轴滚动显示动画
    const reveal =
      "IntersectionObserver" in window
        ? new IntersectionObserver(entries => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                reveal.unobserve(entry.target);
              }
            });
          }, { threshold: 0.12 })
        : null;

    document.querySelectorAll(".timeline-item").forEach(el => {
      if (reveal) {
        reveal.observe(el);
      } else {
        el.classList.add("visible");
      }
    });
  }

  // ==============================
  // 照片墙
  // ==============================

  if (page === "gallery") {
    const grid = $("#gallery-grid");

    if (grid) {
      // 照片文件名为 01.jpg 至 22.jpg
      for (let i = 1; i <= 22; i++) {
        const number = String(i).padStart(2, "0");

        const src = `assets/photos/${number}.jpg`;

        const figure = document.createElement("figure");
        figure.className = "photo-card";

        figure.style.setProperty(
          "--tilt",
          `${((i % 5) - 2) * 0.65}deg`
        );

        const img = document.createElement("img");

        img.src = src;
        img.alt = `我们的回忆 ${i}`;
        img.loading = "lazy";

        img.onerror = () => figure.remove();

        img.addEventListener("click", () => {
          openLightbox(img.src, img.alt);
        });

        const caption = document.createElement("figcaption");

        caption.textContent = "a little piece of us";

        figure.append(img, caption);
        grid.appendChild(figure);
      }
    }
  }

  // ==============================
  // 照片放大浏览
  // ==============================

  const lightbox = $("#lightbox");

  let currentImages = [];
  let currentIndex = 0;

  function openLightbox(src, alt) {
    if (!lightbox) return;

    currentImages = [
      ...document.querySelectorAll(".photo-card img")
    ].filter(img => img.complete && img.naturalWidth);

    currentIndex = Math.max(
      0,
      currentImages.findIndex(img => img.src === src)
    );

    showLightbox();

    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function showLightbox() {
    const img = $("#lightbox-image");

    if (img && currentImages[currentIndex]) {
      img.src = currentImages[currentIndex].src;
      img.alt = currentImages[currentIndex].alt;
    }
  }

  function closeLightbox() {
    lightbox?.classList.remove("open");
    lightbox?.setAttribute("aria-hidden", "true");
  }

  $("#lightbox-close")?.addEventListener(
    "click",
    closeLightbox
  );

  $("#lightbox-prev")?.addEventListener("click", () => {
    if (!currentImages.length) return;

    currentIndex =
      (currentIndex - 1 + currentImages.length) %
      currentImages.length;

    showLightbox();
  });

  $("#lightbox-next")?.addEventListener("click", () => {
    if (!currentImages.length) return;

    currentIndex =
      (currentIndex + 1) % currentImages.length;

    showLightbox();
  });

  lightbox?.addEventListener("click", e => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeLightbox();
    }

    if (
      e.key === "ArrowLeft" &&
      lightbox?.classList.contains("open")
    ) {
      $("#lightbox-prev")?.click();
    }

    if (
      e.key === "ArrowRight" &&
      lightbox?.classList.contains("open")
    ) {
      $("#lightbox-next")?.click();
    }
  });

  // ==============================
  // 情书页面
  // ==============================

  if (page === "letter") {
    const openBtn = $("#open-letter");
    const envelope = $("#envelope");
    const paper = $("#letter-paper");
    const output = $("#letter-content");

    let letterText = "";

    const letterFile = $("#letter-file");

    // 通过服务器打开时，自动读取 letter.txt
    // 直接打开 HTML 时，改为手动选择文件
    if (window.location.protocol !== "file:") {
      fetch("./letter.txt")
        .then(r => {
          if (!r.ok) {
            throw new Error("letter.txt not found");
          }

          return r.text();
        })
        .then(text => {
          letterText = text.trim();
        })
        .catch(() => {
          letterText = "";
        });
    }

    // 允许本地直接选择 letter.txt
    letterFile?.addEventListener("change", () => {
      const file =
        letterFile.files && letterFile.files[0];

      if (!file) return;

      const reader = new FileReader();

      reader.onload = () => {
        letterText = String(reader.result || "").trim();
      };

      reader.readAsText(file, "UTF-8");
    });

    openBtn?.addEventListener("click", async () => {
      envelope?.classList.add("opened");
      paper?.classList.add("show");

      if (!letterText) {
        output.textContent =
          "这里还留着一张空白信纸。请先选择你写好的 letter.txt 文件，再点击“拆开这封信”。";

        output.classList.remove("type-cursor");
        return;
      }

      output.textContent = "";
      output.classList.add("type-cursor");

      let i = 0;

      const type = () => {
        if (i < letterText.length) {
          output.textContent += letterText.slice(i, i + 1);
          i++;

          setTimeout(
            type,
            letterText[i - 1] === "\n" ? 260 : 42
          );
        } else {
          output.classList.remove("type-cursor");
        }
      };

      type();
    }, { once: true });
  }

})();
