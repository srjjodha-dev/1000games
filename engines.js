window.GAME_ENGINES = {
  snake(api, cfg) {
    const COLS = cfg.grid || 20, ROWS = cfg.grid ? cfg.grid + 2 : 22;
    const wrap = !!cfg.wrap;
    const accent = cfg.accent || '#00e5ff';
    const bodyCol = cfg.color || '#06d6a0';
    let snake, dir, nextDir, food, bonus, tickTimer, speed, score, alive;
    function spawnFood() {
      while (true) {
        const p = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
        if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
      }
    }
    return {
      type: 'canvas',
      init() {
        snake = [{ x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2) }, { x: Math.floor(COLS / 2) - 1, y: Math.floor(ROWS / 2) }];
        dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
        food = spawnFood(); bonus = null; tickTimer = 0;
        speed = cfg.speed || 0.11; score = 0; alive = true;
        api.setScore(0);
      },
      onKey(code) {
        if ((code === 'ArrowUp' || code === 'KeyW') && dir.y !== 1) nextDir = { x: 0, y: -1 };
        if ((code === 'ArrowDown' || code === 'KeyS') && dir.y !== -1) nextDir = { x: 0, y: 1 };
        if ((code === 'ArrowLeft' || code === 'KeyA') && dir.x !== 1) nextDir = { x: -1, y: 0 };
        if ((code === 'ArrowRight' || code === 'KeyD') && dir.x !== -1) nextDir = { x: 1, y: 0 };
      },
      update(dt) {
        if (!alive) return;
        tickTimer += dt;
        if (tickTimer < speed) return;
        tickTimer = 0; dir = nextDir;
        let nx = snake[0].x + dir.x, ny = snake[0].y + dir.y;
        if (wrap) { nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS; }
        const head = { x: nx, y: ny };
        if ((!wrap && (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS)) || snake.some((s) => s.x === nx && s.y === ny)) {
          alive = false; window.sfx.crash(); api.gameOver(score, Math.floor(score / 15)); return;
        }
        snake.unshift(head);
        if (nx === food.x && ny === food.y) {
          score += 20; api.setScore(score); window.sfx.coin(2); food = spawnFood();
          speed = Math.max(0.048, speed - 0.002);
          if (!bonus && Math.random() < 0.25) bonus = { ...spawnFood(), life: 6 };
        } else if (bonus && nx === bonus.x && ny === bonus.y) {
          score += 60; api.setScore(score); window.sfx.powerup(); bonus = null;
        } else snake.pop();
        if (bonus) { bonus.life -= speed; if (bonus.life <= 0) bonus = null; }
      },
      draw(c, W, H) {
        const cw = Math.floor(Math.min(W / COLS, (H - 80) / ROWS));
        const ox = Math.floor((W - cw * COLS) / 2), oy = Math.floor((H - cw * ROWS) / 2) + 24;
        c.fillStyle = '#0c1222'; c.fillRect(ox, oy, cw * COLS, cw * ROWS);
        c.strokeStyle = accent; c.lineWidth = 2; c.strokeRect(ox, oy, cw * COLS, cw * ROWS);
        c.fillStyle = '#ff2e63'; c.beginPath(); c.arc(ox + (food.x + 0.5) * cw, oy + (food.y + 0.5) * cw, cw * 0.36, 0, Math.PI * 2); c.fill();
        if (bonus) { c.fillStyle = '#ffd166'; c.beginPath(); c.arc(ox + (bonus.x + 0.5) * cw, oy + (bonus.y + 0.5) * cw, cw * 0.4, 0, Math.PI * 2); c.fill(); }
        snake.forEach((s, i) => { c.fillStyle = i === 0 ? accent : bodyCol; c.fillRect(ox + s.x * cw + 1, oy + s.y * cw + 1, cw - 2, cw - 2); });
      },
    };
  },

  bricks(api, cfg) {
    let px, pw = cfg.pw || 104, balls, bricks, score, lives, W = 500, H = 760;
    const spd = cfg.speed || 1;
    function makeBricks() {
      bricks = [];
      const cols = cfg.cols || 8, rows = cfg.rows || 5, bw = (W - 60) / cols;
      const colors = [cfg.color || '#ff2e63', '#ff9f1c', '#ffd166', '#06d6a0', cfg.accent || '#00e5ff'];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        bricks.push({ x: 30 + c * bw + 3, y: 95 + r * 26, w: bw - 6, h: 19, hp: r < 2 ? 2 : 1, color: colors[r % colors.length] });
      }
    }
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; px = W / 2; score = 0; lives = 3; balls = [{ x: W / 2, y: H - 110, vx: 210 * spd, vy: -320 * spd, r: 8 }]; makeBricks(); api.setScore(0); },
      onPointer(x) { px = Math.max(pw / 2 + 8, Math.min(W - pw / 2 - 8, x)); },
      update(dt, w, h) {
        W = w; H = h;
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i]; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < b.r + 8) { b.x = b.r + 8; b.vx = Math.abs(b.vx); }
          if (b.x > W - b.r - 8) { b.x = W - b.r - 8; b.vx = -Math.abs(b.vx); }
          if (b.y < b.r + 65) { b.y = b.r + 65; b.vy = Math.abs(b.vy); }
          if (b.vy > 0 && b.y + b.r >= H - 64 && b.y - b.r <= H - 48 && Math.abs(b.x - px) <= pw / 2 + b.r) {
            b.vx = ((b.x - px) / (pw / 2)) * 340 * spd; b.vy = -Math.min(580, Math.abs(b.vy) * 1.02); window.sfx.tone(520, 0.05, 'triangle', 0.1);
          }
          for (let j = bricks.length - 1; j >= 0; j--) {
            const br = bricks[j];
            if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
              b.vy = -b.vy; br.hp -= 1; score += 25; api.setScore(score); window.sfx.coin(1);
              if (br.hp <= 0) bricks.splice(j, 1); break;
            }
          }
          if (b.y > H + 20) balls.splice(i, 1);
        }
        if (bricks.length === 0) { score += 200; api.setScore(score); window.sfx.milestone(); makeBricks(); }
        if (balls.length === 0) {
          lives -= 1;
          if (lives <= 0) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 20)); }
          else balls.push({ x: px, y: H - 110, vx: 200 * spd, vy: -310 * spd, r: 8 });
        }
      },
      draw(c, w, h) {
        c.fillStyle = '#090d1a'; c.fillRect(0, 0, w, h);
        bricks.forEach((br) => { c.fillStyle = br.color; c.globalAlpha = br.hp > 1 ? 1 : 0.72; c.fillRect(br.x, br.y, br.w, br.h); });
        c.globalAlpha = 1; c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.roundRect(px - pw / 2, h - 64, pw, 14, 7); c.fill();
        balls.forEach((b) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#8b9bb4'; c.font = '700 12px sans-serif'; c.fillText(`LIVES: ${'♥'.repeat(lives)}`, 20, h - 20);
      },
    };
  },

  invaders(api, cfg) {
    let px, bullets, enemyBullets, enemies, dir, fireTimer, score, W = 500, H = 760;
    const spd = cfg.speed || 1;
    function spawnWave() {
      enemies = [];
      const rows = cfg.rows || 4, cols = cfg.cols || 7;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        enemies.push({ x: 60 + c * ((W - 120) / (cols - 1)), y: 95 + r * 38, color: r === 0 ? (cfg.color || '#ff2e63') : (cfg.accent || '#06d6a0') });
      }
      dir = 1;
    }
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; px = W / 2; bullets = []; enemyBullets = []; fireTimer = 0; score = 0; spawnWave(); api.setScore(0); },
      onPointer(x) { px = Math.max(24, Math.min(W - 24, x)); },
      update(dt, w, h) {
        W = w; H = h; fireTimer -= dt;
        if (fireTimer <= 0) { bullets.push({ x: px, y: H - 84 }); fireTimer = 0.22 / spd; }
        for (let i = bullets.length - 1; i >= 0; i--) { bullets[i].y -= 540 * dt; if (bullets[i].y < 50) bullets.splice(i, 1); }
        let hitEdge = false;
        enemies.forEach((e) => {
          e.x += dir * 65 * spd * dt;
          if (e.x < 28 || e.x > W - 28) hitEdge = true;
          if (Math.random() < 0.2 * spd * dt) enemyBullets.push({ x: e.x, y: e.y + 12 });
        });
        if (hitEdge) { dir = -dir; enemies.forEach((e) => (e.y += 18)); }
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i], idx = enemies.findIndex((e) => Math.abs(b.x - e.x) < 18 && Math.abs(b.y - e.y) < 16);
          if (idx !== -1) { enemies.splice(idx, 1); bullets.splice(i, 1); score += 30; api.setScore(score); window.sfx.coin(1); }
        }
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const eb = enemyBullets[i]; eb.y += 280 * spd * dt;
          if (Math.abs(eb.x - px) < 18 && Math.abs(eb.y - (H - 64)) < 16) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 20)); return; }
          if (eb.y > H) enemyBullets.splice(i, 1);
        }
        if (enemies.some((e) => e.y > H - 90)) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 20)); return; }
        if (enemies.length === 0) { score += 150; api.setScore(score); window.sfx.milestone(); spawnWave(); }
      },
      draw(c, w, h) {
        c.fillStyle = '#070a15'; c.fillRect(0, 0, w, h);
        c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.moveTo(px, h - 82); c.lineTo(px - 18, h - 54); c.lineTo(px + 18, h - 54); c.closePath(); c.fill();
        c.fillStyle = '#ffd166'; bullets.forEach((b) => c.fillRect(b.x - 2, b.y, 4, 12));
        c.fillStyle = '#ff2e63'; enemyBullets.forEach((b) => c.fillRect(b.x - 2, b.y, 4, 10));
        enemies.forEach((e) => { c.fillStyle = e.color; c.fillRect(e.x - 14, e.y - 10, 28, 20); });
      },
    };
  },

  flappy(api, cfg) {
    let py, vy, gates, timer, score, W = 500, H = 760;
    const spd = cfg.speed || 1, gap = cfg.gap || 155;
    function thrust() { vy = -340; window.sfx.jump(); }
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; py = H / 2; vy = 0; gates = []; timer = 0.6; score = 0; api.setScore(0); },
      onKey(code) { if (code === 'Space' || code === 'ArrowUp') thrust(); },
      onPointerDown() { thrust(); },
      update(dt, w, h) {
        W = w; H = h; vy += 960 * dt; py += vy * dt; timer -= dt;
        if (timer <= 0) { gates.push({ x: W + 40, gapY: 160 + Math.random() * (H - 320), gap, passed: false }); timer = 1.55 / spd; }
        for (let i = gates.length - 1; i >= 0; i--) {
          const g = gates[i]; g.x -= 220 * spd * dt;
          if (!g.passed && g.x < 120) { g.passed = true; score += 25; api.setScore(score); window.sfx.coin(2); }
          if (Math.abs(g.x - 120) < 28 && (py - 14 < g.gapY - g.gap / 2 || py + 14 > g.gapY + g.gap / 2)) {
            window.sfx.crash(); api.gameOver(score, Math.floor(score / 15)); return;
          }
          if (g.x < -50) gates.splice(i, 1);
        }
        if (py < 60 || py > H - 20) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 15)); }
      },
      draw(c, w, h) {
        c.fillStyle = '#090e1c'; c.fillRect(0, 0, w, h);
        gates.forEach((g) => {
          c.fillStyle = cfg.color || '#ff2e63';
          c.fillRect(g.x - 20, 60, 40, g.gapY - g.gap / 2 - 60);
          c.fillRect(g.x - 20, g.gapY + g.gap / 2, 40, h - (g.gapY + g.gap / 2));
        });
        c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.arc(120, py, 15, 0, Math.PI * 2); c.fill();
      },
    };
  },

  meteor(api, cfg) {
    let px, py, tx, ty, meteors, cores, timer, score, W = 500, H = 760;
    const spd = cfg.speed || 1;
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; px = tx = W / 2; py = ty = H * 0.72; meteors = []; cores = []; timer = 0.4; score = 0; api.setScore(0); },
      onPointer(x, y) { tx = Math.max(20, Math.min(W - 20, x)); ty = Math.max(70, Math.min(H - 20, y)); },
      update(dt, w, h) {
        W = w; H = h; px += (tx - px) * Math.min(1, 14 * dt); py += (ty - py) * Math.min(1, 14 * dt);
        score += dt * 15; api.setScore(Math.floor(score)); timer -= dt;
        if (timer <= 0) {
          meteors.push({ x: Math.random() * W, y: -30, vx: (Math.random() - 0.5) * 90, vy: (220 + Math.random() * 190) * spd, r: 14 + Math.random() * 18 });
          if (Math.random() < 0.35) cores.push({ x: 30 + Math.random() * (W - 60), y: -20, vy: 180 });
          timer = Math.max(0.16, (0.55 - score / 2500) / spd);
        }
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i]; m.x += m.vx * dt; m.y += m.vy * dt;
          if (Math.hypot(m.x - px, m.y - py) < m.r + 13) { window.sfx.crash(); api.gameOver(Math.floor(score), Math.floor(score / 25)); return; }
          if (m.y > H + 40) meteors.splice(i, 1);
        }
        for (let i = cores.length - 1; i >= 0; i--) {
          const cr = cores[i]; cr.y += cr.vy * dt;
          if (Math.hypot(cr.x - px, cr.y - py) < 26) { score += 50; window.sfx.coin(3); cores.splice(i, 1); }
          else if (cr.y > H + 30) cores.splice(i, 1);
        }
      },
      draw(c, w, h) {
        c.fillStyle = '#060913'; c.fillRect(0, 0, w, h);
        cores.forEach((cr) => { c.fillStyle = '#ffd166'; c.beginPath(); c.arc(cr.x, cr.y, 10, 0, Math.PI * 2); c.fill(); });
        meteors.forEach((m) => { c.fillStyle = cfg.color || '#64748b'; c.beginPath(); c.arc(m.x, m.y, m.r, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.arc(px, py, 14, 0, Math.PI * 2); c.fill();
      },
    };
  },

  jumper(api, cfg) {
    let px, py, tx, vy, plats, score, camY, W = 500, H = 760;
    const grav = cfg.gravity || 920;
    return {
      type: 'canvas',
      init(w, h) {
        W = w; H = h; px = tx = W / 2; py = H - 140; vy = -460; score = 0; camY = 0; plats = [];
        for (let i = 0; i < 12; i++) plats.push({ x: 40 + Math.random() * (W - 80), y: H - 80 - i * 68, w: 82, boost: i % 5 === 0 });
        api.setScore(0);
      },
      onPointer(x) { tx = Math.max(20, Math.min(W - 20, x)); },
      update(dt, w, h) {
        W = w; H = h; px += (tx - px) * Math.min(1, 12 * dt);
        vy += grav * dt; py += vy * dt;
        if (vy > 0) {
          for (const p of plats) {
            if (py >= p.y - 12 && py <= p.y + 10 && Math.abs(px - p.x) <= p.w / 2 + 10) {
              vy = p.boost ? -720 : -500;
              window.sfx.jump();
              break;
            }
          }
        }
        if (py < H * 0.42) {
          const diff = H * 0.42 - py; py = H * 0.42; camY += diff;
          score = Math.max(score, Math.floor(camY / 5)); api.setScore(score);
          plats.forEach((p) => { p.y += diff; });
          plats = plats.filter((p) => p.y < H + 30);
          while (plats.length < 12) {
            const top = Math.min(...plats.map((p) => p.y));
            plats.push({ x: 45 + Math.random() * (W - 90), y: top - (58 + Math.random() * 24), w: 78, boost: Math.random() < 0.16 });
          }
        }
        if (py > H + 30) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 15)); }
      },
      draw(c, w, h) {
        c.fillStyle = '#070c1a'; c.fillRect(0, 0, w, h);
        plats.forEach((p) => { c.fillStyle = p.boost ? '#ffd166' : (cfg.accent || '#06d6a0'); c.fillRect(p.x - p.w / 2, p.y, p.w, 10); });
        c.fillStyle = cfg.color || '#00e5ff'; c.beginPath(); c.arc(px, py - 10, 14, 0, Math.PI * 2); c.fill();
      },
    };
  },

  catcher(api, cfg) {
    let px, items, timer, score, lives, W = 500, H = 760;
    const spd = cfg.speed || 1;
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; px = W / 2; items = []; timer = 0.4; score = 0; lives = 3; api.setScore(0); },
      onPointer(x) { px = Math.max(45, Math.min(W - 45, x)); },
      update(dt, w, h) {
        W = w; H = h; timer -= dt;
        if (timer <= 0) {
          items.push({ x: 30 + Math.random() * (W - 60), y: -20, vy: (220 + Math.random() * 140) * spd, bomb: Math.random() < 0.24 });
          timer = Math.max(0.22, 0.65 / spd);
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i]; it.y += it.vy * dt;
          if (it.y >= H - 72 && it.y <= H - 45 && Math.abs(it.x - px) < 48) {
            if (it.bomb) { lives -= 1; window.sfx.shieldBreak(); if (lives <= 0) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 20)); return; } }
            else { score += 25; api.setScore(score); window.sfx.coin(2); }
            items.splice(i, 1);
          } else if (it.y > H + 20) items.splice(i, 1);
        }
      },
      draw(c, w, h) {
        c.fillStyle = '#080d1b'; c.fillRect(0, 0, w, h);
        items.forEach((it) => { c.fillStyle = it.bomb ? '#ff2e63' : '#ffd166'; c.beginPath(); c.arc(it.x, it.y, 12, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = cfg.accent || '#00e5ff'; c.fillRect(px - 44, h - 68, 88, 16);
        c.fillStyle = '#8b9bb4'; c.font = '700 12px sans-serif'; c.fillText(`LIVES: ${'♥'.repeat(lives)}`, 20, h - 20);
      },
    };
  },

  sniper(api, cfg) {
    let targets, timer, timeLeft, score, W = 500, H = 760;
    const spd = cfg.speed || 1;
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; targets = []; timer = 0.2; timeLeft = 30; score = 0; api.setScore(0); },
      onPointerDown(x, y) {
        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];
          if (Math.hypot(x - t.x, y - t.y) <= t.r + 6) {
            score += 30; api.setScore(score); window.sfx.coin(2); targets.splice(i, 1); return;
          }
        }
      },
      update(dt, w, h) {
        W = w; H = h; timeLeft -= dt; timer -= dt;
        if (timeLeft <= 0) { window.sfx.milestone(); api.gameOver(score, Math.floor(score / 20)); return; }
        if (timer <= 0) { targets.push({ x: 50 + Math.random() * (W - 100), y: 100 + Math.random() * (H - 180), r: 34, life: 1.6 / spd }); timer = 0.65 / spd; }
        for (let i = targets.length - 1; i >= 0; i--) {
          targets[i].life -= dt; targets[i].r = Math.max(8, targets[i].r - dt * 10 * spd);
          if (targets[i].life <= 0) targets.splice(i, 1);
        }
      },
      draw(c, w, h) {
        c.fillStyle = '#070b17'; c.fillRect(0, 0, w, h);
        targets.forEach((t) => {
          c.strokeStyle = cfg.color || '#ff2e63'; c.lineWidth = 4;
          c.beginPath(); c.arc(t.x, t.y, t.r, 0, Math.PI * 2); c.stroke();
          c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.arc(t.x, t.y, t.r * 0.4, 0, Math.PI * 2); c.fill();
        });
        c.fillStyle = '#fff'; c.font = '800 14px sans-serif'; c.fillText(`TIME: ${Math.ceil(timeLeft)}s`, 20, h - 22);
      },
    };
  },

  turret(api, cfg) {
    let angle = 0, bullets, enemies, timer, fireTimer, score, W = 500, H = 760;
    const spd = cfg.speed || 1;
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; bullets = []; enemies = []; timer = 0.5; fireTimer = 0; score = 0; api.setScore(0); },
      onPointer(x, y) { angle = Math.atan2(y - H / 2, x - W / 2); },
      update(dt, w, h) {
        W = w; H = h; fireTimer -= dt; timer -= dt;
        if (fireTimer <= 0) { bullets.push({ x: W / 2, y: H / 2, vx: Math.cos(angle) * 520, vy: Math.sin(angle) * 520 }); fireTimer = 0.18; }
        if (timer <= 0) {
          const a = Math.random() * Math.PI * 2, dist = Math.max(W, H) * 0.6;
          enemies.push({ x: W / 2 + Math.cos(a) * dist, y: H / 2 + Math.sin(a) * dist, r: 14 });
          timer = Math.max(0.28, 0.9 / spd);
        }
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) bullets.splice(i, 1);
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i], a = Math.atan2(H / 2 - e.y, W / 2 - e.x);
          e.x += Math.cos(a) * 115 * spd * dt; e.y += Math.sin(a) * 115 * spd * dt;
          if (Math.hypot(e.x - W / 2, e.y - H / 2) < 26) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 20)); return; }
          const hit = bullets.findIndex((b) => Math.hypot(b.x - e.x, b.y - e.y) < e.r + 6);
          if (hit !== -1) { bullets.splice(hit, 1); enemies.splice(i, 1); score += 25; api.setScore(score); window.sfx.coin(1); }
        }
      },
      draw(c, w, h) {
        c.fillStyle = '#070a14'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffd166'; bullets.forEach((b) => { c.beginPath(); c.arc(b.x, b.y, 4, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = cfg.color || '#ff2e63'; enemies.forEach((e) => { c.beginPath(); c.arc(e.x, e.y, e.r, 0, Math.PI * 2); c.fill(); });
        c.save(); c.translate(w / 2, h / 2); c.rotate(angle);
        c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fill();
        c.fillRect(0, -5, 28, 10); c.restore();
      },
    };
  },

  gravity(api, cfg) {
    let py, gravDir = 1, spikes, timer, score, W = 500, H = 760;
    const spd = cfg.speed || 1;
    function flip() { gravDir *= -1; window.sfx.jump(); }
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; py = H - 100; gravDir = 1; spikes = []; timer = 0.6; score = 0; api.setScore(0); },
      onKey(code) { if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') flip(); },
      onPointerDown() { flip(); },
      update(dt, w, h) {
        W = w; H = h;
        const targetY = gravDir > 0 ? H - 100 : 120;
        py += (targetY - py) * Math.min(1, 16 * dt);
        score += dt * 20; api.setScore(Math.floor(score));
        timer -= dt;
        if (timer <= 0) { spikes.push({ x: W + 30, top: Math.random() < 0.5 }); timer = 0.9 / spd; }
        for (let i = spikes.length - 1; i >= 0; i--) {
          const s = spikes[i]; s.x -= 280 * spd * dt;
          const sy = s.top ? 115 : H - 95;
          if (Math.abs(s.x - 110) < 22 && Math.abs(py - sy) < 26) { window.sfx.crash(); api.gameOver(Math.floor(score), Math.floor(score / 20)); return; }
          if (s.x < -30) spikes.splice(i, 1);
        }
      },
      draw(c, w, h) {
        c.fillStyle = '#080c19'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#1e293b'; c.fillRect(0, 70, w, 24); c.fillRect(0, h - 76, w, 24);
        spikes.forEach((s) => { c.fillStyle = cfg.color || '#ff2e63'; c.fillRect(s.x - 12, s.top ? 94 : h - 106, 24, 30); });
        c.fillStyle = cfg.accent || '#00e5ff'; c.fillRect(96, py - 14, 28, 28);
      },
    };
  },

  rhythm(api, cfg) {
    let tiles, timer, score, W = 500, H = 760;
    const spd = cfg.speed || 1;
    function hitLane(lane) {
      const idx = tiles.findIndex((t) => t.lane === lane && Math.abs(t.y - (H - 110)) < 75);
      if (idx !== -1) { tiles.splice(idx, 1); score += 30; api.setScore(score); window.sfx.coin(2); }
    }
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; tiles = []; timer = 0.3; score = 0; api.setScore(0); },
      onKey(code) {
        const map = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) hitLane(map[code]);
      },
      onPointerDown(x) { hitLane(Math.min(3, Math.max(0, Math.floor((x / W) * 4)))); },
      update(dt, w, h) {
        W = w; H = h; timer -= dt;
        if (timer <= 0) { tiles.push({ lane: Math.floor(Math.random() * 4), y: 60 }); timer = 0.55 / spd; }
        for (let i = tiles.length - 1; i >= 0; i--) {
          tiles[i].y += 300 * spd * dt;
          if (tiles[i].y > H + 20) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 20)); return; }
        }
      },
      draw(c, w, h) {
        c.fillStyle = '#070a15'; c.fillRect(0, 0, w, h);
        const lw = w / 4;
        c.strokeStyle = 'rgba(255,255,255,0.1)';
        for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * lw, 60); c.lineTo(i * lw, h); c.stroke(); }
        c.fillStyle = 'rgba(0,229,255,0.16)'; c.fillRect(0, h - 135, w, 50);
        tiles.forEach((t) => { c.fillStyle = cfg.accent || '#00e5ff'; c.fillRect(t.lane * lw + 8, t.y - 24, lw - 16, 48); });
      },
    };
  },

  wave(api, cfg) {
    let py, vy, walls, holding = false, timer, score, W = 500, H = 760;
    const spd = cfg.speed || 1;
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; py = H / 2; vy = 0; walls = []; timer = 0; score = 0; holding = false; api.setScore(0); },
      onKey(code) { if (code === 'Space') holding = true; },
      onKeyUp(code) { if (code === 'Space') holding = false; },
      onPointerDown() { holding = true; },
      onPointerUp() { holding = false; },
      update(dt, w, h) {
        W = w; H = h;
        vy = holding ? -260 * spd : 260 * spd;
        py += vy * dt; score += dt * 25; api.setScore(Math.floor(score));
        timer -= dt;
        if (timer <= 0) {
          const cy = 180 + Math.sin(score * 0.08) * 140 + (Math.random() - 0.5) * 60;
          walls.push({ x: W + 20, cy, gap: 170 }); timer = 0.14;
        }
        for (let i = walls.length - 1; i >= 0; i--) {
          const wl = walls[i]; wl.x -= 260 * spd * dt;
          if (Math.abs(wl.x - 120) < 16 && (py < wl.cy - wl.gap / 2 || py > wl.cy + wl.gap / 2)) {
            window.sfx.crash(); api.gameOver(Math.floor(score), Math.floor(score / 20)); return;
          }
          if (wl.x < -30) walls.splice(i, 1);
        }
        if (py < 65 || py > H - 20) { window.sfx.crash(); api.gameOver(Math.floor(score), Math.floor(score / 20)); }
      },
      draw(c, w, h) {
        c.fillStyle = '#070b17'; c.fillRect(0, 0, w, h);
        walls.forEach((wl) => {
          c.fillStyle = cfg.color || '#a855f7';
          c.fillRect(wl.x - 10, 60, 20, wl.cy - wl.gap / 2 - 60);
          c.fillRect(wl.x - 10, wl.cy + wl.gap / 2, 20, h - (wl.cy + wl.gap / 2));
        });
        c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.arc(120, py, 10, 0, Math.PI * 2); c.fill();
      },
    };
  },

  pong(api, cfg) {
    let px, aiX, bx, by, bvx, bvy, score, W = 500, H = 760;
    const pw = cfg.pw || 96, spd = cfg.speed || 1;
    return {
      type: 'canvas',
      init(w, h) { W = w; H = h; px = aiX = W / 2; bx = W / 2; by = H / 2; bvx = 210 * spd; bvy = 320 * spd; score = 0; api.setScore(0); },
      onPointer(x) { px = Math.max(pw / 2 + 8, Math.min(W - pw / 2 - 8, x)); },
      update(dt, w, h) {
        W = w; H = h; bx += bvx * dt; by += bvy * dt;
        if (bx < 12) { bx = 12; bvx = Math.abs(bvx); }
        if (bx > W - 12) { bx = W - 12; bvx = -Math.abs(bvx); }
        aiX += Math.sign(bx - aiX) * Math.min(Math.abs(bx - aiX), 290 * spd * dt);
        aiX = Math.max(pw / 2 + 8, Math.min(W - pw / 2 - 8, aiX));
        if (bvy < 0 && by <= 98 && by >= 82 && Math.abs(bx - aiX) <= pw / 2 + 8) { bvy = Math.abs(bvy) * 1.03; window.sfx.tone(380, 0.05, 'triangle', 0.1); }
        if (bvy > 0 && by >= H - 72 && by <= H - 56 && Math.abs(bx - px) <= pw / 2 + 8) {
          bvy = -Math.min(720, Math.abs(bvy) * 1.04); bvx = ((bx - px) / (pw / 2)) * 360 * spd;
          score += 20; api.setScore(score); window.sfx.coin(1);
        }
        if (by < 60) { score += 100; api.setScore(score); window.sfx.milestone(); bx = W / 2; by = H / 2; bvy = 330 * spd; }
        if (by > H + 10) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 20)); }
      },
      draw(c, w, h) {
        c.fillStyle = '#070b16'; c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(255,255,255,0.12)'; c.setLineDash([12, 12]); c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.setLineDash([]);
        c.fillStyle = cfg.color || '#ff2e63'; c.beginPath(); c.roundRect(aiX - pw / 2, 82, pw, 12, 6); c.fill();
        c.fillStyle = cfg.accent || '#00e5ff'; c.beginPath(); c.roundRect(px - pw / 2, h - 68, pw, 12, 6); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 9, 0, Math.PI * 2); c.fill();
      },
    };
  },

  g2048(api) {
    let grid, score, wrap;
    const colors = { 2: '#1e293b', 4: '#334155', 8: '#0ea5e9', 16: '#06b6d4', 32: '#10b981', 64: '#f59e0b', 128: '#f97316', 256: '#ec4899', 512: '#a855f7', 1024: '#eab308', 2048: '#ffd166' };
    function addTile() {
      const empty = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!grid[r][c]) empty.push([r, c]);
      if (!empty.length) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
    function render() {
      wrap.innerHTML = '';
      const g = document.createElement('div'); g.className = 'grid-2048';
      grid.flat().forEach((v) => {
        const d = document.createElement('div'); d.className = 'tile-2048'; d.textContent = v || '';
        if (v) { d.style.background = colors[v] || '#00e5ff'; d.style.color = v >= 64 ? '#08101e' : '#fff'; }
        g.appendChild(d);
      });
      wrap.appendChild(g);
      const hint = document.createElement('div'); hint.className = 'dom-hint'; hint.textContent = 'Use Arrow Keys or WASD to slide tiles'; wrap.appendChild(hint);
    }
    function slideRow(row) {
      const arr = row.filter(Boolean);
      for (let i = 0; i < arr.length - 1; i++) if (arr[i] === arr[i + 1]) { arr[i] *= 2; score += arr[i]; arr.splice(i + 1, 1); }
      while (arr.length < 4) arr.push(0);
      return arr;
    }
    function canMove() {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        if (!grid[r][c]) return true;
        if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
        if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      }
      return false;
    }
    function move(dir) {
      const prev = JSON.stringify(grid);
      if (dir === 'left') grid = grid.map(slideRow);
      if (dir === 'right') grid = grid.map((r) => slideRow([...r].reverse()).reverse());
      if (dir === 'up' || dir === 'down') {
        for (let c = 0; c < 4; c++) {
          let col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
          if (dir === 'down') col.reverse();
          col = slideRow(col);
          if (dir === 'down') col.reverse();
          for (let r = 0; r < 4; r++) grid[r][c] = col[r];
        }
      }
      if (JSON.stringify(grid) !== prev) {
        addTile(); api.setScore(score); window.sfx.tone(420, 0.05, 'triangle', 0.08); render();
        if (!canMove()) { window.sfx.crash(); api.gameOver(score, Math.floor(score / 30)); }
      }
    }
    return {
      type: 'dom',
      init(container) { wrap = container; score = 0; grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]); addTile(); addTile(); api.setScore(0); render(); },
      onKey(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') move('left');
        if (code === 'ArrowRight' || code === 'KeyD') move('right');
        if (code === 'ArrowUp' || code === 'KeyW') move('up');
        if (code === 'ArrowDown' || code === 'KeyS') move('down');
      },
    };
  },

  whack(api, cfg) {
    let holes = [], score = 0, timeLeft = 30, timerId = null, spawnId = null, activeIdx = -1, activeType = '';
    const rate = cfg.speed ? Math.floor(680 / cfg.speed) : 680;
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 30; activeIdx = -1; api.setScore(0); container.innerHTML = '';
        const status = document.createElement('div'); status.className = 'dom-hint'; status.style.marginBottom = '12px'; status.textContent = 'TIME: 30s';
        const grid = document.createElement('div'); grid.className = 'whack-grid'; holes = [];
        for (let i = 0; i < 9; i++) {
          const btn = document.createElement('button'); btn.className = 'whack-hole';
          btn.onclick = () => {
            if (i !== activeIdx) return;
            if (activeType === 'bot') { score += 25; window.sfx.coin(2); }
            else { score = Math.max(0, score - 30); window.sfx.shieldBreak(); }
            api.setScore(score); activeIdx = -1; holes.forEach((h) => { h.className = 'whack-hole'; h.textContent = ''; });
          };
          holes.push(btn); grid.appendChild(btn);
        }
        container.appendChild(status); container.appendChild(grid);
        spawnId = setInterval(() => {
          holes.forEach((h) => { h.className = 'whack-hole'; h.textContent = ''; });
          activeIdx = Math.floor(Math.random() * 9); activeType = Math.random() < 0.78 ? 'bot' : 'bomb';
          holes[activeIdx].className = `whack-hole ${activeType}`; holes[activeIdx].textContent = activeType === 'bot' ? '🤖' : '💣';
        }, rate);
        timerId = setInterval(() => {
          timeLeft -= 1; status.textContent = `TIME: ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); clearInterval(spawnId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); clearInterval(spawnId); },
    };
  },

  memory(api) {
    let seq = [], step = 0, locked = true, score = 0, pads = [], statusEl, alive = true;
    function playSeq() {
      locked = true; statusEl.textContent = `WATCH SEQUENCE (${seq.length})`;
      seq.forEach((idx, i) => {
        setTimeout(() => {
          if (!alive) return;
          pads[idx].classList.add('lit'); window.sfx.tone(360 + idx * 55, 0.16, 'sine', 0.12);
          setTimeout(() => pads[idx]?.classList.remove('lit'), 260);
          if (i === seq.length - 1) setTimeout(() => { if (alive) { locked = false; statusEl.textContent = 'YOUR TURN!'; } }, 320);
        }, (i + 1) * 480);
      });
    }
    function nextRound() { seq.push(Math.floor(Math.random() * 9)); step = 0; playSeq(); }
    return {
      type: 'dom',
      init(container) {
        seq = []; step = 0; score = 0; alive = true; api.setScore(0); container.innerHTML = '';
        statusEl = document.createElement('div'); statusEl.className = 'dom-hint'; statusEl.style.marginBottom = '12px';
        const grid = document.createElement('div'); grid.className = 'memory-grid'; pads = [];
        for (let i = 0; i < 9; i++) {
          const p = document.createElement('button'); p.className = 'mem-pad';
          p.onclick = () => {
            if (locked || !alive) return;
            p.classList.add('lit'); setTimeout(() => p.classList.remove('lit'), 180);
            if (i === seq[step]) {
              window.sfx.tone(360 + i * 55, 0.12, 'sine', 0.12); step += 1;
              if (step === seq.length) { score += seq.length * 25; api.setScore(score); locked = true; setTimeout(() => { if (alive) nextRound(); }, 500); }
            } else { alive = false; window.sfx.crash(); api.gameOver(score, Math.floor(score / 15)); }
          };
          pads.push(p); grid.appendChild(p);
        }
        container.appendChild(statusEl); container.appendChild(grid); nextRound();
      },
      cleanup() { alive = false; },
    };
  },

  mines(api, cfg) {
    const N = cfg.grid || 6, MINES = cfg.mines || 6;
    let board, opened, score, dead;
    return {
      type: 'dom',
      init(container) {
        score = 0; dead = false; api.setScore(0);
        board = Array.from({ length: N }, () => Array(N).fill(0));
        opened = Array.from({ length: N }, () => Array(N).fill(false));
        let placed = 0;
        while (placed < MINES) {
          const r = Math.floor(Math.random() * N), c = Math.floor(Math.random() * N);
          if (board[r][c] !== -1) { board[r][c] = -1; placed++; }
        }
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (board[r][c] !== -1) {
          let cnt = 0;
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            if (board[r + dr]?.[c + dc] === -1) cnt++;
          }
          board[r][c] = cnt;
        }
        function render() {
          container.innerHTML = '';
          const g = document.createElement('div'); g.className = 'mines-grid'; g.style.gridTemplateColumns = `repeat(${N}, 44px)`;
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
            const b = document.createElement('button'); b.className = `mine-cell ${opened[r][c] ? 'open' : ''}`;
            if (opened[r][c]) b.textContent = board[r][c] === -1 ? '💣' : (board[r][c] || '');
            b.onclick = () => {
              if (dead || opened[r][c]) return;
              opened[r][c] = true;
              if (board[r][c] === -1) { dead = true; render(); window.sfx.crash(); setTimeout(() => api.gameOver(score, Math.floor(score / 15)), 400); return; }
              score += 20; api.setScore(score); window.sfx.coin(1); render();
              const safeLeft = opened.flat().filter(Boolean).length;
              if (safeLeft === N * N - MINES) { score += 150; window.sfx.milestone(); api.gameOver(score, Math.floor(score / 10)); }
            };
            g.appendChild(b);
          }
          container.appendChild(g);
        }
        render();
      },
    };
  },

  math(api) {
    let score = 0, timeLeft = 30, timerId = null;
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 30; api.setScore(0);
        function nextQ() {
          const a = 2 + Math.floor(Math.random() * 18), b = 2 + Math.floor(Math.random() * 15);
          const ops = ['+', '-', '×'], op = ops[Math.floor(Math.random() * 3)];
          const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
          const opts = new Set([ans]);
          while (opts.size < 4) opts.add(ans + (Math.floor(Math.random() * 9) - 4));
          container.innerHTML = `<div class="quiz-card"><div class="dom-hint">TIME: ${timeLeft}s</div><div class="quiz-prompt">${a} ${op} ${b} = ?</div><div class="quiz-opts"></div></div>`;
          const box = container.querySelector('.quiz-opts');
          [...opts].sort(() => Math.random() - 0.5).forEach((v) => {
            const btn = document.createElement('button'); btn.className = 'quiz-btn'; btn.textContent = v;
            btn.onclick = () => {
              if (v === ans) { score += 30; window.sfx.coin(2); } else { score = Math.max(0, score - 15); window.sfx.shieldBreak(); }
              api.setScore(score); nextQ();
            };
            box.appendChild(btn);
          });
        }
        nextQ();
        timerId = setInterval(() => {
          timeLeft -= 1;
          const h = container.querySelector('.dom-hint'); if (h) h.textContent = `TIME: ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); },
    };
  },

  color(api) {
    let score = 0, timeLeft = 30, timerId = null;
    const list = [
      { name: 'CYAN', hex: '#00e5ff' },
      { name: 'PINK', hex: '#ff2e63' },
      { name: 'GOLD', hex: '#ffd166' },
      { name: 'GREEN', hex: '#06d6a0' },
    ];
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 30; api.setScore(0);
        function nextQ() {
          const word = list[Math.floor(Math.random() * list.length)];
          const ink = list[Math.floor(Math.random() * list.length)];
          container.innerHTML = `<div class="quiz-card"><div class="dom-hint">MATCH THE INK COLOR • ${timeLeft}s</div><div class="quiz-prompt" style="color:${ink.hex}">${word.name}</div><div class="quiz-opts"></div></div>`;
          const box = container.querySelector('.quiz-opts');
          list.forEach((c) => {
            const btn = document.createElement('button'); btn.className = 'quiz-btn'; btn.textContent = c.name;
            btn.onclick = () => {
              if (c.name === ink.name) { score += 25; window.sfx.coin(2); } else { score = Math.max(0, score - 15); window.sfx.shieldBreak(); }
              api.setScore(score); nextQ();
            };
            box.appendChild(btn);
          });
        }
        nextQ();
        timerId = setInterval(() => {
          timeLeft -= 1;
          const h = container.querySelector('.dom-hint'); if (h) h.textContent = `MATCH THE INK COLOR • ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); },
    };
  },

  spelling(api) {
    const WORDS = [
      { icon: '🍎', word: 'APPLE', idx: 2 },
      { icon: '🦁', word: 'LION', idx: 1 },
      { icon: '🚀', word: 'ROCKET', idx: 3 },
      { icon: '🌈', word: 'RAINBOW', idx: 4 },
      { icon: '🐢', word: 'TURTLE', idx: 2 },
      { icon: '🪐', word: 'PLANET', idx: 3 },
      { icon: '🦋', word: 'BUTTERFLY', idx: 3 },
      { icon: '🐬', word: 'DOLPHIN', idx: 3 },
      { icon: '🎸', word: 'GUITAR', idx: 2 },
      { icon: '🌋', word: 'VOLCANO', idx: 3 },
      { icon: '🐧', word: 'PENGUIN', idx: 2 },
      { icon: '🦖', word: 'DINO', idx: 1 },
    ];
    let score = 0, timeLeft = 35, timerId = null;
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 35; api.setScore(0);
        function nextQ() {
          const item = WORDS[Math.floor(Math.random() * WORDS.length)];
          const ans = item.word[item.idx];
          const masked = item.word.split('').map((ch, i) => (i === item.idx ? '_' : ch)).join(' ');
          const opts = new Set([ans]);
          const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
          while (opts.size < 4) opts.add(alpha[Math.floor(Math.random() * alpha.length)]);
          container.innerHTML = `<div class="quiz-card"><div class="dom-hint">FILL THE MISSING LETTER • ${timeLeft}s</div><div style="font-size:48px;margin-top:8px">${item.icon}</div><div class="quiz-prompt" style="font-size:26px;letter-spacing:3px">${masked}</div><div class="quiz-opts"></div></div>`;
          const box = container.querySelector('.quiz-opts');
          [...opts].sort(() => Math.random() - 0.5).forEach((ch) => {
            const btn = document.createElement('button'); btn.className = 'quiz-btn'; btn.textContent = ch;
            btn.onclick = () => {
              if (ch === ans) { score += 30; window.sfx.coin(2); } else { score = Math.max(0, score - 10); window.sfx.shieldBreak(); }
              api.setScore(score); nextQ();
            };
            box.appendChild(btn);
          });
        }
        nextQ();
        timerId = setInterval(() => {
          timeLeft -= 1;
          const h = container.querySelector('.dom-hint'); if (h) h.textContent = `FILL THE MISSING LETTER • ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); },
    };
  },

  counting(api, cfg) {
    const ICONS = ['🐼', '🦊', '🌟', '🍓', '🐸', '🐝', '🎈', '🐳'];
    const maxN = cfg.speed > 1.1 ? 14 : 9;
    let score = 0, timeLeft = 30, timerId = null;
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 30; api.setScore(0);
        function nextQ() {
          const icon = ICONS[Math.floor(Math.random() * ICONS.length)];
          const count = 2 + Math.floor(Math.random() * maxN);
          const opts = new Set([count]);
          while (opts.size < 4) opts.add(Math.max(1, count + (Math.floor(Math.random() * 5) - 2)));
          container.innerHTML = `<div class="quiz-card"><div class="dom-hint">COUNT THEM ALL! • ${timeLeft}s</div><div class="quiz-prompt" style="font-size:28px;line-height:1.4">${icon.repeat(count)}</div><div class="quiz-opts"></div></div>`;
          const box = container.querySelector('.quiz-opts');
          [...opts].sort((a, b) => a - b).forEach((n) => {
            const btn = document.createElement('button'); btn.className = 'quiz-btn'; btn.textContent = n;
            btn.onclick = () => {
              if (n === count) { score += 25; window.sfx.coin(2); } else { score = Math.max(0, score - 10); window.sfx.shieldBreak(); }
              api.setScore(score); nextQ();
            };
            box.appendChild(btn);
          });
        }
        nextQ();
        timerId = setInterval(() => {
          timeLeft -= 1;
          const h = container.querySelector('.dom-hint'); if (h) h.textContent = `COUNT THEM ALL! • ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); },
    };
  },

  science(api) {
    const QS = [
      { q: '🪐 Which planet is known as the Red Planet?', a: 'Mars', opts: ['Mars', 'Venus', 'Jupiter', 'Saturn'] },
      { q: '🌱 What gas do plants breathe in to make food?', a: 'Carbon Dioxide', opts: ['Carbon Dioxide', 'Helium', 'Neon', 'Nitrogen'] },
      { q: '💧 What is H2O commonly called?', a: 'Water', opts: ['Water', 'Salt', 'Sugar', 'Oxygen'] },
      { q: '🦴 How many legs does a spider have?', a: '8', opts: ['6', '8', '10', '4'] },
      { q: '☀️ What star is at the center of our solar system?', a: 'The Sun', opts: ['The Sun', 'Polaris', 'Sirius', 'The Moon'] },
      { q: '🦋 What does a caterpillar turn into?', a: 'Butterfly', opts: ['Butterfly', 'Beetle', 'Bee', 'Ladybug'] },
      { q: '🧲 Which metal is strongly attracted to a magnet?', a: 'Iron', opts: ['Iron', 'Wood', 'Plastic', 'Glass'] },
      { q: '🦖 What do herbivores eat?', a: 'Plants', opts: ['Plants', 'Meat', 'Rocks', 'Fish'] },
      { q: '⚡ What causes thunder during a storm?', a: 'Lightning', opts: ['Lightning', 'Rainbows', 'Snow', 'Wind'] },
      { q: '❤️ Which organ pumps blood through your body?', a: 'Heart', opts: ['Heart', 'Lungs', 'Stomach', 'Brain'] },
    ];
    let score = 0, timeLeft = 35, timerId = null;
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 35; api.setScore(0);
        function nextQ() {
          const item = QS[Math.floor(Math.random() * QS.length)];
          container.innerHTML = `<div class="quiz-card"><div class="dom-hint">SCIENCE EXPLORER • ${timeLeft}s</div><div class="quiz-prompt" style="font-size:20px;line-height:1.35">${item.q}</div><div class="quiz-opts"></div></div>`;
          const box = container.querySelector('.quiz-opts');
          [...item.opts].sort(() => Math.random() - 0.5).forEach((o) => {
            const btn = document.createElement('button'); btn.className = 'quiz-btn'; btn.style.fontSize = '14px'; btn.textContent = o;
            btn.onclick = () => {
              if (o === item.a) { score += 35; window.sfx.coin(2); } else { score = Math.max(0, score - 10); window.sfx.shieldBreak(); }
              api.setScore(score); nextQ();
            };
            box.appendChild(btn);
          });
        }
        nextQ();
        timerId = setInterval(() => {
          timeLeft -= 1;
          const h = container.querySelector('.dom-hint'); if (h) h.textContent = `SCIENCE EXPLORER • ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); },
    };
  },

  geography(api) {
    const FLAGS = [
      { flag: '🇯🇵', name: 'Japan' },
      { flag: '🇫🇷', name: 'France' },
      { flag: '🇧🇷', name: 'Brazil' },
      { flag: '🇮🇳', name: 'India' },
      { flag: '🇨🇦', name: 'Canada' },
      { flag: '🇪🇬', name: 'Egypt' },
      { flag: '🇬🇧', name: 'UK' },
      { flag: '🇦🇺', name: 'Australia' },
      { flag: '🇲🇽', name: 'Mexico' },
      { flag: '🇮🇹', name: 'Italy' },
      { flag: '🇰🇷', name: 'South Korea' },
      { flag: '🇩🇪', name: 'Germany' },
    ];
    let score = 0, timeLeft = 35, timerId = null;
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 35; api.setScore(0);
        function nextQ() {
          const item = FLAGS[Math.floor(Math.random() * FLAGS.length)];
          const opts = new Set([item.name]);
          while (opts.size < 4) opts.add(FLAGS[Math.floor(Math.random() * FLAGS.length)].name);
          container.innerHTML = `<div class="quiz-card"><div class="dom-hint">WHICH COUNTRY? • ${timeLeft}s</div><div class="quiz-prompt" style="font-size:64px">${item.flag}</div><div class="quiz-opts"></div></div>`;
          const box = container.querySelector('.quiz-opts');
          [...opts].sort(() => Math.random() - 0.5).forEach((name) => {
            const btn = document.createElement('button'); btn.className = 'quiz-btn'; btn.style.fontSize = '14px'; btn.textContent = name;
            btn.onclick = () => {
              if (name === item.name) { score += 30; window.sfx.coin(2); } else { score = Math.max(0, score - 10); window.sfx.shieldBreak(); }
              api.setScore(score); nextQ();
            };
            box.appendChild(btn);
          });
        }
        nextQ();
        timerId = setInterval(() => {
          timeLeft -= 1;
          const h = container.querySelector('.dom-hint'); if (h) h.textContent = `WHICH COUNTRY? • ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); },
    };
  },

  shapes(api) {
    const SETS = [
      { seq: ['🔴', '🔵', '🔴', '🔵'], ans: '🔴', opts: ['🔴', '🔵', '🟢', '🟡'] },
      { seq: ['⭐', '🌙', '⭐', '🌙'], ans: '⭐', opts: ['⭐', '🌙', '☀️', '☁️'] },
      { seq: ['🔺', '🟦', '🔺', '🟦'], ans: '🔺', opts: ['🔺', '🟦', '🟠', '💜'] },
      { seq: ['🍎', '🍌', '🍇', '🍎', '🍌'], ans: '🍇', opts: ['🍎', '🍌', '🍇', '🍓'] },
      { seq: ['🐶', '🐱', '🐶', '🐱'], ans: '🐶', opts: ['🐶', '🐱', '🐭', '🐰'] },
      { seq: ['1', '2', '4', '8'], ans: '16', opts: ['10', '12', '16', '20'] },
    ];
    let score = 0, timeLeft = 30, timerId = null;
    return {
      type: 'dom',
      init(container) {
        score = 0; timeLeft = 30; api.setScore(0);
        function nextQ() {
          const item = SETS[Math.floor(Math.random() * SETS.length)];
          container.innerHTML = `<div class="quiz-card"><div class="dom-hint">COMPLETE THE PATTERN • ${timeLeft}s</div><div class="quiz-prompt" style="font-size:28px">${item.seq.join(' ')} ❓</div><div class="quiz-opts"></div></div>`;
          const box = container.querySelector('.quiz-opts');
          [...item.opts].sort(() => Math.random() - 0.5).forEach((o) => {
            const btn = document.createElement('button'); btn.className = 'quiz-btn'; btn.style.fontSize = '22px'; btn.textContent = o;
            btn.onclick = () => {
              if (o === item.ans) { score += 30; window.sfx.coin(2); } else { score = Math.max(0, score - 10); window.sfx.shieldBreak(); }
              api.setScore(score); nextQ();
            };
            box.appendChild(btn);
          });
        }
        nextQ();
        timerId = setInterval(() => {
          timeLeft -= 1;
          const h = container.querySelector('.dom-hint'); if (h) h.textContent = `COMPLETE THE PATTERN • ${timeLeft}s`;
          if (timeLeft <= 0) { clearInterval(timerId); window.sfx.milestone(); api.gameOver(score, Math.floor(score / 15)); }
        }, 1000);
      },
      cleanup() { clearInterval(timerId); },
    };
  },
};
