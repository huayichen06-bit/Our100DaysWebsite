(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const page = document.body.dataset.page;
  const data = window.siteData || {};
  const REDUCED =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k) {
      try {
        return sessionStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        sessionStorage.setItem(k, v);
      } catch (e) {}
    }
  };

  /* ==========================================================================
     日期工具
     ========================================================================== */
  function parseStart() {
    const d = new Date((data.startDate || '2026-09-16') + 'T00:00:00');
    return isNaN(d.getTime()) ? new Date(2026, 8, 16) : d;
  }

  function elapsedDays() {
    const start = parseStart();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.floor((today - start) / 86400000);
  }

  function parseDotDate(str) {
    const m = String(str || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function formatNum(n) {
    return Number(n).toLocaleString('en-US');
  }

  /* ==========================================================================
     背景音乐
     ========================================================================== */
  const audio = $('#bgm');
  const musicBtn = $('#bgm-toggle');
  const BGM_KEY = 'love100_bgm';
  const BGM_TIME_KEY = 'love100_bgm_time';
  let fadeTimer = null;

  function setMusicUi(on, text) {
    if (!musicBtn) return;
    musicBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    musicBtn.textContent = text || (on ? '♫ 音乐已开启' : '♫ 开启音乐');
  }

  function fadeInAudio(targetVol = 0.28, durationMs = 550) {
    if (!audio) return;
    clearInterval(fadeTimer);
    audio.volume = 0.02;
    const steps = 12;
    const stepMs = Math.max(20, Math.floor(durationMs / steps));
    const delta = (targetVol - audio.volume) / steps;
    fadeTimer = setInterval(() => {
      if (audio.paused) {
        clearInterval(fadeTimer);
        return;
      }
      const next = Math.min(targetVol, audio.volume + delta);
      audio.volume = next;
      if (next >= targetVol - 0.005) {
        audio.volume = targetVol;
        clearInterval(fadeTimer);
      }
    }, stepMs);
  }

  function saveBgmState() {
    if (!audio) return;
    try {
      sessionStorage.setItem(BGM_KEY, audio.paused ? '0' : '1');
      if (!Number.isNaN(audio.currentTime)) {
        sessionStorage.setItem(BGM_TIME_KEY, String(audio.currentTime));
      }
    } catch (e) {}
  }

  function restoreBgmPosition() {
    if (!audio) return;
    try {
      const savedTime = parseFloat(sessionStorage.getItem(BGM_TIME_KEY) || '0');
      if (!Number.isNaN(savedTime) && savedTime > 0) {
        const applyTime = () => {
          try {
            if (audio.duration && savedTime < audio.duration) audio.currentTime = savedTime;
            else if (!audio.duration) audio.currentTime = savedTime;
          } catch (e) {}
        };
        if (audio.readyState >= 1) applyTime();
        else audio.addEventListener('loadedmetadata', applyTime, { once: true });
      }
    } catch (e) {}
  }

  function startBgm() {
    if (!audio) return Promise.resolve(false);
    if (!audio.paused) {
      setMusicUi(true);
      return Promise.resolve(true);
    }
    return audio
      .play()
      .then(() => {
        fadeInAudio(0.28, 500);
        setMusicUi(true);
        saveBgmState();
        return true;
      })
      .catch(() => {
        setMusicUi(false);
        return false;
      });
  }

  function stopBgm() {
    if (!audio) return;
    clearInterval(fadeTimer);
    saveBgmState();
    audio.pause();
    setMusicUi(false);
    store.set(BGM_KEY, '0');
  }

  if (audio) {
    audio.volume = 0.28;
    audio.loop = true;
    restoreBgmPosition();

    if (store.get(BGM_KEY) === '1') {
      audio
        .play()
        .then(() => {
          fadeInAudio(0.28, 500);
          setMusicUi(true);
        })
        .catch(() => {
          setMusicUi(false, '♫ 点击继续播放');
        });
    }

    window.addEventListener('pagehide', saveBgmState);
    window.addEventListener('beforeunload', saveBgmState);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) saveBgmState();
    });
    setInterval(() => {
      if (!audio.paused) saveBgmState();
    }, 1000);
  }

  musicBtn?.addEventListener('click', () => {
    if (!audio) return;
    if (audio.paused) startBgm();
    else stopBgm();
  });

  /* ==========================================================================
     页面过渡：暗场遮片淡入淡出，像换一卷胶片
     ========================================================================== */
  function initTransitions() {
    const dip = document.createElement('div');
    dip.className = 'film-dip';
    dip.setAttribute('aria-hidden', 'true');
    document.body.append(dip);
    requestAnimationFrame(() => requestAnimationFrame(() => dip.classList.add('clear')));

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || /^(https?:|mailto:|tel:)/.test(href)) return;
      if (REDUCED) return;
      e.preventDefault();
      document.body.classList.add('is-leaving');
      dip.classList.remove('clear');
      setTimeout(() => {
        window.location.href = href;
      }, 300);
    });
    window.addEventListener('pageshow', () => {
      document.body.classList.remove('is-leaving');
      dip.classList.add('clear');
    });
  }

  function markReady() {
    document.body.classList.add('is-ready');
  }

  /* ==========================================================================
     首页：拆封封面
     ========================================================================== */
  function initCover() {
    const cover = $('#cover');
    if (!cover) {
      markReady();
      return;
    }
    if (store.get('love100_unsealed') === '1') {
      cover.classList.add('is-done');
      markReady();
      return;
    }
    document.body.classList.add('cover-open');

    let opening = false;
    function unsealNow() {
      if (opening) return;
      opening = true;
      store.set('love100_unsealed', '1');
      startBgm();
      cover.classList.add('is-opening');
      document.body.classList.remove('cover-open');
      markReady();
      setTimeout(
        () => {
          cover.classList.add('is-done');
        },
        REDUCED ? 0 : 900
      );
    }
    $('#unseal')?.addEventListener('click', unsealNow);
    cover.addEventListener('click', (e) => {
      if (e.target === cover) unsealNow();
    });
  }

  /* ==========================================================================
     首页：在一起的天数
     ========================================================================== */
  function initHome() {
    if (page !== 'home') return;
    const numEl = $('#day-number');
    const noteEl = $('#day-note');
    if (!numEl) return;

    const elapsed = elapsedDays();
    const target = Number(data.targetDays) || 100;
    const shown = Math.max(0, Math.min(elapsed, target));

    if (noteEl) {
      noteEl.textContent =
        elapsed >= target
          ? `第 ${target} 天，往后的每一天也请多多指教。`
          : elapsed >= 0
            ? `距离第 ${target} 天还有 ${target - elapsed} 天`
            : '我们的故事即将开始。';
    }

    if (REDUCED) {
      numEl.textContent = String(shown);
      return;
    }
    const startAt = performance.now() + 450;
    const dur = 1100;
    function tick(now) {
      const p = Math.min(1, Math.max(0, (now - startAt) / dur));
      const eased = 1 - Math.pow(1 - p, 3);
      numEl.textContent = String(Math.round(shown * eased));
      if (p < 1) requestAnimationFrame(tick);
      else numEl.textContent = String(shown);
    }
    requestAnimationFrame(tick);
  }

  /* ==========================================================================
     时间轴页：统计卡 + 时间轴
     ========================================================================== */
  function initTimeline() {
    if (page !== 'timeline') return;
    const statsRoot = $('#stats-grid');
    const elapsed = Math.max(0, elapsedDays());

    if (statsRoot) {
      (data.stats || []).forEach((item, i) => {
        const el = document.createElement('article');
        const hasNumber = item.compute || item.value != null;
        el.className = 'stat-card' + (hasNumber ? '' : ' text');
        el.style.setProperty('--i', String(i));
        if (item.compute) {
          const value =
            item.compute === 'hours' ? elapsed * 24 : item.compute === 'minutes' ? elapsed * 1440 : elapsed;
          el.innerHTML = `<div class="stat-top"><span class="num" data-count="${value}">0</span><span class="unit">${item.unit || ''}</span></div><div class="label">${item.label}</div>`;
        } else if (item.value != null) {
          el.innerHTML = `<div class="stat-top"><span class="num" data-count="${Number(item.value)}">0</span><span class="unit">${item.unit || ''}</span></div><div class="label">${item.label}</div>`;
        } else {
          el.innerHTML = `<div class="label">${item.label}</div><p>${item.desc || ''}</p>`;
        }
        statsRoot.append(el);
      });

      const counters = $$('.num[data-count]', statsRoot);
      const run = (el) => {
        const target = Number(el.dataset.count) || 0;
        if (REDUCED) {
          el.textContent = formatNum(target);
          return;
        }
        const t0 = performance.now();
        const dur = 1200;
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = formatNum(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((e) => {
              if (e.isIntersecting) {
                run(e.target);
                io.unobserve(e.target);
              }
            });
          },
          { threshold: 0.4 }
        );
        counters.forEach((c) => io.observe(c));
      } else {
        counters.forEach(run);
      }
    }

    const list = $('#timeline-list');
    if (!list) return;
    const start = parseStart();

    (data.timeline || []).forEach((item, i) => {
      const el = document.createElement('article');
      const d = parseDotDate(item.date);
      const isPrelude = d && d.getTime() < start.getTime();
      const isStart = d && d.getTime() === start.getTime();
      el.className = 'timeline-item' + (isPrelude ? ' prelude' : '');
      const tag = isPrelude
        ? '<i class="memory-tag gold">序章</i>'
        : isStart
          ? '<i class="memory-tag">起点</i>'
          : '';
      const photo = item.photo
        ? `<figure class="memory-photo"><img src="assets/photos/${String(item.photo).padStart(2, '0')}.jpg" alt="${item.title}" loading="lazy" decoding="async"></figure>`
        : '';
      el.innerHTML = `<span class="timeline-dot"></span><div class="memory-card"><span class="memory-index">SCENE ${String(i + 1).padStart(2, '0')}</span><div class="memory-date"><span>${item.date}</span>${tag}</div><h3>${item.title}</h3>${item.desc ? `<p>${item.desc}</p>` : ''}${photo}</div>`;
      list.append(el);
    });

    const items = $$('.timeline-item', list);
    if ('IntersectionObserver' in window && !REDUCED) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('visible');
              io.unobserve(e.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
      );
      items.forEach((el) => io.observe(el));
    } else {
      items.forEach((el) => el.classList.add('visible'));
    }
  }

  /* ==========================================================================
     照片页：瀑布流 + 灯箱
     ========================================================================== */
  function initGallery() {
    if (page !== 'gallery') return;
    const root = $('#gallery-grid');
    if (!root) return;

    const captions = data.photoCaptions || {};
    const dates = data.photoDates || {};
    const TOTAL = 22;
    let failed = 0;

    /* "2026.09.16" → "'26 09 16"，胶片日期钢印格式 */
    const formatStamp = (str) => {
      const m = String(str || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
      if (!m) return String(str || '');
      return `'${m[1].slice(2)} ${String(m[2]).padStart(2, '0')} ${String(m[3]).padStart(2, '0')}`;
    };

    for (let i = 1; i <= TOTAL; i++) {
      const n = String(i).padStart(2, '0');
      const figure = document.createElement('figure');
      figure.className = 'photo-card';
      figure.style.setProperty('--tilt', `${((i % 5) - 2) * 0.35}deg`);
      figure.style.setProperty('--d', `${Math.min(i, 10) * 0.05}s`);

      const media = document.createElement('div');
      media.className = 'photo-media';

      const img = document.createElement('img');
      img.alt = captions[n] || `我们的回忆 ${i}`;
      img.loading = i <= 4 ? 'eager' : 'lazy';
      img.decoding = 'async';
      const candidates = [
        `assets/photos/${n}.jpg`,
        `assets/photos/${n}.JPG`,
        `assets/photos/${n}.png`,
        `assets/photos/${n}.webp`
      ];
      let idx = 0;
      img.onerror = () => {
        idx += 1;
        if (idx < candidates.length) {
          img.src = candidates[idx];
          return;
        }
        img.remove();
        failed += 1;
        const ph = document.createElement('div');
        ph.className = 'photo-placeholder';
        ph.textContent = `回忆 ${n}`;
        media.prepend(ph);
        figure.classList.add('in');
        if (failed >= TOTAL) {
          const notice = $('#photo-notice');
          if (notice) notice.hidden = false;
        }
      };
      img.onload = () => {
        figure.classList.add('in');
      };
      img.src = candidates[0];

      const no = document.createElement('span');
      no.className = 'photo-no';
      no.setAttribute('aria-hidden', 'true');
      no.textContent = `${n}A`;

      const stamp = document.createElement('span');
      stamp.className = 'photo-stamp';
      stamp.setAttribute('aria-hidden', 'true');
      stamp.textContent = formatStamp(dates[n]);

      media.append(img, no, stamp);

      const cap = document.createElement('figcaption');
      cap.textContent = captions[n] || 'a little piece of us';
      figure.append(media, cap);
      root.append(figure);
    }

    /* 兜底：懒加载图片若迟迟没有回调，也让卡片正常显示 */
    setTimeout(() => {
      $$('.photo-card:not(.in)', root).forEach((f) => f.classList.add('in'));
    }, 3500);

    /* 灯箱 */
    const lb = $('#lightbox');
    const lbImg = $('#lightbox-image');
    const lbCap = $('#lightbox-caption');
    const lbCounter = $('#lightbox-counter');
    let imgs = [];
    let idx = 0;
    let lastFocus = null;
    let isOpen = false;

    function render() {
      if (!imgs.length) return;
      idx = ((idx % imgs.length) + imgs.length) % imgs.length;
      const el = imgs[idx];
      lbImg.src = el.currentSrc || el.src;
      lbImg.alt = el.alt || '';
      lbCap.textContent = el.alt || '';
      lbCounter.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(imgs.length).padStart(2, '0')}`;
    }

    function openLb(imgEl) {
      imgs = $$('img', root).filter((x) => x.naturalWidth > 0);
      if (!imgs.length) return;
      idx = Math.max(0, imgs.indexOf(imgEl));
      lastFocus = document.activeElement;
      render();
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lb-open');
      isOpen = true;
      $('#lightbox-close')?.focus({ preventScroll: true });
    }

    function closeLb() {
      if (!isOpen) return;
      isOpen = false;
      lb.classList.remove('open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lb-open');
      if (lastFocus && typeof lastFocus.focus === 'function') {
        lastFocus.focus({ preventScroll: true });
      }
    }

    root.addEventListener('click', (e) => {
      if (e.target.tagName === 'IMG' && e.target.naturalWidth) openLb(e.target);
    });
    $('#lightbox-close')?.addEventListener('click', closeLb);
    $('#lightbox-prev')?.addEventListener('click', () => {
      idx -= 1;
      render();
    });
    $('#lightbox-next')?.addEventListener('click', () => {
      idx += 1;
      render();
    });
    lb.addEventListener('click', (e) => {
      if (e.target === lb) closeLb();
    });
    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') {
        idx -= 1;
        render();
      } else if (e.key === 'ArrowRight') {
        idx += 1;
        render();
      }
    });

    let touchX = null;
    lb.addEventListener(
      'touchstart',
      (e) => {
        touchX = e.touches[0].clientX;
      },
      { passive: true }
    );
    lb.addEventListener(
      'touchend',
      (e) => {
        if (touchX == null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 45) {
          idx += dx < 0 ? 1 : -1;
          render();
        }
      },
      { passive: true }
    );
  }

  /* ==========================================================================
     情书页：逐段显现
     ========================================================================== */
  function initLetter() {
    if (page !== 'letter') return;
    const paper = $('#letter-paper');
    const content = $('#letter-content');
    const dateEl = $('.letter-date');
    let text = '';
    let opened = false;
    let revealStarted = false;

    if (dateEl) {
      const start = parseStart();
      const target = Number(data.targetDays) || 100;
      const d = new Date(start.getTime() + target * 86400000);
      dateEl.textContent = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    }

    const ready = fetch('letter.txt', { cache: 'no-store' })
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => {
        text = t.trim();
        return text;
      })
      .catch(() => '');

    function startReveal() {
      if (revealStarted) return;
      revealStarted = true;
      if (!text) {
        content.innerHTML = '<p class="letter-placeholder">这封信还在路上，很快就交到你手上。</p>';
        return;
      }
      content.innerHTML = '';
      const paras = text
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      paras.forEach((p, i) => {
        const el = document.createElement('p');
        el.textContent = p;
        el.style.setProperty('--pd', `${Math.min(i, 14) * 0.35}s`);
        content.append(el);
      });
      requestAnimationFrame(() =>
        requestAnimationFrame(() => $$('p', content).forEach((el) => el.classList.add('in')))
      );
    }

    function revealLetter() {
      if (opened) return;
      opened = true;
      if (typeof window.openThreeLetter === 'function') window.openThreeLetter();
      const stage = $('.letter-stage');
      if (stage) stage.classList.add('is-open');
      if (paper) {
        paper.classList.add('show');
        paper.removeAttribute('hidden');
      }
      ready.then(() => startReveal());
    }

    $('#open-letter')?.addEventListener('click', revealLetter);
    document.addEventListener('letter:opened', revealLetter, { once: true });

    const revealAll = () => {
      if (paper) paper.classList.add('reveal-all');
    };
    content?.addEventListener('click', revealAll);
    content?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        revealAll();
      }
    });
  }

  /* ==========================================================================
     启动
     ========================================================================== */
  initTransitions();
  initCover();
  initHome();
  initTimeline();
  initGallery();
  initLetter();
})();
