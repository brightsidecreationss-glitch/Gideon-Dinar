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

  const GRID = 20;
  const CELL = canvas.width / GRID;
  const BASE_SPEED_MS = 140;
  const MIN_SPEED_MS = 70;

  const BEST_KEY = 'snake-best-score';

  let snake, dir, nextDir, food, score, best, running, paused, timerId, speed;

  function loadBest() {
    return Number(localStorage.getItem(BEST_KEY) || 0);
  }

  function saveBest(value) {
    localStorage.setItem(BEST_KEY, String(value));
  }

  function randCell(exclude) {
    let cell;
    do {
      cell = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID),
      };
    } while (exclude.some(s => s.x === cell.x && s.y === cell.y));
    return cell;
  }

  function reset() {
    snake = [
      { x: 9, y: 10 },
      { x: 8, y: 10 },
      { x: 7, y: 10 },
    ];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    food = randCell(snake);
    score = 0;
    speed = BASE_SPEED_MS;
    paused = false;
    scoreEl.textContent = '0';
  }

  function draw() {
    ctx.fillStyle = '#171c27';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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

  function step() {
    if (paused) return;

    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    const hitsWall = head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID;
    const hitsSelf = snake.some(s => s.x === head.x && s.y === head.y);

    if (hitsWall || hitsSelf) {
      gameOver();
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scoreEl.textContent = String(score);
      food = randCell(snake);
      speed = Math.max(MIN_SPEED_MS, BASE_SPEED_MS - Math.floor(score / 5) * 4);
      restartTimer();
    } else {
      snake.pop();
    }

    draw();
  }

  function restartTimer() {
    clearInterval(timerId);
    timerId = setInterval(step, speed);
  }

  function gameOver() {
    running = false;
    clearInterval(timerId);
    if (score > best) {
      best = score;
      saveBest(best);
      bestEl.textContent = String(best);
    }
    overlayTitle.textContent = 'Game Over';
    overlayMsg.innerHTML = `Score: <strong>${score}</strong><br>Best: <strong>${best}</strong>`;
    startBtn.textContent = 'Play Again';
    overlay.classList.remove('hidden');
  }

  function startGame() {
    reset();
    running = true;
    overlay.classList.add('hidden');
    draw();
    restartTimer();
  }

  function setDir(x, y) {
    // prevent reversing directly into itself
    if (snake.length > 1 && dir.x === -x && dir.y === -y) return;
    nextDir = { x, y };
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    if (paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,13,20,0.55)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#e6e9f0';
      ctx.font = '700 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', canvas.width / 2, canvas.height / 2);
      ctx.restore();
    }
  }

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

  // swipe controls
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

  best = loadBest();
  bestEl.textContent = String(best);
  reset();
  draw();
})();
