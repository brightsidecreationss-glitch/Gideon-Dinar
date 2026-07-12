(() => {
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const livesEl = document.getElementById('lives');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayMsg = document.getElementById('overlay-msg');
  const startBtn = document.getElementById('start-btn');
  const touchControls = document.getElementById('touch-controls');
  const muteBtn = document.getElementById('mute-btn');

  const W = canvas.width, H = canvas.height;

  const BEST_KEY = 'zackkong-best-score';
  const MUTE_KEY = 'zackkong-muted';

  // ---------- layout: floors from bottom (0) to top (4, Zack's platform) ----------
  const FLOORS = [
    { y: 430, ladderX: 80 },
    { y: 340, ladderX: 330 },
    { y: 250, ladderX: 80 },
    { y: 160, ladderX: 330 },
    { y: 78, ladderX: null },
  ];
  const PLAT_X1 = 14, PLAT_X2 = W - 14;
  const LADDER_W = 26;
  const HAZARD_ICONS = ['\u{1F959}', '☕', '📜', '⏰', '🥙', '📱'];

  const PLAYER_W = 22, PLAYER_H = 30;
  const HOP_HEIGHT = 34, HOP_DURATION = 420;
  const CLIMB_SPEED = 130; // px/s
  const WALK_SPEED = 130; // px/s

  let player, hazards, particles, shake;
  let score, best, lives, lap, running, paused, muted;
  let invuln = 0;
  let lastTime = 0, rafId = null, active = false;
  let spawnTimer = 0, spawnInterval = 1500, hazardSpeed = 90;
  let keys = {};
  let toast = null; // {text, t}

  // ---------- persistence ----------
  function loadBest() { return Number(localStorage.getItem(BEST_KEY) || 0); }
  function saveBest(v) { localStorage.setItem(BEST_KEY, String(v)); }
  function loadMuted() { return localStorage.getItem(MUTE_KEY) === '1'; }
  function saveMuted(v) { localStorage.setItem(MUTE_KEY, v ? '1' : '0'); }

  // ---------- audio ----------
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    return audioCtx;
  }
  function beep({ freq = 440, duration = 0.08, type = 'sine', gain = 0.08, glideTo = null }) {
    if (muted) return;
    try {
      const ac = getAudioCtx();
      if (ac.state === 'suspended') ac.resume();
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (glideTo) osc.frequency.linearRampToValueAtTime(glideTo, ac.currentTime + duration);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
      osc.connect(g).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + duration);
    } catch (e) { /* audio unsupported/blocked */ }
  }
  function playHop() { beep({ freq: 380, duration: 0.08, type: 'square', gain: 0.06, glideTo: 520 }); }
  function playHit() { beep({ freq: 260, duration: 0.25, type: 'sawtooth', gain: 0.08, glideTo: 80 }); }
  function playClimb() { beep({ freq: 300, duration: 0.03, type: 'sine', gain: 0.02 }); }
  function playWin() { beep({ freq: 520, duration: 0.5, type: 'triangle', gain: 0.08, glideTo: 1040 }); }
  function playOver() { beep({ freq: 220, duration: 0.4, type: 'sawtooth', gain: 0.08, glideTo: 50 }); }

  // ---------- helpers ----------
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function playerBox(p) {
    return { x: p.x - PLAYER_W / 2, y: p.y - PLAYER_H, w: PLAYER_W, h: PLAYER_H };
  }

  function spawnParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
      const speedP = 40 + Math.random() * 70;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speedP,
        vy: Math.sin(angle) * speedP,
        life: 0.55, maxLife: 0.55, color,
      });
    }
  }

  function showToast(text) {
    toast = { text, t: 1.8 };
  }

  // ---------- state ----------
  function resetPlayer() {
    player = {
      floorIdx: 0,
      x: 60,
      y: FLOORS[0].y,
      mode: 'walk', // walk | climb | jump
      climbFrom: 0, climbTo: 0, climbProgress: 0,
      jumpT: 0,
      facing: 1,
    };
  }

  function resetGame() {
    resetPlayer();
    hazards = [];
    particles = [];
    shake = 0;
    score = 0;
    lives = 3;
    lap = 1;
    spawnTimer = 0;
    spawnInterval = 1500;
    hazardSpeed = 90;
    invuln = 0;
    toast = null;
    scoreEl.textContent = '0';
    updateLives();
  }

  function updateLives() {
    livesEl.textContent = '❤️'.repeat(Math.max(0, lives));
  }

  // ---------- hazards ----------
  function spawnHazard() {
    const topFloor = FLOORS.length - 1;
    hazards.push({
      floorIdx: topFloor,
      x: FLOORS[topFloor].ladderX ? FLOORS[topFloor].ladderX : W / 2,
      dir: Math.random() < 0.5 ? -1 : 1,
      speed: hazardSpeed * (0.85 + Math.random() * 0.3),
      icon: HAZARD_ICONS[Math.floor(Math.random() * HAZARD_ICONS.length)],
      r: 15,
    });
  }

  function updateHazards(dt) {
    for (let i = hazards.length - 1; i >= 0; i--) {
      const hz = hazards[i];
      hz.x += hz.dir * hz.speed * dt;

      const floor = FLOORS[hz.floorIdx];
      const ladderX = floor.ladderX;

      // chance to drop down through the ladder gap to the floor below
      if (hz.floorIdx > 0 && ladderX !== null && Math.abs(hz.x - ladderX) < 10 && !hz.justDropped) {
        if (Math.random() < 0.5) {
          hz.floorIdx -= 1;
          hz.dir = Math.random() < 0.5 ? -1 : 1;
          hz.justDropped = true;
          spawnParticles(hz.x, FLOORS[hz.floorIdx + 1].y, 'rgba(251,191,36,ALPHA)');
        }
      }
      if (Math.abs(hz.x - (ladderX ?? -999)) > 20) hz.justDropped = false;

      if (hz.x < PLAT_X1 - hz.r || hz.x > PLAT_X2 + hz.r) {
        hazards.splice(i, 1);
        if (running) {
          score += 5;
          scoreEl.textContent = String(score);
        }
        continue;
      }

      // collision with player
      if (invuln <= 0 && running && hz.floorIdx === player.floorIdx && player.mode !== 'climb') {
        const hb = { x: hz.x - hz.r, y: floor.y - hz.r * 2, w: hz.r * 2, h: hz.r * 2 };
        const pb = playerBox(player);
        if (rectsOverlap(pb, hb)) {
          hitPlayer();
        }
      }
    }
  }

  function hitPlayer() {
    lives -= 1;
    updateLives();
    invuln = 1.4;
    shake = 8;
    playHit();
    spawnParticles(player.x, player.y - PLAYER_H / 2, 'rgba(248,113,113,ALPHA)');
    if (lives <= 0) {
      gameOver();
    } else {
      resetPlayer();
    }
  }

  function reachTop() {
    lap += 1;
    score += 150;
    scoreEl.textContent = String(score);
    spawnInterval = Math.max(650, spawnInterval - 120);
    hazardSpeed = Math.min(220, hazardSpeed + 14);
    showToast(lap === 2 ? 'You made it! Zack pours you a coffee ☕' : `Round ${lap}! Zack's still got more in his bag`);
    playWin();
    resetPlayer();
  }

  // ---------- draw ----------
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFloors() {
    FLOORS.forEach((f, i) => {
      ctx.fillStyle = i === FLOORS.length - 1 ? '#3d3320' : '#2a3142';
      roundRect(PLAT_X1, f.y, PLAT_X2 - PLAT_X1, 10, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      roundRect(PLAT_X1, f.y, PLAT_X2 - PLAT_X1, 10, 4);
      ctx.stroke();

      if (f.ladderX !== null) {
        const nextY = FLOORS[i + 1] ? FLOORS[i + 1].y : f.y;
        drawLadder(f.ladderX, nextY + 10, f.y);
      }
    });
  }

  function drawLadder(cx, yTop, yBottom) {
    ctx.strokeStyle = '#c9a24b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - LADDER_W / 2, yTop);
    ctx.lineTo(cx - LADDER_W / 2, yBottom);
    ctx.moveTo(cx + LADDER_W / 2, yTop);
    ctx.lineTo(cx + LADDER_W / 2, yBottom);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let y = yTop + 8; y < yBottom; y += 14) {
      ctx.beginPath();
      ctx.moveTo(cx - LADDER_W / 2, y);
      ctx.lineTo(cx + LADDER_W / 2, y);
      ctx.stroke();
    }
  }

  function drawZack() {
    const topY = FLOORS[FLOORS.length - 1].y;
    const cx = W / 2, cy = topY - 34;
    ctx.save();
    ctx.translate(cx, cy);
    const bob = Math.sin(performance.now() / 300) * 2;
    ctx.translate(0, bob);

    // backpack overflowing
    ctx.fillStyle = '#5b6b3f';
    roundRect(-30, -6, 16, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#caa25a';
    ctx.beginPath();
    ctx.arc(-22, -10, 7, 0, Math.PI * 2);
    ctx.fill();

    // body - olive shirt
    ctx.fillStyle = '#6b7a4a';
    roundRect(-16, -6, 32, 26, 8);
    ctx.fill();

    // dog tag
    ctx.strokeStyle = '#cfd6e0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-3, 8);
    ctx.stroke();
    ctx.fillStyle = '#cfd6e0';
    roundRect(-6, 6, 8, 6, 1);
    ctx.fill();

    // head
    ctx.fillStyle = '#e0a877';
    ctx.beginPath();
    ctx.arc(0, -18, 13, 0, Math.PI * 2);
    ctx.fill();

    // hair
    ctx.fillStyle = '#2b2016';
    ctx.beginPath();
    ctx.arc(0, -27, 12, Math.PI, 0);
    ctx.fill();

    // beard
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.moveTo(-9, -16);
    ctx.quadraticCurveTo(0, -2, 9, -16);
    ctx.quadraticCurveTo(0, -10, -9, -16);
    ctx.fill();

    // sunglasses
    ctx.fillStyle = '#111318';
    roundRect(-10, -21, 8, 5, 2);
    ctx.fill();
    roundRect(2, -21, 8, 5, 2);
    ctx.fill();
    ctx.fillRect(-2, -19, 4, 1.5);

    // arm + thermos
    ctx.fillStyle = '#e0a877';
    ctx.beginPath();
    ctx.arc(17, 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9ca3af';
    roundRect(20, -2, 7, 14, 2);
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = '#f5d67a';
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Zack', cx, cy - 42);
  }

  function drawPlayer() {
    const p = player;
    let drawY = p.y;
    if (p.mode === 'jump') {
      const t = p.jumpT / HOP_DURATION;
      drawY = p.y - Math.sin(Math.min(1, t) * Math.PI) * HOP_HEIGHT;
    }
    ctx.save();
    if (invuln > 0 && Math.floor(invuln * 10) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }
    ctx.translate(p.x, drawY);

    // legs
    ctx.fillStyle = '#334155';
    roundRect(-9, -14, 7, 14, 2);
    ctx.fill();
    roundRect(2, -14, 7, 14, 2);
    ctx.fill();

    // body
    ctx.fillStyle = '#3b82f6';
    roundRect(-10, -28, 20, 18, 6);
    ctx.fill();

    // head
    ctx.fillStyle = '#f0c199';
    ctx.beginPath();
    ctx.arc(0, -33, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2b2016';
    ctx.beginPath();
    ctx.arc(0, -38, 8, Math.PI, 0);
    ctx.fill();

    ctx.restore();
  }

  function drawHazards() {
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    hazards.forEach(hz => {
      const floor = FLOORS[hz.floorIdx];
      ctx.save();
      ctx.translate(hz.x, floor.y - hz.r);
      ctx.rotate((performance.now() / 150 + hz.x) % (Math.PI * 2));
      ctx.font = '22px sans-serif';
      ctx.fillText(hz.icon, 0, 0);
      ctx.restore();
    });
    ctx.textBaseline = 'alphabetic';
  }

  function drawParticles() {
    particles.forEach(p => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color.replace('ALPHA', alpha.toFixed(3));
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5 * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function draw() {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    ctx.fillStyle = '#171c27';
    ctx.fillRect(-4, -4, W + 8, H + 8);

    drawFloors();
    drawZack();
    drawHazards();
    drawPlayer();
    drawParticles();

    if (toast) {
      ctx.fillStyle = 'rgba(10,13,20,0.7)';
      roundRect(W / 2 - 130, 14, 260, 32, 10);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '600 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(toast.text, W / 2, 35);
    }

    ctx.restore();

    if (paused) {
      ctx.fillStyle = 'rgba(10,13,20,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e6e9f0';
      ctx.font = '700 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', W / 2, H / 2);
    }
  }

  // ---------- update ----------
  function nearLadder(floorIdx, x, targetLadderX) {
    return targetLadderX !== null && Math.abs(x - targetLadderX) < LADDER_W;
  }

  function update(dt) {
    if (invuln > 0) invuln = Math.max(0, invuln - dt);
    if (toast) {
      toast.t -= dt;
      if (toast.t <= 0) toast = null;
    }

    const p = player;

    if (p.mode === 'walk') {
      let move = 0;
      if (keys.left) move -= 1;
      if (keys.right) move += 1;
      if (move !== 0) {
        p.facing = move;
        p.x += move * WALK_SPEED * dt;
        p.x = Math.max(PLAT_X1 + PLAYER_W / 2, Math.min(PLAT_X2 - PLAYER_W / 2, p.x));
      }

      const floor = FLOORS[p.floorIdx];
      if (keys.up && p.floorIdx < FLOORS.length - 1 && nearLadder(p.floorIdx, p.x, floor.ladderX)) {
        p.mode = 'climb';
        p.climbFrom = p.floorIdx;
        p.climbTo = p.floorIdx + 1;
        playClimb();
      } else if (keys.down && p.floorIdx > 0 && nearLadder(p.floorIdx, p.x, FLOORS[p.floorIdx - 1].ladderX)) {
        p.mode = 'climb';
        p.climbFrom = p.floorIdx;
        p.climbTo = p.floorIdx - 1;
        playClimb();
      } else if (keys.jump) {
        p.mode = 'jump';
        p.jumpT = 0;
        playHop();
      }
    } else if (p.mode === 'climb') {
      const fromY = FLOORS[p.climbFrom].y;
      const toY = FLOORS[p.climbTo].y;
      const dir = toY < fromY ? -1 : 1;
      p.y += dir * CLIMB_SPEED * dt;
      if ((dir < 0 && p.y <= toY) || (dir > 0 && p.y >= toY)) {
        p.y = toY;
        p.floorIdx = p.climbTo;
        p.mode = 'walk';
        if (p.floorIdx === FLOORS.length - 1) {
          reachTop();
        }
      }
    } else if (p.mode === 'jump') {
      let move = 0;
      if (keys.left) move -= 1;
      if (keys.right) move += 1;
      if (move !== 0) {
        p.x += move * WALK_SPEED * 0.7 * dt;
        p.x = Math.max(PLAT_X1 + PLAYER_W / 2, Math.min(PLAT_X2 - PLAYER_W / 2, p.x));
      }
      p.jumpT += dt * 1000;
      if (p.jumpT >= HOP_DURATION) {
        p.mode = 'walk';
      }
    }

    updateHazards(dt);

    spawnTimer += dt * 1000;
    if (spawnTimer >= spawnInterval) {
      spawnTimer = 0;
      spawnHazard();
    }

    particles.forEach(pt => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    });
    particles = particles.filter(pt => pt.life > 0);
    if (shake > 0) shake = Math.max(0, shake - dt * 40);
  }

  function loop(time) {
    if (!active) return;
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
    lastTime = time;

    if (!paused && running) {
      update(dt);
    }
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function gameOver() {
    running = false;
    playOver();
    if (score > best) {
      best = score;
      saveBest(best);
      bestEl.textContent = String(best);
    }
    overlayTitle.textContent = 'Game Over';
    overlayMsg.innerHTML = `You made it to round <strong>${lap}</strong>.<br>Score: <strong>${score}</strong> · Best: <strong>${best}</strong>`;
    startBtn.textContent = 'Play Again';
    setTimeout(() => {
      overlay.classList.remove('hidden');
      active = false;
    }, 500);
  }

  function startGame() {
    resetGame();
    running = true;
    paused = false;
    active = true;
    overlay.classList.add('hidden');
    lastTime = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
  }

  function toggleMute() {
    muted = !muted;
    saveMuted(muted);
    muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  // ---------- input ----------
  document.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowUp': case 'w': case 'W': keys.up = true; break;
      case 'ArrowDown': case 's': case 'S': keys.down = true; break;
      case 'ArrowLeft': case 'a': case 'A': keys.left = true; break;
      case 'ArrowRight': case 'd': case 'D': keys.right = true; break;
      case ' ': e.preventDefault(); keys.jump = true; break;
      case 'p': case 'P': togglePause(); break;
      default: return;
    }
  });
  document.addEventListener('keyup', (e) => {
    switch (e.key) {
      case 'ArrowUp': case 'w': case 'W': keys.up = false; break;
      case 'ArrowDown': case 's': case 'S': keys.down = false; break;
      case 'ArrowLeft': case 'a': case 'A': keys.left = false; break;
      case 'ArrowRight': case 'd': case 'D': keys.right = false; break;
      case ' ': keys.jump = false; break;
      default: return;
    }
  });

  function bindTouch(dir, downVal) {
    const btn = touchControls.querySelector(`[data-dir="${dir}"]`);
    if (!btn) return;
    const key = dir === 'jump' ? 'jump' : dir;
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[key] = downVal; }, { passive: false });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[key] = false; }, { passive: false });
    btn.addEventListener('mousedown', () => { keys[key] = downVal; });
    btn.addEventListener('mouseup', () => { keys[key] = false; });
    btn.addEventListener('mouseleave', () => { keys[key] = false; });
  }
  ['up', 'down', 'left', 'right', 'jump'].forEach(d => bindTouch(d, true));

  startBtn.addEventListener('click', startGame);
  muteBtn.addEventListener('click', toggleMute);

  // ---------- init ----------
  best = loadBest();
  bestEl.textContent = String(best);
  muted = loadMuted();
  muteBtn.textContent = muted ? '🔇' : '🔊';
  resetGame();
  draw();
})();
