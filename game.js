(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const hud = document.getElementById('hud');
  const hudScore = document.getElementById('hudScore');
  const hudDist = document.getElementById('hudDist');
  const hudCoins = document.getElementById('hudCoins');
  const hudSpeed = document.getElementById('hudSpeed');
  const comboBadge = document.getElementById('comboBadge');
  const comboText = document.getElementById('comboText');
  const powerupBar = document.getElementById('powerupBar');
  const nitroContainer = document.getElementById('nitroContainer');
  const nitroFill = document.getElementById('nitroFill');
  const toastEl = document.getElementById('toast');
  const touchControls = document.getElementById('touchControls');

  const startScreen = document.getElementById('startScreen');
  const garageScreen = document.getElementById('garageScreen');
  const pauseScreen = document.getElementById('pauseScreen');
  const gameOverScreen = document.getElementById('gameOverScreen');

  const menuBestScore = document.getElementById('menuBestScore');
  const menuCoins = document.getElementById('menuCoins');
  const garageCoins = document.getElementById('garageCoins');
  const carList = document.getElementById('carList');

  const goScore = document.getElementById('goScore');
  const goDist = document.getElementById('goDist');
  const goCoins = document.getElementById('goCoins');
  const goNearMiss = document.getElementById('goNearMiss');
  const newRecordBadge = document.getElementById('newRecordBadge');

  const btnMute = document.getElementById('btnMute');

  // Cars catalog
  const CARS = [
    {
      id: 'apex',
      name: 'Apex GT',
      color: '#ff2e63',
      accent: '#00e5ff',
      price: 0,
      perk: 'Balanced street racer',
      magnetBonus: 0,
      coinMult: 1,
      startShield: false,
    },
    {
      id: 'cyber',
      name: 'Cyber Interceptor',
      color: '#00e5ff',
      accent: '#a855f7',
      price: 150,
      perk: '+3s Magnet & +15% Nitro charge',
      magnetBonus: 3,
      coinMult: 1,
      startShield: false,
    },
    {
      id: 'solaris',
      name: 'Solaris V8',
      color: '#ffd166',
      accent: '#ff6b00',
      price: 350,
      perk: '+25% Coin value on every pickup',
      magnetBonus: 0,
      coinMult: 1.25,
      startShield: false,
    },
    {
      id: 'phantom',
      name: 'Phantom X',
      color: '#a855f7',
      accent: '#06d6a0',
      price: 600,
      perk: 'Starts every run with an Energy Shield',
      magnetBonus: 1.5,
      coinMult: 1.15,
      startShield: true,
    },
  ];

  // Persistent save
  let save = loadSave();
  function loadSave() {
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
  function persistSave() {
    localStorage.setItem('apex_runner_save', JSON.stringify(save));
  }

  function currentCar() {
    return CARS.find((c) => c.id === save.selectedCar) || CARS[0];
  }

  // Canvas sizing
  let W = 540;
  let H = 860;
  const LANES = 4;
  let roadLeft = 70;
  let roadWidth = 400;
  let laneWidth = 100;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(360, Math.floor(rect.width));
    H = Math.max(560, Math.floor(rect.height));
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const margin = Math.max(36, W * 0.11);
    roadLeft = margin;
    roadWidth = W - margin * 2;
    laneWidth = roadWidth / LANES;
  }
  window.addEventListener('resize', resize);
  resize();

  // Game state
  let active = false;
  let state = 'menu'; // menu | playing | paused | gameover
  let rafId = null;
  let raceCfg = {};
  let lastTime = 0;
  let shake = 0;
  let roadScroll = 0;
  let toastTimer = 0;

  const keys = { left: false, right: false, up: false, down: false, nitro: false };

  let run = {};
  function resetRun() {
    const car = currentCar();
    run = {
      score: 0,
      distance: 0,
      coins: 0,
      nearMisses: 0,
      speed: 360, // px/sec
      baseSpeed: 360,
      maxSpeed: 880,
      playerX: W / 2,
      playerY: H - 135,
      playerW: Math.min(44, laneWidth * 0.52),
      playerH: Math.min(82, laneWidth * 0.96),
      vx: 0,
      prevVx: 0,
      tilt: 0,
      steerAngle: 0,
      bodyRoll: 0,
      mouseActive: false,
      mouseTargetX: W / 2,
      skids: [],
      jumpTime: 0,
      slipTime: 0,
      invulnTime: 0,
      shield: car.startShield,
      magnetTime: 0,
      nitro: 40,
      nitroActive: false,
      nitroTime: 0,
      combo: 1,
      comboTimer: 0,
      nextMilestone: 500,
      spawnTimer: 0.4,
      rewardTimer: 0.6,
      hurdles: [],
      rewards: [],
      particles: [],
      popups: [],
      scenery: [],
    };
    for (let y = 0; y < H; y += 110) {
      run.scenery.push({ y, side: 0, type: Math.random() < 0.5 ? 'lamp' : 'tree' });
      run.scenery.push({ y: y + 55, side: 1, type: Math.random() < 0.5 ? 'lamp' : 'tree' });
    }
  }

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    toastTimer = 2.2;
  }

  function addPopup(x, y, text, color = '#fff') {
    run.popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function emitParticles(x, y, color, count = 12, speed = 180) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.7) * speed;
      run.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function laneCenter(laneIdx) {
    return roadLeft + laneWidth * (laneIdx + 0.5);
  }

  function spawnHurdleWave() {
    const difficulty = Math.min(1, run.distance / 2500);
    const maxBlocked = difficulty > 0.45 ? 3 : 2;
    const blockedCount = 1 + Math.floor(Math.random() * maxBlocked);
    const lanes = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    const chosen = lanes.slice(0, Math.min(blockedCount, LANES - 1));

    // Occasionally spawn a jump ramp in an open lane
    if (Math.random() < 0.22) {
      const openLane = lanes[LANES - 1];
      run.hurdles.push({
        type: 'ramp',
        lane: openLane,
        x: laneCenter(openLane),
        y: -70,
        w: laneWidth * 0.62,
        h: 58,
        speed: 0,
        passed: false,
      });
    }

    chosen.forEach((lane) => {
      const r = Math.random();
      let type = 'barrier';
      let w = laneWidth * 0.68;
      let h = 34;
      let speed = 0;

      if (r < 0.34) {
        type = 'traffic';
        w = Math.min(44, laneWidth * 0.52);
        h = Math.min(82, laneWidth * 0.96);
        speed = 110 + Math.random() * 90;
      } else if (r < 0.62) {
        type = 'barrier';
        w = laneWidth * 0.72;
        h = 30;
      } else if (r < 0.85) {
        type = 'cones';
        w = laneWidth * 0.58;
        h = 28;
      } else {
        type = 'oil';
        w = laneWidth * 0.62;
        h = 44;
      }

      run.hurdles.push({
        type,
        lane,
        x: laneCenter(lane),
        y: -90 - Math.random() * 35,
        w,
        h,
        speed,
        passed: false,
        nearMissed: false,
        color: ['#3b82f6', '#f97316', '#94a3b8', '#22c55e'][Math.floor(Math.random() * 4)],
      });
    });
  }

  function spawnRewardWave() {
    const lane = Math.floor(Math.random() * LANES);
    const x = laneCenter(lane);
    const r = Math.random();

    if (r < 0.68) {
      // Line of 3-5 coins
      const count = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        run.rewards.push({
          type: 'coin',
          x,
          y: -40 - i * 48,
          r: 13,
          spin: i * 0.5,
        });
      }
    } else if (r < 0.8) {
      run.rewards.push({ type: 'nitro', x, y: -40, r: 16, spin: 0 });
    } else if (r < 0.9) {
      run.rewards.push({ type: 'magnet', x, y: -40, r: 16, spin: 0 });
    } else if (r < 0.96) {
      run.rewards.push({ type: 'shield', x, y: -40, r: 16, spin: 0 });
    } else {
      run.rewards.push({ type: 'star', x, y: -40, r: 17, spin: 0 });
    }
  }

  function activateNitro() {
    if (run.nitroActive || run.nitro < 30) return;
    run.nitroActive = true;
    run.nitroTime = 2.6;
    window.sfx.nitro();
    shake = 6;
    addPopup(run.playerX, run.playerY - 40, 'HYPER NITRO!', '#00e5ff');
  }

  // Controls
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; run.mouseActive = false; }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; run.mouseActive = false; }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
    if (e.code === 'Space') {
      if (state === 'playing') {
        e.preventDefault();
        activateNitro();
      }
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  });

  // Touch buttons
  const bindTouch = (id, key) => {
    const el = document.getElementById(id);
    el.addEventListener('touchstart', (e) => { e.preventDefault(); keys[key] = true; });
    el.addEventListener('touchend', (e) => { e.preventDefault(); keys[key] = false; });
    el.addEventListener('mousedown', () => { keys[key] = true; });
    el.addEventListener('mouseup', () => { keys[key] = false; });
    el.addEventListener('mouseleave', () => { keys[key] = false; });
  };
  bindTouch('touchLeft', 'left');
  bindTouch('touchRight', 'right');
  document.getElementById('touchNitro').addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (state === 'playing') activateNitro();
  });

  // Hyper-realistic mouse hover steering + touch drag
  let pointerX = null;
  function updateMouseTarget(clientX) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const minX = roadLeft + run.playerW * 0.55;
    const maxX = roadLeft + roadWidth - run.playerW * 0.55;
    run.mouseTargetX = Math.max(minX, Math.min(maxX, x));
    run.mouseActive = true;
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointerX = e.clientX;
    if (state === 'playing') updateMouseTarget(e.clientX);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (state !== 'playing') return;
    if (e.pointerType === 'mouse') {
      updateMouseTarget(e.clientX);
    } else if (pointerX !== null) {
      const dx = e.clientX - pointerX;
      pointerX = e.clientX;
      const minX = roadLeft + run.playerW * 0.55;
      const maxX = roadLeft + roadWidth - run.playerW * 0.55;
      run.mouseTargetX = Math.max(minX, Math.min(maxX, (run.mouseTargetX ?? run.playerX) + dx * 1.15));
      run.mouseActive = true;
    }
  });
  canvas.addEventListener('pointerleave', () => {
    pointerX = null;
  });
  window.addEventListener('pointerup', () => { pointerX = null; });

  // Update loop
  function update(dt) {
    if (state !== 'playing') return;

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.add('hidden');
    }
    if (shake > 0) shake = Math.max(0, shake - dt * 28);

    // Speed progression
    const distBonus = Math.min(340, run.distance * 0.14);
    let targetSpeed = (run.baseSpeed + distBonus) * (raceCfg.speed || 1);
    if (keys.up) targetSpeed += 130;
    if (keys.down) targetSpeed -= 120;
    if (run.slipTime > 0) {
      run.slipTime -= dt;
      targetSpeed *= 0.68;
    }
    if (run.nitroActive) {
      run.nitroTime -= dt;
      run.nitro = Math.max(0, run.nitro - dt * 36);
      targetSpeed = run.maxSpeed + 160;
      if (run.nitroTime <= 0 || run.nitro <= 0) {
        run.nitroActive = false;
      }
    } else {
      run.nitro = Math.min(100, run.nitro + dt * 3.5);
    }

    run.speed += (targetSpeed - run.speed) * Math.min(1, dt * 5);
    const meters = (run.speed * dt) / 14;
    run.distance += meters;
    run.score += meters * 2.5 * run.combo;
    roadScroll = (roadScroll + run.speed * dt) % 80;

    // Milestones
    if (run.distance >= run.nextMilestone) {
      showToast(`MILESTONE: ${run.nextMilestone}m! +100 BONUS`);
      run.score += 100;
      run.nextMilestone += 500;
      window.sfx.milestone();
    }

    // Combo decay
    if (run.combo > 1) {
      run.comboTimer -= dt;
      if (run.comboTimer <= 0) run.combo = 1;
    }

    // Timers
    if (run.jumpTime > 0) run.jumpTime -= dt;
    if (run.invulnTime > 0) run.invulnTime -= dt;
    if (run.magnetTime > 0) run.magnetTime -= dt;

    // Hyper-realistic steering & tire grip physics
    const minX = roadLeft + run.playerW * 0.55;
    const maxX = roadLeft + roadWidth - run.playerW * 0.55;
    const maxVx = run.nitroActive ? 680 : 580;
    const tireGrip = run.slipTime > 0 ? 5.5 : 17.5;
    run.prevVx = run.vx;

    if (keys.left || keys.right) {
      const steerAccel = run.slipTime > 0 ? 1500 : 3200;
      if (keys.left) run.vx -= steerAccel * dt;
      else run.vx += steerAccel * dt;
      run.vx = Math.max(-maxVx, Math.min(maxVx, run.vx));
    } else if (run.mouseActive) {
      const dx = run.mouseTargetX - run.playerX;
      const desiredVx = Math.max(-maxVx, Math.min(maxVx, dx * 11.5));
      run.vx += (desiredVx - run.vx) * Math.min(1, tireGrip * dt);
    } else {
      run.vx *= Math.pow(0.001, dt);
    }

    run.playerX += run.vx * dt;
    if (run.playerX < minX) { run.playerX = minX; run.vx *= 0.2; }
    if (run.playerX > maxX) { run.playerX = maxX; run.vx *= 0.2; }

    // Realistic yaw, front wheel steer angle, and suspension body roll
    const latAccel = (run.vx - run.prevVx) / Math.max(0.001, dt);
    const targetSteer = Math.max(-0.48, Math.min(0.48, (run.vx / maxVx) * 0.45 + (latAccel / 4500) * 0.22));
    run.steerAngle += (targetSteer - run.steerAngle) * Math.min(1, 22 * dt);

    const targetTilt = (run.vx / maxVx) * 0.18;
    run.tilt += (targetTilt - run.tilt) * Math.min(1, 18 * dt);

    const targetRoll = Math.max(-1, Math.min(1, (run.vx / maxVx) * 0.8 + (latAccel / 3800) * 0.5));
    run.bodyRoll += (targetRoll - run.bodyRoll) * Math.min(1, 14 * dt);

    // Tire skid marks & drift smoke on hard swerves
    const hardCorner = Math.abs(run.vx) > 250 || Math.abs(latAccel) > 1800 || (run.slipTime > 0 && Math.abs(run.vx) > 60);
    if (hardCorner && run.jumpTime <= 0) {
      const rearY = run.playerY + run.playerH * 0.26;
      const halfTrack = run.playerW * 0.46;
      const intensity = Math.min(0.55, (Math.abs(run.vx) / maxVx) * 0.45 + (run.slipTime > 0 ? 0.2 : 0));
      run.skids.push({
        x1: run.playerX - halfTrack,
        x2: run.playerX + halfTrack,
        y: rearY,
        alpha: intensity,
      });
      if (Math.random() < 0.65) {
        const side = run.vx > 0 ? -1 : 1;
        run.particles.push({
          x: run.playerX + side * halfTrack,
          y: rearY + 6,
          vx: -run.vx * 0.15 + (Math.random() - 0.5) * 40,
          vy: 110 + Math.random() * 60,
          size: 3 + Math.random() * 3.5,
          color: 'rgba(226, 232, 240, 0.35)',
          life: 0.32,
          maxLife: 0.32,
        });
      }
    }

    for (let i = run.skids.length - 1; i >= 0; i--) {
      const sk = run.skids[i];
      sk.y += run.speed * dt;
      sk.alpha -= dt * 0.45;
      if (sk.y > H + 20 || sk.alpha <= 0) run.skids.splice(i, 1);
    }

    // Exhaust particles
    if (Math.random() < (run.nitroActive ? 0.95 : 0.4)) {
      run.particles.push({
        x: run.playerX + (Math.random() - 0.5) * 14,
        y: run.playerY + run.playerH * 0.48,
        vx: (Math.random() - 0.5) * 30,
        vy: 140 + Math.random() * 80,
        size: run.nitroActive ? 5 : 3,
        color: run.nitroActive ? '#00e5ff' : 'rgba(200,220,255,0.45)',
        life: 0.28,
        maxLife: 0.28,
      });
    }

    // Scenery
    run.scenery.forEach((s) => {
      s.y += run.speed * dt;
      if (s.y > H + 60) s.y = -60;
    });

    // Spawners
    run.spawnTimer -= dt;
    if (run.spawnTimer <= 0) {
      spawnHurdleWave();
      const rate = Math.max(0.55, 1.35 - run.distance / 3200);
      run.spawnTimer = rate * (0.85 + Math.random() * 0.35);
    }

    run.rewardTimer -= dt;
    if (run.rewardTimer <= 0) {
      spawnRewardWave();
      run.rewardTimer = 0.85 + Math.random() * 0.7;
    }

    const airborne = run.jumpTime > 0;
    const pw = run.playerW * 0.78;
    const ph = run.playerH * 0.82;

    // Update hurdles
    for (let i = run.hurdles.length - 1; i >= 0; i--) {
      const h = run.hurdles[i];
      h.y += (run.speed - h.speed) * dt;

      if (h.y > H + 120) {
        run.hurdles.splice(i, 1);
        continue;
      }

      const dx = Math.abs(run.playerX - h.x);
      const dy = Math.abs(run.playerY - h.y);
      const hitX = (pw + h.w) * 0.5;
      const hitY = (ph + h.h) * 0.5;

      // Near miss check
      if (!h.nearMissed && h.type !== 'ramp' && h.type !== 'oil' && !airborne) {
        if (dy < hitY + 14 && dx >= hitX && dx < hitX + 26) {
          h.nearMissed = true;
          run.nearMisses += 1;
          run.score += 50 * run.combo;
          run.nitro = Math.min(100, run.nitro + 6);
          addPopup(run.playerX, run.playerY - 46, `NEAR MISS +${50 * run.combo}`, '#00e5ff');
          window.sfx.nearMiss();
        }
      }

      // Collision
      if (dx < hitX && dy < hitY) {
        if (h.type === 'ramp') {
          if (!airborne) {
            run.jumpTime = 0.85;
            run.score += 100;
            addPopup(run.playerX, run.playerY - 50, 'AIR TIME +100!', '#ffd166');
            window.sfx.jump();
            emitParticles(run.playerX, run.playerY + 20, '#ffd166', 14, 140);
          }
          continue;
        }

        if (airborne) continue;

        if (h.type === 'oil') {
          if (run.slipTime <= 0 && !run.nitroActive) {
            run.slipTime = 1.0;
            shake = 5;
            addPopup(run.playerX, run.playerY - 40, 'OIL SLIP!', '#a855f7');
          }
          continue;
        }

        if (run.nitroActive) {
          // Smash through hurdles in Nitro!
          run.score += 75;
          shake = 7;
          emitParticles(h.x, h.y, '#00e5ff', 18, 260);
          addPopup(h.x, h.y, 'SMASH +75!', '#00e5ff');
          run.hurdles.splice(i, 1);
          window.sfx.shieldBreak();
          continue;
        }

        if (run.invulnTime > 0) continue;

        if (run.shield) {
          run.shield = false;
          run.invulnTime = 1.3;
          shake = 10;
          emitParticles(run.playerX, run.playerY, '#06d6a0', 22, 240);
          addPopup(run.playerX, run.playerY - 45, 'SHIELD SAVED!', '#06d6a0');
          run.hurdles.splice(i, 1);
          window.sfx.shieldBreak();
          continue;
        }

        // Game Over
        emitParticles(run.playerX, run.playerY, '#ff2e63', 32, 300);
        shake = 16;
        window.sfx.crash();
        endGame();
        return;
      }
    }

    // Update rewards
    const car = currentCar();
    for (let i = run.rewards.length - 1; i >= 0; i--) {
      const rw = run.rewards[i];
      rw.y += run.speed * dt;
      rw.spin += dt * 6;

      // Magnet pull
      if (rw.type === 'coin' && run.magnetTime > 0) {
        const dx = run.playerX - rw.x;
        const dy = run.playerY - rw.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 220 && dist > 1) {
          rw.x += (dx / dist) * 520 * dt;
          rw.y += (dy / dist) * 520 * dt;
        }
      }

      if (rw.y > H + 60) {
        run.rewards.splice(i, 1);
        continue;
      }

      const dx = Math.abs(run.playerX - rw.x);
      const dy = Math.abs(run.playerY - rw.y);
      if (dx < run.playerW * 0.55 + rw.r && dy < run.playerH * 0.5 + rw.r) {
        if (rw.type === 'coin') {
          const val = Math.round(1 * car.coinMult);
          run.coins += val;
          run.combo = Math.min(5, run.combo + (run.comboTimer > 0 ? 0.25 : 0));
          run.comboTimer = 2.6;
          const pts = Math.round(25 * run.combo);
          run.score += pts;
          emitParticles(rw.x, rw.y, '#ffd166', 8, 120);
          window.sfx.coin(Math.floor(run.combo));
        } else if (rw.type === 'nitro') {
          const charge = 35 + (car.id === 'cyber' ? 10 : 0);
          run.nitro = Math.min(100, run.nitro + charge);
          addPopup(rw.x, rw.y, `+${charge}% NITRO`, '#00e5ff');
          emitParticles(rw.x, rw.y, '#00e5ff', 14, 160);
          window.sfx.powerup();
        } else if (rw.type === 'shield') {
          run.shield = true;
          addPopup(rw.x, rw.y, 'SHIELD READY!', '#06d6a0');
          emitParticles(rw.x, rw.y, '#06d6a0', 14, 160);
          window.sfx.powerup();
        } else if (rw.type === 'magnet') {
          run.magnetTime = 7 + car.magnetBonus;
          addPopup(rw.x, rw.y, 'COIN MAGNET!', '#e879f9');
          emitParticles(rw.x, rw.y, '#e879f9', 14, 160);
          window.sfx.powerup();
        } else if (rw.type === 'star') {
          run.coins += 10;
          run.score += 250;
          addPopup(rw.x, rw.y, 'STAR +250 & +10🪙', '#ffd166');
          emitParticles(rw.x, rw.y, '#ffd166', 18, 200);
          window.sfx.milestone();
        }
        run.rewards.splice(i, 1);
      }
    }

    // Particles & popups
    for (let i = run.particles.length - 1; i >= 0; i--) {
      const p = run.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) run.particles.splice(i, 1);
    }
    for (let i = run.popups.length - 1; i >= 0; i--) {
      const pop = run.popups[i];
      pop.y -= 48 * dt;
      pop.life -= dt;
      if (pop.life <= 0) run.popups.splice(i, 1);
    }

    updateHUD();
  }

  function updateHUD() {
    hudScore.textContent = Math.floor(run.score).toLocaleString();
    hudDist.textContent = `${Math.floor(run.distance)}m`;
    hudCoins.textContent = run.coins;
    hudSpeed.textContent = Math.round(run.speed * 0.36);
    nitroFill.style.width = `${Math.round(run.nitro)}%`;

    const cInt = Math.floor(run.combo);
    if (cInt >= 2) {
      comboBadge.classList.remove('hidden');
      comboText.textContent = `x${cInt} COMBO`;
    } else {
      comboBadge.classList.add('hidden');
    }

    let chips = '';
    if (run.shield) chips += `<span class="pu-chip" style="color:#06d6a0">🛡 SHIELD</span>`;
    if (run.magnetTime > 0) chips += `<span class="pu-chip" style="color:#e879f9">🧲 ${Math.ceil(run.magnetTime)}s</span>`;
    if (run.nitroActive) chips += `<span class="pu-chip" style="color:#00e5ff">⚡ NITRO</span>`;
    powerupBar.innerHTML = chips;
  }

  // Rendering
  function draw() {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Grass / shoulder
    ctx.fillStyle = '#0a1122';
    ctx.fillRect(0, 0, W, H);

    // 3D Atmospheric Road Surface & Neon Curbs
    const horizonY = 115;
    const roadGrad = ctx.createLinearGradient(roadLeft, horizonY, roadLeft + roadWidth, horizonY);
    roadGrad.addColorStop(0, '#0f172a');
    roadGrad.addColorStop(0.5, '#1e293b');
    roadGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(roadLeft, horizonY, roadWidth, H - horizonY);

    // Road shoulders (glowing 3D neon curbs)
    ctx.save();
    ctx.shadowBlur = 16;
    ctx.shadowColor = raceCfg.accent || '#00e5ff';
    ctx.fillStyle = raceCfg.accent || '#00e5ff';
    ctx.fillRect(roadLeft - 5, horizonY, 5, H - horizonY);
    ctx.shadowColor = raceCfg.color || '#ff2e63';
    ctx.fillStyle = raceCfg.color || '#ff2e63';
    ctx.fillRect(roadLeft + roadWidth, horizonY, 5, H - horizonY);
    ctx.restore();

    // Lane dividers
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.setLineDash([36, 44]);
    ctx.lineDashOffset = -roadScroll;
    for (let i = 1; i < LANES; i++) {
      const lx = roadLeft + laneWidth * i;
      ctx.beginPath();
      ctx.moveTo(lx, horizonY);
      ctx.lineTo(lx, H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 3D Synthwave Horizon Sky, Sun & Skyline
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#0b0820');
    skyGrad.addColorStop(1, '#2a104a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY);

    ctx.save();
    ctx.shadowBlur = 28;
    ctx.shadowColor = '#ff2e63';
    const sunGrad = ctx.createLinearGradient(0, 18, 0, 96);
    sunGrad.addColorStop(0, '#ffd166');
    sunGrad.addColorStop(1, '#ff2e63');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(W / 2, 74, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant skyline silhouettes
    ctx.fillStyle = '#090d1c';
    const bWidths = [34, 24, 42, 28, 36, 48, 26, 38, 30, 44, 28, 36];
    let bx = 0;
    bWidths.forEach((bw, idx) => {
      const bh = 20 + ((idx * 17) % 34);
      ctx.fillRect(bx, horizonY - bh, bw - 2, bh);
      bx += bw;
    });
    ctx.fillStyle = raceCfg.accent || '#00e5ff';
    ctx.fillRect(0, horizonY - 2, W, 2);

    if (state === 'menu' && !run.scenery) {
      ctx.restore();
      return;
    }

    // Scenery
    (run.scenery || []).forEach((s) => {
      const sx = s.side === 0 ? roadLeft * 0.45 : roadLeft + roadWidth + (W - roadLeft - roadWidth) * 0.55;
      if (s.type === 'lamp') {
        ctx.fillStyle = '#334155';
        ctx.fillRect(sx - 2, s.y - 12, 4, 24);
        ctx.fillStyle = 'rgba(0, 229, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(sx, s.y - 14, 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#0f3d3e';
        ctx.beginPath();
        ctx.arc(sx, s.y, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Tire skid marks on asphalt
    (run.skids || []).forEach((sk) => {
      ctx.fillStyle = `rgba(6, 9, 18, ${sk.alpha})`;
      ctx.fillRect(sk.x1 - 2.5, sk.y, 5, 14);
      ctx.fillRect(sk.x2 - 2.5, sk.y, 5, 14);
    });

    // Subtle mouse steering target reticle
    if (state === 'playing' && run.mouseActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(run.mouseTargetX, run.playerY - run.playerH * 0.85, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Nitro speed lines
    if (run.nitroActive) {
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const lx = roadLeft + Math.random() * roadWidth;
        const ly = Math.random() * H;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 60);
        ctx.stroke();
      }
    }

    // Rewards
    (run.rewards || []).forEach((rw) => {
      ctx.save();
      ctx.translate(rw.x, rw.y);
      if (rw.type === 'coin') {
        const scaleX = 0.45 + 0.55 * Math.abs(Math.cos(rw.spin));
        ctx.scale(scaleX, 1);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(0, 0, rw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff3b0';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        const colors = { nitro: '#00e5ff', shield: '#06d6a0', magnet: '#e879f9', star: '#ffd166' };
        const icons = { nitro: '⚡', shield: '🛡', magnet: '🧲', star: '★' };
        ctx.fillStyle = colors[rw.type];
        ctx.beginPath();
        ctx.arc(0, 0, rw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#06101f';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icons[rw.type], 0, 1);
      }
      ctx.restore();
    });

    // Hurdles
    (run.hurdles || []).forEach((h) => {
      ctx.save();
      ctx.translate(h.x, h.y);
      if (h.type === 'barrier') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
        ctx.fillStyle = '#f8fafc';
        for (let sx = -h.w / 2 + 6; sx < h.w / 2 - 6; sx += 18) {
          ctx.fillRect(sx, -h.h / 2, 8, h.h);
        }
      } else if (h.type === 'cones') {
        [-16, 0, 16].forEach((ox) => {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(ox, -12);
          ctx.lineTo(ox - 9, 12);
          ctx.lineTo(ox + 9, 12);
          ctx.closePath();
          ctx.fill();
        });
      } else if (h.type === 'oil') {
        ctx.fillStyle = 'rgba(15, 10, 30, 0.9)';
        ctx.beginPath();
        ctx.ellipse(0, 0, h.w * 0.48, h.h * 0.45, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (h.type === 'ramp') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        for (let cy = -12; cy <= 12; cy += 14) {
          ctx.beginPath();
          ctx.moveTo(-14, cy + 8);
          ctx.lineTo(0, cy - 4);
          ctx.lineTo(14, cy + 8);
          ctx.stroke();
        }
      } else if (h.type === 'traffic') {
        drawCarShape(ctx, h.w, h.h, h.color, '#cbd5e1', false);
      }
      ctx.restore();
    });

    // Player Car
    if (run.playerX !== undefined) {
      const car = currentCar();
      const jumpScale = run.jumpTime > 0 ? 1 + Math.sin((run.jumpTime / 0.85) * Math.PI) * 0.35 : 1;

      if (run.jumpTime > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(run.playerX, run.playerY + 12, run.playerW * 0.5, run.playerH * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(run.playerX, run.playerY);
      ctx.rotate(run.tilt);
      ctx.scale(jumpScale, jumpScale);

      // Sweeping headlight cones
      if (run.jumpTime <= 0) {
        ctx.save();
        ctx.rotate(run.steerAngle * 0.35);
        const beamGrad = ctx.createLinearGradient(0, -run.playerH * 0.5, 0, -run.playerH * 2.7);
        beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
        beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-run.playerW * 0.38, -run.playerH * 0.5);
        ctx.lineTo(-run.playerW * 1.15, -run.playerH * 2.7);
        ctx.lineTo(run.playerW * 1.15, -run.playerH * 2.7);
        ctx.lineTo(run.playerW * 0.38, -run.playerH * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (run.invulnTime > 0 && Math.floor(run.invulnTime * 12) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      drawCarShape(ctx, run.playerW, run.playerH, car.color, car.accent, true, run.steerAngle, run.bodyRoll);

      if (run.shield) {
        ctx.strokeStyle = '#06d6a0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, run.playerW * 0.82, run.playerH * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Particles
    (run.particles || []).forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Popups
    (run.popups || []).forEach((pop) => {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.font = '800 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y);
    });
    ctx.globalAlpha = 1;

    // Cinematic Vignette
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,4,12,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
  }

  function drawCarShape(c, w, h, bodyColor, accentColor, isPlayer, steerAngle = 0, bodyRoll = 0) {
    // 3D Ground Contact Shadow
    c.fillStyle = 'rgba(0, 0, 0, 0.48)';
    c.beginPath();
    c.roundRect(-w / 2 + 4, -h / 2 + 7, w + 2, h + 2, 12);
    c.fill();

    // Front Tires (turn with steerAngle)
    c.fillStyle = '#0b0f19';
    [-w / 2 - 1, w / 2 + 1].forEach((wx) => {
      c.save();
      c.translate(wx, -h * 0.26);
      c.rotate(steerAngle);
      c.fillRect(-2.5, -8, 5, 16);
      c.restore();
    });

    // Rear Tires
    c.fillRect(-w / 2 - 3, h * 0.16, 5, 16);
    c.fillRect(w / 2 - 2, h * 0.16, 5, 16);

    // Body (with subtle lateral suspension roll)
    const rollShift = bodyRoll * 3.2;
    c.fillStyle = bodyColor;
    c.beginPath();
    c.roundRect(-w / 2 + rollShift * 0.4, -h / 2, w, h, 10);
    c.fill();

    // Racing stripe
    c.fillStyle = accentColor;
    c.fillRect(-3 + rollShift * 0.65, -h / 2 + 2, 6, h - 4);

    // Windshield / Cabin (shifts more with suspension roll + glossy reflection)
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.roundRect(-w * 0.34 + rollShift, -h * 0.22, w * 0.68, h * 0.34, 5);
    c.fill();
    c.fillStyle = 'rgba(255, 255, 255, 0.16)';
    c.beginPath();
    c.roundRect(-w * 0.28 + rollShift, -h * 0.2, w * 0.56, h * 0.11, 3);
    c.fill();

    // 3D Chassis Rim Highlight
    c.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.roundRect(-w / 2 + rollShift * 0.4, -h / 2, w, h, 10);
    c.stroke();

    // Lights with subtle glow
    c.save();
    if (isPlayer) {
      c.shadowBlur = 10;
      c.shadowColor = '#fef08a';
      c.fillStyle = '#fef08a';
      c.fillRect(-w * 0.36, -h / 2, 8, 4);
      c.fillRect(w * 0.36 - 8, -h / 2, 8, 4);
    } else {
      c.shadowBlur = 10;
      c.shadowColor = '#ff2e63';
      c.fillStyle = '#ff2e63';
      c.fillRect(-w * 0.36, h / 2 - 4, 8, 4);
      c.fillRect(w * 0.36 - 8, h / 2 - 4, 8, 4);
    }
    c.restore();
  }

  function loop(ts) {
    if (!active) return;
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    update(dt);
    draw();
    rafId = requestAnimationFrame(loop);
  }

  // State transitions
  function startGame() {
    resetRun();
    state = 'playing';
    startScreen.classList.add('hidden');
    garageScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    nitroContainer.classList.remove('hidden');
    touchControls.classList.remove('hidden');
    updateHUD();
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    pauseScreen.classList.remove('hidden');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    pauseScreen.classList.add('hidden');
  }

  function endGame() {
    state = 'gameover';
    hud.classList.add('hidden');
    nitroContainer.classList.add('hidden');
    touchControls.classList.add('hidden');

    const finalScore = Math.floor(run.score);
    const isRecord = finalScore > save.bestScore;
    if (isRecord) save.bestScore = finalScore;
    save.coins += run.coins;
    persistSave();

    goScore.textContent = finalScore.toLocaleString();
    goDist.textContent = `${Math.floor(run.distance)}m`;
    goCoins.textContent = `+${run.coins}`;
    goNearMiss.textContent = run.nearMisses;
    newRecordBadge.classList.toggle('hidden', !isRecord);
    gameOverScreen.classList.remove('hidden');
  }

  function openMenu() {
    state = 'menu';
    menuBestScore.textContent = save.bestScore.toLocaleString();
    menuCoins.textContent = `${save.coins.toLocaleString()} 🪙`;
    startScreen.classList.remove('hidden');
    garageScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    hud.classList.add('hidden');
    nitroContainer.classList.add('hidden');
    touchControls.classList.add('hidden');
  }

  function openGarage() {
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    garageScreen.classList.remove('hidden');
    renderGarage();
  }

  function renderGarage() {
    garageCoins.textContent = save.coins.toLocaleString();
    carList.innerHTML = '';
    CARS.forEach((car) => {
      const unlocked = save.unlocked.includes(car.id);
      const selected = save.selectedCar === car.id;
      const card = document.createElement('div');
      card.className = `car-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="car-swatch" style="background:linear-gradient(90deg, ${car.color}, ${car.accent})"></div>
        <div class="car-name">${car.name}</div>
        <div class="car-perk">${car.perk}</div>
      `;
      const btn = document.createElement('button');
      if (selected) {
        btn.className = 'car-action equipped';
        btn.textContent = 'EQUIPPED';
      } else if (unlocked) {
        btn.className = 'car-action equip';
        btn.textContent = 'EQUIP';
        btn.onclick = () => {
          save.selectedCar = car.id;
          persistSave();
          renderGarage();
        };
      } else {
        btn.className = 'car-action buy';
        btn.textContent = `UNLOCK ${car.price} 🪙`;
        btn.disabled = save.coins < car.price;
        btn.onclick = () => {
          if (save.coins >= car.price) {
            save.coins -= car.price;
            save.unlocked.push(car.id);
            save.selectedCar = car.id;
            persistSave();
            window.sfx.milestone();
            renderGarage();
          }
        };
      }
      card.appendChild(btn);
      carList.appendChild(card);
    });
  }

  // Button bindings
  document.getElementById('btnStart').onclick = startGame;
  document.getElementById('btnGarage').onclick = openGarage;
  document.getElementById('btnGarageBack').onclick = openMenu;
  document.getElementById('btnPause').onclick = pauseGame;
  document.getElementById('btnResume').onclick = resumeGame;
  document.getElementById('btnRestartPause').onclick = startGame;
  document.getElementById('btnQuitPause').onclick = openMenu;
  document.getElementById('btnRetry').onclick = startGame;
  document.getElementById('btnGoGarage').onclick = openGarage;
  document.getElementById('btnGoMenu').onclick = openMenu;

  document.getElementById('btnStartToHub').onclick = () => window.ArcadeHub.showHub();
  document.getElementById('btnCarHub').onclick = () => window.ArcadeHub.showHub();
  document.getElementById('btnPauseHub').onclick = () => window.ArcadeHub.showHub();

  btnMute.textContent = window.sfx.muted ? '🔇' : '🔊';
  btnMute.onclick = () => {
    const muted = window.sfx.toggleMute();
    btnMute.textContent = muted ? '🔇' : '🔊';
  };

  window.ApexRunner = {
    enter(cfg = {}) {
      raceCfg = cfg || {};
      save = loadSave();
      active = true;
      canvas.classList.remove('hidden');
      resize();
      openMenu();
      lastTime = performance.now();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    exit() {
      active = false;
      state = 'menu';
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      canvas.classList.add('hidden');
      startScreen.classList.add('hidden');
      garageScreen.classList.add('hidden');
      pauseScreen.classList.add('hidden');
      gameOverScreen.classList.add('hidden');
      hud.classList.add('hidden');
      nitroContainer.classList.add('hidden');
      touchControls.classList.add('hidden');
    },
  };
})();
