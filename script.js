(() => {
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayMsg = document.getElementById('overlay-msg');
  const startBtn = document.getElementById('start-btn');
  const touchControls = document.getElementById('touch-controls');
  const muteBtn = document.getElementById('mute-btn');
  const difficultyPicker = document.getElementById('difficulty-picker');

  const GRID = 20;
  const CELL = canvas.width / GRID;

  const BEST_KEY = 'snake-best-score';
  const MUTE_KEY = 'snake-muted';
  const DIFF_KEY = 'snake-difficulty';

  const DIFFICULTIES = {
    easy: { baseSpeed: 170, minSpeed: 100, obstacleInterval: 60, maxObstacles: 4 },
    normal: { baseSpeed: 140, minSpeed: 75, obstacleInterval: 30, maxObstacles: 8 },
    hard: { baseSpeed: 110, minSpeed: 55, obstacleInterval: 20, maxObstacles: 14 },
  };

  let snake, dir, nextDir, food, obstacles, score, best, running, paused;
  let speed, difficulty, muted;
  let acc = 0, lastTime = 0, rafId = null, active = false;
  let particles = [];
  let shake = 0;

  // ---------- persistence ----------
  function loadBest() {
    return Number(localStorage.getItem(BEST_KEY) || 0);
  }
  function saveBest(value) {
    localStorage.setItem(BEST_KEY, String(value));
  }
  function loadMuted() {
    return localStorage.getItem(MUTE_KEY) === '1';
  }
  function saveMuted(value) {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  }
  function loadDifficulty() {
    const d = localStorage.getItem(DIFF_KEY);
    return DIFFICULTIES[d] ? d : 'normal';
  }
  function saveDifficulty(value) {
    localStorage.setItem(DIFF_KEY, value);
  }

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
    } catch (e) {
      // audio unsupported/blocked — fail silently
    }
  }

  function playEat() {
    beep({ freq: 520, duration: 0.09, type: 'square', gain: 0.07, glideTo: 780 });
  }
  function playGameOver() {
    beep({ freq: 300, duration: 0.35, type: 'sawtooth', gain: 0.08, glideTo: 60 });
  }
  function playTurn() {
    beep({ freq: 220, duration: 0.03, type: 'sine', gain: 0.02 });
  }

  // ---------- helpers ----------
  function cellsEqual(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function isOccupied(cell, extra) {
    const all = [...snake, ...obstacles, ...extra];
    return all.some(c => cellsEqual(c, cell));
  }

  function randCell(extra = []) {
    let cell;
    let attempts = 0;
    do {
      cell = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID),
      };
      attempts++;
    } while (isOccupied(cell, extra) && attempts < 500);
    return cell;
  }

  function manhattan(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  function spawnObstacle() {
    if (obstacles.length >= DIFFICULTIES[difficulty].maxObstacles) return;
    const head = snake[0];
    let cell;
    let attempts = 0;
    do {
      cell = randCell([food]);
      attempts++;
    } while (manhattan(cell, head) < 4 && attempts < 500);
    obstacles.push(cell);
  }

  function spawnParticles(cell, color) {
    const cx = cell.x * CELL + CELL / 2;
    const cy = cell.y * CELL + CELL / 2;
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
      const speedP = 40 + Math.random() * 60;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speedP,
        vy: Math.sin(angle) * speedP,
        life: 0.5,
        maxLife: 0.5,
        color,
      });
    }
  }

  // ---------- state ----------
  function reset() {
    snake = [
      { x: 9, y: 10 },
      { x: 8, y: 10 },
      { x: 7, y: 10 },
    ];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    obstacles = [];
    food = randCell();
    score = 0;
    speed = DIFFICULTIES[difficulty].baseSpeed;
    paused = false;
    particles = [];
    shake = 0;
    acc = 0;
    scoreEl.textContent = '0';
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw() {
    ctx.save();

    if (shake > 0) {
      const dx = (Math.random() - 0.5) * shake;
      const dy = (Math.random() - 0.5) * shake;
      ctx.translate(dx, dy);
    }

    ctx.fillStyle = '#171c27';
    ctx.fillRect(-4, -4, canvas.width + 8, canvas.height + 8);

    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(canvas.width, i * CELL);
      ctx.stroke();
    }

    // obstacles
    obstacles.forEach(o => {
      ctx.fillStyle = '#3a4356';
      roundRect(o.x * CELL + 2, o.y * CELL + 2, CELL - 4, CELL - 4, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      roundRect(o.x * CELL + 2, o.y * CELL + 2, CELL - 4, CELL - 4, 4);
      ctx.stroke();
    });

    // food
    const fx = food.x * CELL + CELL / 2;
    const fy = food.y * CELL + CELL / 2;
    const grad = ctx.createRadialGradient(fx, fy, 1, fx, fy, CELL / 1.6);
    grad.addColorStop(0, '#fca5a5');
    grad.addColorStop(1, '#f87171');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fx, fy, CELL / 2.6, 0, Math.PI * 2);
    ctx.fill();

    // snake
    snake.forEach((seg, i) => {
      const isHead = i === 0;
      const pad = isHead ? 1 : 2;
      const grad2 = ctx.createLinearGradient(
        seg.x * CELL, seg.y * CELL,
        seg.x * CELL + CELL, seg.y * CELL + CELL
      );
      if (isHead) {
        grad2.addColorStop(0, '#4ade80');
        grad2.addColorStop(1, '#22d3ee');
      } else {
        const fade = Math.max(0.35, 1 - i / snake.length);
        grad2.addColorStop(0, `rgba(74, 222, 128, ${fade})`);
        grad2.addColorStop(1, `rgba(34, 211, 238, ${fade})`);
      }
      ctx.fillStyle = grad2;
      roundRect(
        seg.x * CELL + pad,
        seg.y * CELL + pad,
        CELL - pad * 2,
        CELL - pad * 2,
        6
      );
      ctx.fill();
    });

    // particles
    particles.forEach(p => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color.replace('ALPHA', alpha.toFixed(3));
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5 * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();

    if (paused) {
      ctx.fillStyle = 'rgba(10,13,20,0.55)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#e6e9f0';
      ctx.font = '700 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', canvas.width / 2, canvas.height / 2);
    }
  }

  function step() {
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    const hitsWall = head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID;
    const hitsSelf = snake.some(s => cellsEqual(s, head));
    const hitsObstacle = obstacles.some(o => cellsEqual(o, head));

    if (hitsWall || hitsSelf || hitsObstacle) {
      gameOver();
      return;
    }

    snake.unshift(head);

    if (cellsEqual(head, food)) {
      score += 10;
      scoreEl.textContent = String(score);
      spawnParticles(food, 'rgba(248, 113, 113, ALPHA)');
      playEat();

      const cfg = DIFFICULTIES[difficulty];
      if (score % cfg.obstacleInterval === 0) {
        spawnObstacle();
      }

      food = randCell();
      speed = Math.max(cfg.minSpeed, cfg.baseSpeed - Math.floor(score / 5) * 4);
    } else {
      snake.pop();
    }
  }

  function updateParticles(dt) {
    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    particles = particles.filter(p => p.life > 0);
    if (shake > 0) shake = Math.max(0, shake - dt * 40);
  }

  function loop(time) {
    if (!active) return;
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
    lastTime = time;

    if (!paused) {
      if (running) {
        acc += dt * 1000;
        while (acc >= speed) {
          step();
          acc -= speed;
          if (!running) break;
        }
      }
      updateParticles(dt);
    }

    draw();
    rafId = requestAnimationFrame(loop);
  }

  function gameOver() {
    running = false;
    shake = 8;
    playGameOver();
    if (score > best) {
      best = score;
      saveBest(best);
      bestEl.textContent = String(best);
    }
    overlayTitle.textContent = 'Game Over';
    overlayMsg.innerHTML = `Score: <strong>${score}</strong><br>Best: <strong>${best}</strong>`;
    startBtn.textContent = 'Play Again';
    // brief delay so the shake/particles are visible before the overlay covers the board
    setTimeout(() => {
      overlay.classList.remove('hidden');
      active = false;
    }, 400);
  }

  function startGame() {
    reset();
    running = true;
    active = true;
    overlay.classList.add('hidden');
    lastTime = performance.now();
    draw();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function setDir(x, y) {
    if (snake.length > 1 && dir.x === -x && dir.y === -y) return;
    if (nextDir.x === x && nextDir.y === y) return;
    nextDir = { x, y };
    if (running && !paused) playTurn();
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    draw();
  }

  function toggleMute() {
    muted = !muted;
    saveMuted(muted);
    muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  function setDifficulty(value) {
    difficulty = value;
    saveDifficulty(value);
    [...difficultyPicker.children].forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === value);
    });
  }

  // ---------- input ----------
  document.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowUp': case 'w': case 'W': setDir(0, -1); break;
      case 'ArrowDown': case 's': case 'S': setDir(0, 1); break;
      case 'ArrowLeft': case 'a': case 'A': setDir(-1, 0); break;
      case 'ArrowRight': case 'd': case 'D': setDir(1, 0); break;
      case ' ': e.preventDefault(); togglePause(); break;
      default: return;
    }
  });

  touchControls.addEventListener('click', (e) => {
    const btn = e.target.closest('.tc-btn');
    if (!btn) return;
    switch (btn.dataset.dir) {
      case 'up': setDir(0, -1); break;
      case 'down': setDir(0, 1); break;
      case 'left': setDir(-1, 0); break;
      case 'right': setDir(1, 0); break;
    }
  });

  let touchStart = null;
  canvas.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });

  canvas.addEventListener('touchend', (e) => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (Math.abs(dx) > 20) setDir(dx > 0 ? 1 : -1, 0);
    } else {
      if (Math.abs(dy) > 20) setDir(0, dy > 0 ? 1 : -1);
    }
    touchStart = null;
  }, { passive: true });

  startBtn.addEventListener('click', startGame);

  muteBtn.addEventListener('click', toggleMute);

  difficultyPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.diff-btn');
    if (!btn) return;
    setDifficulty(btn.dataset.diff);
  });

  // ---------- init ----------
  best = loadBest();
  bestEl.textContent = String(best);
  muted = loadMuted();
  muteBtn.textContent = muted ? '🔇' : '🔊';
  setDifficulty(loadDifficulty());
  reset();
  draw();
})();
