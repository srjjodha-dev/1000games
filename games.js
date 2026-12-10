(() => {
  const hubScreen = document.getElementById('hubScreen');
  const hubGrid = document.getElementById('hubGrid');
  const hubCoins = document.getElementById('hubCoins');
  const hubMute = document.getElementById('hubMute');
  const hubSearch = document.getElementById('hubSearch');
  const hubCategories = document.getElementById('hubCategories');
  const hubMeta = document.getElementById('hubMeta');
  const btnPrevPage = document.getElementById('btnPrevPage');
  const btnNextPage = document.getElementById('btnNextPage');
  const pageInfo = document.getElementById('pageInfo');
  const btnRandomGame = document.getElementById('btnRandomGame');
  const btnHeroPlay = document.getElementById('btnHeroPlay');
  const hubLevel = document.getElementById('hubLevel');
  const hubXpFill = document.getElementById('hubXpFill');

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const domStage = document.getElementById('domGameStage');
  const miniHud = document.getElementById('miniHud');
  const miniTitle = document.getElementById('miniTitle');
  const miniScore = document.getElementById('miniScore');
  const miniBest = document.getElementById('miniBest');
  const miniMute = document.getElementById('miniMute');

  const miniGameOver = document.getElementById('miniGameOver');
  const miniRecordBadge = document.getElementById('miniRecordBadge');
  const miniOverTitle = document.getElementById('miniOverTitle');
  const miniFinalScore = document.getElementById('miniFinalScore');
  const miniEarnedCoins = document.getElementById('miniEarnedCoins');

  const PAGE_SIZE = 40;
  let currentCat = 'All';
  let currentQuery = '';
  let currentPage = 1;

  function getSave() {
    try {
      const raw = JSON.parse(localStorage.getItem('apex_runner_save') || '{}');
      return {
        bestScore: raw.bestScore || 0,
        coins: raw.coins || 0,
        unlocked: Array.isArray(raw.unlocked) ? raw.unlocked : ['apex'],
        selectedCar: raw.selectedCar || 'apex',
      };
    } catch {
      return { bestScore: 0, coins: 0, unlocked: ['apex'], selectedCar: 'apex' };
    }
  }

  function addCoins(amount) {
    if (amount <= 0) return;
    const s = getSave();
    s.coins += amount;
    localStorage.setItem('apex_runner_save', JSON.stringify(s));
  }

  function getBests() {
    try {
      return JSON.parse(localStorage.getItem('apex_arcade_bests') || '{}');
    } catch {
      return {};
    }
  }

  function setBest(id, score) {
    const bests = getBests();
    const isNew = score > (bests[id] || 0);
    if (isNew) {
      bests[id] = score;
      localStorage.setItem('apex_arcade_bests', JSON.stringify(bests));
    }
    return isNew;
  }

  function getFilteredCatalog() {
    const q = currentQuery.trim().toLowerCase();
    return window.GAME_CATALOG.filter((g) => {
      if (currentCat !== 'All' && g.cat !== currentCat) return false;
      if (q && !g.title.toLowerCase().includes(q) && !g.desc.toLowerCase().includes(q) && !g.cat.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderCategories() {
    const cats = ['All', 'Racing', 'Math', 'Words', 'Science', 'Geography', 'Logic', 'Arcade', 'Action', 'Reflex', 'Sports', 'Rhythm', 'Shooter'];
    hubCategories.innerHTML = '';
    cats.forEach((cat) => {
      const count = cat === 'All'
        ? window.GAME_CATALOG.length
        : window.GAME_CATALOG.filter((g) => g.cat === cat).length;
      const btn = document.createElement('button');
      btn.className = `cat-chip ${currentCat === cat ? 'active' : ''}`;
      btn.textContent = `${cat} (${count})`;
      btn.onclick = () => {
        currentCat = cat;
        currentPage = 1;
        renderCategories();
        renderHub();
      };
      hubCategories.appendChild(btn);
    });
  }

  function renderHub() {
    const save = getSave();
    const bests = getBests();
    hubCoins.textContent = save.coins.toLocaleString();
    const totalXp = save.coins * 4 + Object.values(bests).reduce((a, b) => a + b, 0) + save.bestScore;
    const lvl = 1 + Math.floor(totalXp / 500);
    const pct = Math.round(((totalXp % 500) / 500) * 100);
    if (hubLevel) hubLevel.textContent = `LVL ${lvl}`;
    if (hubXpFill) hubXpFill.style.width = `${Math.max(8, pct)}%`;

    const filtered = getFilteredCatalog();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    currentPage = Math.min(currentPage, totalPages);
    const start = (currentPage - 1) * PAGE_SIZE;
    const slice = filtered.slice(start, start + PAGE_SIZE);

    hubMeta.textContent = `Showing ${filtered.length ? start + 1 : 0}–${start + slice.length} of ${filtered.length.toLocaleString()} games (${window.GAME_CATALOG.length.toLocaleString()} total)`;
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    btnPrevPage.disabled = currentPage <= 1;
    btnNextPage.disabled = currentPage >= totalPages;

    hubGrid.innerHTML = '';
    slice.forEach((g) => {
      const best = g.id === 'apex' ? save.bestScore : (bests[g.id] || 0);
      const el = document.createElement('div');
      el.className = 'hub-card';
      el.innerHTML = `
        <div class="hub-card-top">
          <span class="hub-icon-medallion">${g.icon}</span>
          <span class="hub-best">BEST ${best.toLocaleString()}</span>
        </div>
        <div class="hub-cat-tag">#${g.num} • ${g.cat}</div>
        <div class="hub-name">${g.title}</div>
        <div class="hub-desc">${g.desc}</div>
        <button class="hub-play">PLAY NOW</button>
      `;
      el.onclick = () => launchGame(g);
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        const rx = (0.5 - py) * 12;
        const ry = (px - 0.5) * 14;
        el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
      hubGrid.appendChild(el);
    });
  }

  // ==================== STAGE CONTROLLER ====================
  let activeMini = null;
  let activeGameDef = null;
  let rafId = null;
  let lastTs = 0;

  function resizeMiniCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(360, Math.floor(rect.width));
    const h = Math.max(560, Math.floor(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function stopCurrent() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (activeMini && activeMini.cleanup) activeMini.cleanup();
    activeMini = null;
    window.ApexRunner.exit();
    canvas.classList.add('hidden');
    domStage.classList.add('hidden');
    miniHud.classList.add('hidden');
    miniGameOver.classList.add('hidden');
  }

  function showHub() {
    stopCurrent();
    hubScreen.classList.remove('hidden');
    renderHub();
  }

  function launchGame(def) {
    if (def.engine === 'apex') {
      stopCurrent();
      hubScreen.classList.add('hidden');
      window.ApexRunner.enter(def.cfg || {});
      return;
    }

    stopCurrent();
    hubScreen.classList.add('hidden');
    activeGameDef = def;
    const bests = getBests();
    miniTitle.textContent = def.title;
    miniScore.textContent = '0';
    miniBest.textContent = (bests[def.id] || 0).toLocaleString();
    miniHud.classList.remove('hidden');

    const api = {
      setScore(s) { miniScore.textContent = s.toLocaleString(); },
      gameOver(score, coins) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        if (activeMini && activeMini.cleanup) activeMini.cleanup();
        activeMini = null;
        const isNew = setBest(def.id, score);
        addCoins(coins);
        miniFinalScore.textContent = score.toLocaleString();
        miniEarnedCoins.textContent = `+${coins}`;
        miniRecordBadge.classList.toggle('hidden', !isNew);
        miniOverTitle.textContent = `${def.title} OVER`;
        miniGameOver.classList.remove('hidden');
      },
    };

    const factory = window.GAME_ENGINES[def.engine];
    activeMini = factory(api, def.cfg || {});

    if (activeMini.type === 'canvas') {
      canvas.classList.remove('hidden');
      const { w, h } = resizeMiniCanvas();
      activeMini.init(w, h);
      lastTs = performance.now();
      const tick = (ts) => {
        if (!activeMini) return;
        const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
        lastTs = ts;
        const rect = canvas.getBoundingClientRect();
        const cw = Math.max(360, Math.floor(rect.width));
        const ch = Math.max(560, Math.floor(rect.height));
        activeMini.update(dt, cw, ch);
        if (activeMini) {
          activeMini.draw(ctx, cw, ch);
          const vig = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.72);
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, 'rgba(2,4,12,0.48)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, cw, ch);
        }
        if (activeMini) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } else {
      domStage.classList.remove('hidden');
      activeMini.init(domStage);
    }
  }

  // Input forwarding
  window.addEventListener('keydown', (e) => {
    if (activeMini && activeMini.onKey) activeMini.onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (activeMini && activeMini.onKeyUp) activeMini.onKeyUp(e.code);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!activeMini || !activeMini.onPointer) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * Math.max(360, Math.floor(rect.width));
    const y = ((e.clientY - rect.top) / rect.height) * Math.max(560, Math.floor(rect.height));
    activeMini.onPointer(x, y);
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!activeMini || !activeMini.onPointerDown) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * Math.max(360, Math.floor(rect.width));
    const y = ((e.clientY - rect.top) / rect.height) * Math.max(560, Math.floor(rect.height));
    activeMini.onPointerDown(x, y);
  });
  window.addEventListener('pointerup', () => {
    if (activeMini && activeMini.onPointerUp) activeMini.onPointerUp();
  });

  // Hub controls
  hubSearch.addEventListener('input', (e) => {
    currentQuery = e.target.value;
    currentPage = 1;
    renderHub();
  });
  btnPrevPage.onclick = () => { if (currentPage > 1) { currentPage--; renderHub(); hubScreen.scrollTop = 0; } };
  btnNextPage.onclick = () => { currentPage++; renderHub(); hubScreen.scrollTop = 0; };
  btnRandomGame.onclick = () => {
    const g = window.GAME_CATALOG[Math.floor(Math.random() * window.GAME_CATALOG.length)];
    launchGame(g);
  };

  if (btnHeroPlay) btnHeroPlay.onclick = () => launchGame(window.GAME_CATALOG[0]);
  document.getElementById('btnBackHub').onclick = showHub;
  document.getElementById('btnMiniHub').onclick = showHub;
  document.getElementById('btnMiniRetry').onclick = () => activeGameDef && launchGame(activeGameDef);

  function syncMuteIcons() {
    const icon = window.sfx.muted ? '🔇' : '🔊';
    hubMute.textContent = icon;
    miniMute.textContent = icon;
  }
  hubMute.onclick = () => { window.sfx.toggleMute(); syncMuteIcons(); };
  miniMute.onclick = () => { window.sfx.toggleMute(); syncMuteIcons(); };
  syncMuteIcons();

  window.ArcadeHub = { showHub };
  renderCategories();
  showHub();
})();
