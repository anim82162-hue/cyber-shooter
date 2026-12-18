const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const hpEl = document.getElementById('hp');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlaySub = document.getElementById('overlaySub');
const startBtn = document.getElementById('startBtn');

let width, height;
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// State Game
let running = false;
let score = 0;
let highScore = Number(localStorage.getItem('cyberShooterHigh')) || 0;
let hp = 100;
let frame = 0;
highScoreEl.textContent = highScore;

// Player
const player = {
  x: width / 2,
  y: height - 80,
  size: 20,
  speed: 7,
  color: '#00ffff'
};

let bullets = [];
let enemies = [];
let particles = [];
const keys = {};

// Input Keyboard
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Input Touch / Mouse Drag
let isPointerDown = false;
canvas.addEventListener('pointerdown', (e) => {
  isPointerDown = true;
  if (running) {
    player.x = e.clientX;
    player.y = e.clientY - 40;
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (isPointerDown && running) {
    player.x = e.clientX;
    player.y = e.clientY - 40;
  }
});
window.addEventListener('pointerup', () => {
  isPointerDown = false;
});

function spawnParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 1;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: Math.random() * 0.03 + 0.02,
      color
    });
  }
}

function spawnEnemy() {
  const size = Math.random() * 14 + 14;
  enemies.push({
    x: Math.random() * (width - size * 2) + size,
    y: -size,
    size,
    speed: Math.random() * 2 + 1.8 + Math.min(score / 500, 3),
    hp: size > 22 ? 2 : 1,
    color: size > 22 ? '#ff0055' : '#00ff66'
  });
}

function resetGame() {
  score = 0;
  hp = 100;
  frame = 0;
  bullets = [];
  enemies = [];
  particles = [];
  player.x = width / 2;
  player.y = height - 80;
  scoreEl.textContent = score;
  hpEl.textContent = hp;
}

function gameOver() {
  running = false;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('cyberShooterHigh', highScore);
    highScoreEl.textContent = highScore;
  }
  overlayTitle.textContent = 'SYSTEM CRASHED';
  overlaySub.textContent = `Final Score: ${score} | High Score: ${highScore}`;
  startBtn.textContent = 'REBOOT';
  overlay.classList.remove('hidden');
}

function update() {
  frame++;

  // Gerakan Keyboard
  if (keys['ArrowLeft'] || keys['KeyA']) player.x -= player.speed;
  if (keys['ArrowRight'] || keys['KeyD']) player.x += player.speed;
  if (keys['ArrowUp'] || keys['KeyW']) player.y -= player.speed;
  if (keys['ArrowDown'] || keys['KeyS']) player.y += player.speed;

  // Batas layar
  player.x = Math.max(player.size, Math.min(width - player.size, player.x));
  player.y = Math.max(player.size, Math.min(height - player.size, player.y));

  // Auto-fire setiap 10 frame
  if (frame % 10 === 0) {
    bullets.push({
      x: player.x,
      y: player.y - player.size,
      speed: 10
    });
  }

  // Spawn musuh makin cepat seiring skor
  const spawnRate = Math.max(18, 45 - Math.floor(score / 200));
  if (frame % spawnRate === 0) {
    spawnEnemy();
  }

  // Update peluru
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.y -= b.speed;
    if (b.y < -10) bullets.splice(i, 1);
  }

  // Update musuh & tabrakan
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.y += e.speed;

    // Tabrakan peluru dengan musuh
    let destroyed = false;
    for (let j = bullets.length - 1; j >= 0; j--) {
      const b = bullets[j];
      const dist = Math.hypot(b.x - e.x, b.y - e.y);
      if (dist < e.size + 4) {
        bullets.splice(j, 1);
        e.hp--;
        spawnParticles(b.x, b.y, e.color, 5);
        if (e.hp <= 0) {
          score += e.size > 22 ? 20 : 10;
          scoreEl.textContent = score;
          spawnParticles(e.x, e.y, e.color, 15);
          enemies.splice(i, 1);
          destroyed = true;
          break;
        }
      }
    }
    if (destroyed) continue;

    // Tabrakan musuh dengan player
    const distPlayer = Math.hypot(player.x - e.x, player.y - e.y);
    if (distPlayer < player.size + e.size - 6) {
      hp -= 20;
      hpEl.textContent = Math.max(0, hp);
      spawnParticles(e.x, e.y, '#ff0055', 20);
      enemies.splice(i, 1);
      if (hp <= 0) {
        gameOver();
        return;
      }
      continue;
    }

    // Musuh lolos ke bawah
    if (e.y > height + e.size) {
      enemies.splice(i, 1);
    }
  }

  // Update partikel
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function draw() {
  ctx.clearRect(0, 0, width, height);

  // Gambar Grid latar tipis
  ctx.strokeStyle = 'rgba(0, 255, 102, 0.05)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  for (let x = 0; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = (frame % gridSize); y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Gambar Player (Segitiga Neon)
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.shadowBlur = 15;
  ctx.shadowColor = player.color;
  ctx.strokeStyle = player.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -player.size);
  ctx.lineTo(-player.size * 0.8, player.size);
  ctx.lineTo(0, player.size * 0.5);
  ctx.lineTo(player.size * 0.8, player.size);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Gambar Peluru
  ctx.fillStyle = '#00ffff';
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#00ffff';
  for (const b of bullets) {
    ctx.fillRect(b.x - 2, b.y - 10, 4, 14);
  }

  // Gambar Musuh
  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowBlur = 12;
    ctx.shadowColor = e.color;
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(-e.size / 2, -e.size / 2, e.size, e.size);
    ctx.restore();
  }

  // Gambar Partikel
  for (const p of particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function loop() {
  if (!running) return;
  update();
  draw();
  requestAnimationFrame(loop);
}

startBtn.addEventListener('click', () => {
  resetGame();
  overlay.classList.add('hidden');
  running = true;
  loop();
});
      
