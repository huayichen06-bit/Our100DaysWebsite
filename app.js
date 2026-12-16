(() => {
  const $ = (s) => document.querySelector(s);
  const page = document.body.dataset.page;
  const audio = $('#bgm');
  const music = $('#bgm-toggle');
  const key = 'love100_bgm';
  const timeKey = 'love100_bgm_time';
  let fadeTimer = null;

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
      sessionStorage.setItem(key, audio.paused ? '0' : '1');
      if (!Number.isNaN(audio.currentTime)) {
        sessionStorage.setItem(timeKey, String(audio.currentTime));
      }
    } catch (e) {}
  }

  function restoreBgmPosition() {
    if (!audio) return;
    try {
      const savedTime = parseFloat(sessionStorage.getItem(timeKey) || '0');
      if (!Number.isNaN(savedTime) && savedTime > 0) {
        const applyTime = () => {
          try {
            if (audio.duration && savedTime < audio.duration) {
              audio.currentTime = savedTime;
            } else if (!audio.duration) {
              audio.currentTime = savedTime;
            }
          } catch (e) {}
        };
        if (audio.readyState >= 1) applyTime();
        else audio.addEventListener('loadedmetadata', applyTime, { once: true });
      }
    } catch (e) {}
  }

  if (audio) {
    audio.volume = 0.28;
    audio.loop = true;
    restoreBgmPosition();

    try {
      if (sessionStorage.getItem(key) === '1') {
        audio.play().then(() => {
          if (music) music.textContent = '♫ 音乐已开启';
          fadeInAudio(0.28, 500);
        }).catch(() => {
          if (music) music.textContent = '♫ 点击继续播放';
        });
      }
    } catch (e) {}

    window.addEventListener('pagehide', saveBgmState);
    window.addEventListener('beforeunload', saveBgmState);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) saveBgmState();
    });
    setInterval(() => {
      if (!audio.paused) saveBgmState();
    }, 1000);
  }

  music?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (audio.paused) {
      try {
        await audio.play();
        fadeInAudio(0.28, 450);
        music.textContent = '♫ 音乐已开启';
        saveBgmState();
      } catch (e) {
        music.textContent = '♫ 点击重试';
      }
    } else {
      clearInterval(fadeTimer);
      saveBgmState();
      audio.pause();
      music.textContent = '♫ 开启音乐';
      try { sessionStorage.setItem(key, '0'); } catch (e) {}
    }
  });

  if (page === 'home' && window.siteData) {
    const start = new Date(siteData.startDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const elapsed = Math.floor((today - start) / 86400000);
    $('#day-number').textContent = Math.max(0, Math.min(elapsed, 100));
    $('#day-note').textContent =
      elapsed >= 100
        ? '第 100 天，往后的每一天也请多多指教。'
        : elapsed >= 0
        ? `距离第 100 天还有 ${100 - elapsed} 天`
        : '我们的故事即将开始。';
  }

  if (page === 'timeline' && window.siteData) {
    const stats = $('#stats-grid');
    siteData.stats.forEach((item) => {
      const el = document.createElement('article');
      el.className = 'stat-card';
      if (item.value != null) {
        el.innerHTML = `<div><span class="num">${Number(item.value).toLocaleString('en-US')}</span><span class="unit">${item.unit || ''}</span></div><div class="label">${item.label}</div>`;
      } else {
        el.innerHTML = `<div class="label">${item.label}</div><p>${item.desc || ''}</p>`;
      }
      stats.append(el);
    });

    const root = $('#timeline-list');
    siteData.timeline.forEach((item) => {
      const el = document.createElement('article');
      el.className = 'timeline-item';
      el.innerHTML = `<span class="timeline-dot"></span><div class="memory-card"><div class="memory-date">${item.date}</div><h3>${item.title}</h3>${item.desc ? `<p>${item.desc}</p>` : ''}</div>`;
      root.append(el);
    });

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.1 }
    );
    document.querySelectorAll('.timeline-item').forEach((el) => io.observe(el));
  }

  if (page === 'gallery') {
    const root = $('#gallery-grid');
    let found = 0;
    for (let i = 1; i <= 22; i++) {
      const n = String(i).padStart(2, '0');
      const figure = document.createElement('figure');
      figure.className = 'photo-card';
      figure.style.setProperty('--tilt', `${((i % 5) - 2) * 0.6}deg`);
      const img = document.createElement('img');
      img.alt = `我们的回忆 ${i}`;
      img.loading = 'lazy';
      const candidates = [
        `assets/photos/${n}.jpg`,
        `assets/photos/${n}.JPG`,
        `assets/photos/${n}.png`,
        `assets/photos/${n}.webp`,
      ];
      let idx = 0;
      img.onerror = () => {
        idx++;
        if (idx < candidates.length) {
          img.src = candidates[idx];
        } else {
          img.remove();
          const ph = document.createElement('div');
          ph.className = 'photo-placeholder';
          ph.textContent = `回忆 ${n}`;
          figure.prepend(ph);
        }
      };
      img.onload = () => found++;
      img.src = candidates[0];
      const cap = document.createElement('figcaption');
      cap.textContent = 'a little piece of us';
      figure.append(img, cap);
      root.append(figure);
    }
    setTimeout(() => {
      if (!found) $('#photo-notice').hidden = false;
    }, 900);

    const lb = $('#lightbox');
    const lbimg = $('#lightbox-image');
    let imgs = [];
    let idx = 0;
    root.addEventListener('click', (e) => {
      if (e.target.tagName === 'IMG' && e.target.naturalWidth) {
        imgs = [...root.querySelectorAll('img')].filter((x) => x.naturalWidth);
        idx = imgs.indexOf(e.target);
        lbimg.src = e.target.src;
        lb.classList.add('open');
      }
    });
    $('#lightbox-close').onclick = () => lb.classList.remove('open');
    $('#lightbox-prev').onclick = () => {
      idx = (idx - 1 + imgs.length) % imgs.length;
      lbimg.src = imgs[idx].src;
    };
    $('#lightbox-next').onclick = () => {
      idx = (idx + 1) % imgs.length;
      lbimg.src = imgs[idx].src;
    };
    lb.addEventListener('click', (e) => {
      if (e.target === lb) lb.classList.remove('open');
    });
  }

  if (page === 'letter') {
    const paper = $('#letter-paper');
    const output = $('#letter-content');
    const note = $('#empty-letter-note');
    let text = '';
    let opened = false;
    let typingStarted = false;

    fetch('letter.txt')
      .then((r) => r.text())
      .then((t) => {
        text = t.trim();
      })
      .catch(() => {});

    function startTyping() {
      if (typingStarted) return;
      typingStarted = true;
      if (!text) {
        output.textContent = '这张信纸还在等你写下内容。请把情书写入 letter.txt，保存后刷新页面。';
        note.hidden = false;
        return;
      }
      output.textContent = '';
      let i = 0;
      const type = () => {
        if (i < text.length) {
          output.textContent += text[i++];
          setTimeout(type, 35);
        }
      };
      type();
    }

    function revealLetter() {
      if (opened) return;
      opened = true;
      window.openThreeLetter?.();
      paper?.classList.add('show');
      paper?.removeAttribute('hidden');
      startTyping();
    }

    $('#open-letter')?.addEventListener('click', revealLetter, { once: true });
    document.addEventListener('letter:opened', revealLetter, { once: true });
  }
})();
