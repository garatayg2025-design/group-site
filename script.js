const defaultQuotes = [
  {
    text: "Эта формула простая, её даже я с третьей попытки вывел.",
    author: "Препод по матану",
    date: "14.10.2026"
  },
  {
    text: "Я не опоздал, я проверял, работает ли лифт в новом корпусе.",
    author: "Артём",
    date: "02.11.2026"
  }
];

const quotes = JSON.parse(localStorage.getItem("group_quotes")) || defaultQuotes;
const quotesList = document.getElementById("quotes-list");
const quoteForm = document.getElementById("quote-form");

function renderQuotes() {
  quotesList.innerHTML = "";
  quotes.forEach((item) => {
    const box = document.createElement("div");
    box.className = "quote-item";

    const text = document.createElement("div");
    text.textContent = `«${item.text}»`;

    const meta = document.createElement("div");
    meta.className = "quote-meta";
    meta.textContent = `${item.author} · ${item.date}`;

    box.append(text, meta);
    quotesList.appendChild(box);
  });
}

quoteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const textInput = document.getElementById("quote-text");
  const authorInput = document.getElementById("quote-author");
  const today = new Date().toLocaleDateString("ru-RU");

  quotes.unshift({
    text: textInput.value.trim(),
    author: authorInput.value.trim(),
    date: today
  });

  localStorage.setItem("group_quotes", JSON.stringify(quotes));
  textInput.value = "";
  authorInput.value = "";
  renderQuotes();
});

renderQuotes();

const classmates = [
  {
    initials: "АЛ",
    name: "Алина",
    hobby: "Плёночная фотография",
    music: "Инди-рок",
    skill: "Собирает аккуратные презентации",
    contact: "@alina_group"
  },
  {
    initials: "ДМ",
    name: "Дима",
    hobby: "Настолки и футбол",
    music: "Электроника",
    skill: "Поможет с чертежами и таблицами",
    contact: "@dima_group"
  },
  {
    initials: "СВ",
    name: "Света",
    hobby: "Скетчинг и кофе",
    music: "Лоу-фай",
    skill: "Пишет понятные конспекты к зачётам",
    contact: "@sveta_group"
  }
];

const peopleGrid = document.getElementById("people-grid");
classmates.forEach((person) => {
  const card = document.createElement("article");
  card.className = "person-card";
  card.innerHTML = `
    <div class="avatar">${person.initials}</div>
    <h3>${person.name}</h3>
    <p><strong>Хобби:</strong> ${person.hobby}</p>
    <p><strong>Музыка:</strong> ${person.music}</p>
    <p><strong>В чём силён:</strong> ${person.skill}</p>
    <p><strong>Контакт:</strong> ${person.contact}</p>
  `;
  peopleGrid.appendChild(card);
});

const canvas = document.getElementById("runner-canvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const coffeeEl = document.getElementById("coffee-count");
const bestEl = document.getElementById("best-score");
const startBtn = document.getElementById("start-game");
const soundToggleBtn = document.getElementById("sound-toggle");

const GROUND_Y = 232;
let soundEnabled = true;
let audioCtx = null;
let bestScore = Number(localStorage.getItem("group_runner_best")) || 0;
bestEl.textContent = bestScore;

function playTone(freqStart, freqEnd, duration, type = "square", volume = 0.06) {
  if (!soundEnabled) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freqEnd, audioCtx.currentTime + duration);

  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

soundToggleBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggleBtn.textContent = soundEnabled ? "Звук: вкл" : "Звук: выкл";
});

const player = {
  x: 92,
  y: GROUND_Y - 46,
  w: 32,
  h: 46,
  vy: 0,
  jumpsLeft: 2,
  runCycle: 0
};

let state = "idle";
let score = 0;
let coffees = 0;
let speed = 340;
let spawnTimer = 0.9;
let coffeeTimer = 1.6;
let scrollX = 0;
let lastTime = 0;
let obstacles = [];
let pickups = [];
let particles = [];

const clouds = [
  { x: 120, y: 46, s: 1.0 },
  { x: 420, y: 34, s: 1.2 },
  { x: 740, y: 54, s: 0.9 }
];

const buildings = [
  { x: 0, w: 120, h: 90, color: "#c7d2fe" },
  { x: 140, w: 95, h: 118, color: "#bfdbfe" },
  { x: 260, w: 150, h: 76, color: "#c7d2fe" },
  { x: 430, w: 110, h: 128, color: "#bae6fd" },
  { x: 565, w: 140, h: 86, color: "#c7d2fe" },
  { x: 730, w: 170, h: 108, color: "#bfdbfe" }
];

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 190,
      vy: -Math.random() * 140 - 30,
      size: 3 + Math.random() * 4,
      color,
      life: 0.45 + Math.random() * 0.25
    });
  }
}

function resetGame() {
  state = "running";
  score = 0;
  coffees = 0;
  speed = 340;
  spawnTimer = 0.95;
  coffeeTimer = 1.4;
  obstacles = [];
  pickups = [];
  particles = [];
  player.y = GROUND_Y - player.h;
  player.vy = 0;
  player.jumpsLeft = 2;
  scoreEl.textContent = "0";
  coffeeEl.textContent = "0";
  startBtn.textContent = "Заново";
}

function triggerJump() {
  if (state !== "running") {
    resetGame();
    return;
  }
  if (player.jumpsLeft > 0) {
    const isDouble = player.jumpsLeft === 1;
    player.vy = isDouble ? -540 : -610;
    player.jumpsLeft -= 1;
    playTone(isDouble ? 360 : 240, isDouble ? 640 : 480, 0.11, "triangle", 0.08);
    spawnParticles(player.x + player.w / 2, player.y + player.h, isDouble ? "#3b66f5" : "#94a3b8", 7);
  }
}

startBtn.addEventListener("click", resetGame);
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  triggerJump();
});

window.addEventListener("keydown", (event) => {
  const tag = document.activeElement ? document.activeElement.tagName : "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") {
    event.preventDefault();
    triggerJump();
  }
});

function spawnObstacle() {
  const roll = Math.random();
  if (roll < 0.48) {
    obstacles.push({
      kind: "alarm",
      x: canvas.width + 20,
      y: GROUND_Y - 38,
      w: 36,
      h: 38
    });
  } else if (roll < 0.82) {
    obstacles.push({
      kind: "queue",
      x: canvas.width + 20,
      y: GROUND_Y - 56,
      w: 44,
      h: 56
    });
  } else {
    obstacles.push({
      kind: "drone",
      x: canvas.width + 20,
      y: GROUND_Y - 98,
      w: 44,
      h: 26
    });
  }
}

function spawnCoffee() {
  const high = Math.random() < 0.5;
  pickups.push({
    x: canvas.width + 24,
    y: high ? GROUND_Y - 122 : GROUND_Y - 72,
    w: 24,
    h: 28,
    bob: Math.random() * Math.PI * 2
  });
}

function hits(a, b, pad = 5) {
  return (
    a.x + pad < b.x + b.w - pad &&
    a.x + a.w - pad > b.x + pad &&
    a.y + pad < b.y + b.h - pad &&
    a.y + a.h - pad > b.y + pad
  );
}

function update(dt) {
  particles.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.life -= dt;
  });
  particles = particles.filter((p) => p.life > 0);

  if (state !== "running") return;

  speed = Math.min(640, speed + dt * 11);
  scrollX += speed * dt;
  score += speed * dt * 0.04;
  player.runCycle += dt * (speed / 34);

  clouds.forEach((c) => {
    c.x -= speed * 0.08 * dt;
    if (c.x < -90) c.x = canvas.width + 60;
  });

  player.vy += 1550 * dt;
  player.y += player.vy * dt;
  if (player.y >= GROUND_Y - player.h) {
    player.y = GROUND_Y - player.h;
    player.vy = 0;
    player.jumpsLeft = 2;
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnObstacle();
    const minGap = Math.max(0.72, 1.38 - (speed - 340) * 0.0015);
    spawnTimer = minGap + Math.random() * 0.55;
  }

  coffeeTimer -= dt;
  if (coffeeTimer <= 0) {
    spawnCoffee();
    coffeeTimer = 1.9 + Math.random() * 1.4;
  }

  obstacles.forEach((obs) => {
    obs.x -= speed * dt;
  });
  obstacles = obstacles.filter((obs) => obs.x + obs.w > -30);

  pickups.forEach((cup) => {
    cup.x -= speed * dt;
    cup.bob += dt * 5;
  });
  pickups = pickups.filter((cup) => cup.x + cup.w > -30);

  for (let i = pickups.length - 1; i >= 0; i -= 1) {
    const cup = pickups[i];
    if (hits(player, cup, 2)) {
      pickups.splice(i, 1);
      coffees += 1;
      score += 50;
      coffeeEl.textContent = coffees;
      playTone(520, 880, 0.12, "sine", 0.09);
      spawnParticles(cup.x + 12, cup.y + 12, "#f59e0b", 10);
    }
  }

  for (const obs of obstacles) {
    if (hits(player, obs, 6)) {
      state = "gameover";
      const total = Math.floor(score);
      if (total > bestScore) {
        bestScore = total;
        localStorage.setItem("group_runner_best", String(bestScore));
        bestEl.textContent = bestScore;
      }
      playTone(220, 75, 0.28, "sawtooth", 0.08);
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#ef4444", 16);
      break;
    }
  }

  scoreEl.textContent = Math.floor(score);
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#dbeafe");
  sky.addColorStop(1, "#eff6ff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  clouds.forEach((c) => {
    ctx.beginPath();
    ctx.arc(c.x, c.y, 18 * c.s, 0, Math.PI * 2);
    ctx.arc(c.x + 20 * c.s, c.y - 6 * c.s, 22 * c.s, 0, Math.PI * 2);
    ctx.arc(c.x + 42 * c.s, c.y, 16 * c.s, 0, Math.PI * 2);
    ctx.fill();
  });

  const parallax = (scrollX * 0.22) % 900;
  for (let shift = -900; shift <= 900; shift += 900) {
    buildings.forEach((b) => {
      const bx = b.x - parallax + shift;
      if (bx + b.w < 0 || bx > canvas.width) return;
      ctx.fillStyle = b.color;
      ctx.fillRect(bx, GROUND_Y - b.h, b.w, b.h);
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      for (let wx = bx + 12; wx < bx + b.w - 16; wx += 22) {
        for (let wy = GROUND_Y - b.h + 14; wy < GROUND_Y - 16; wy += 24) {
          ctx.fillRect(wx, wy, 10, 12);
        }
      }
    });
  }

  ctx.fillStyle = "#334155";
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
  ctx.fillStyle = "#475569";
  ctx.fillRect(0, GROUND_Y, canvas.width, 5);

  ctx.fillStyle = "#64748b";
  const dashOffset = scrollX % 64;
  for (let x = -dashOffset; x < canvas.width; x += 64) {
    ctx.fillRect(x, GROUND_Y + 20, 32, 4);
  }
}

function drawPlayer() {
  const x = player.x;
  const y = player.y;
  const onGround = y >= GROUND_Y - player.h - 1;
  const legSwing = onGround ? Math.sin(player.runCycle) * 7 : 5;

  // Рюкзак
  ctx.fillStyle = "#f97316";
  ctx.fillRect(x - 7, y + 14, 10, 20);

  // Ноги
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 34);
  ctx.lineTo(x + 12 + legSwing, y + player.h);
  ctx.moveTo(x + 21, y + 34);
  ctx.lineTo(x + 21 - legSwing, y + player.h);
  ctx.stroke();

  // Худи
  ctx.fillStyle = "#3b66f5";
  ctx.fillRect(x + 4, y + 14, 24, 22);

  // Голова
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(x + 16, y + 8, 9, 0, Math.PI * 2);
  ctx.fill();

  // Глаз
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(x + 19, y + 6, 3, 3);
}

function drawObstacles() {
  obstacles.forEach((obs) => {
    if (obs.kind === "alarm") {
      const cx = obs.x + obs.w / 2;
      const cy = obs.y + obs.h / 2 + 2;
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 8);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 6, cy + 2);
      ctx.stroke();
    } else if (obs.kind === "queue") {
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(obs.x, obs.y + 10, obs.w, obs.h - 10);
      ctx.fillStyle = "#fecaca";
      ctx.fillRect(obs.x + 5, obs.y + 18, obs.w - 10, 16);
      ctx.fillStyle = "#7f1d1d";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ОЧЕР.", obs.x + obs.w / 2, obs.y + 29);
    } else {
      ctx.fillStyle = "#7c3aed";
      ctx.fillRect(obs.x, obs.y + 4, obs.w, obs.h - 4);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ХВОСТ", obs.x + obs.w / 2, obs.y + 19);
    }
  });
}

function drawPickups() {
  pickups.forEach((cup) => {
    const y = cup.y + Math.sin(cup.bob) * 4;
    ctx.fillStyle = "#fffbeb";
    ctx.fillRect(cup.x + 3, y + 6, 18, 20);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(cup.x + 3, y + 12, 18, 8);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(cup.x + 1, y + 3, 22, 4);
  });
}

function drawParticles() {
  particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life * 1.5);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;
}

function drawOverlay() {
  if (state === "running") return;
  ctx.fillStyle = "rgba(15, 23, 42, 0.48)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "bold 26px system-ui, sans-serif";
  if (state === "idle") {
    ctx.fillText("Успей на первую пару!", canvas.width / 2, 126);
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText("Нажми Пробел, кликни по экрану или жми «Старт»", canvas.width / 2, 160);
  } else {
    ctx.fillText("Опоздал на пару!", canvas.width / 2, 118);
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText(
      `Дистанция: ${Math.floor(score)} · Кофе: ${coffees} · Рекорд: ${bestScore}`,
      canvas.width / 2,
      150
    );
    ctx.fillText("Пробел или клик — попробовать снова", canvas.width / 2, 180);
  }
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  update(dt);
  drawBackground();
  drawPickups();
  drawObstacles();
  drawPlayer();
  drawParticles();
  drawOverlay();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

const pollQuestion = "Номинация семестра: главный опоздавший группы";
const defaultVotes = [
  { label: "Тот, кто живёт в 5 минутах от корпуса", votes: 6 },
  { label: "Тот, кто заходит со стаканом кофе на 20-й минуте", votes: 9 },
  { label: "Тот, кто перепутал корпус и этаж", votes: 4 }
];

const pollData = JSON.parse(localStorage.getItem("group_poll")) || defaultVotes;
document.getElementById("poll-question").textContent = pollQuestion;
const pollOptions = document.getElementById("poll-options");

function renderPoll() {
  const total = pollData.reduce((sum, item) => sum + item.votes, 0) || 1;
  pollOptions.innerHTML = "";

  pollData.forEach((item, index) => {
    const percent = Math.round((item.votes / total) * 100);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "poll-btn";
    btn.innerHTML = `
      <div>${item.label} — <strong>${item.votes}</strong> (${percent}%)</div>
      <div class="bar-track"><div class="bar-fill" style="width:${percent}%"></div></div>
    `;
    btn.addEventListener("click", () => {
      pollData[index].votes += 1;
      localStorage.setItem("group_poll", JSON.stringify(pollData));
      renderPoll();
    });
    pollOptions.appendChild(btn);
  });
}

renderPoll();

function makePoster(title, bg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300">
    <rect width="100%" height="100%" fill="${bg}"/>
    <text x="50%" y="52%" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="700">${title}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const albums = {
  "Посвящение": [
    { src: makePoster("Посвящение · Кадр 1", "#3b66f5"), caption: "Общее фото у главного входа" },
    { src: makePoster("Посвящение · Кадр 2", "#2563eb"), caption: "Квест по аудиториям" }
  ],
  "Поездки": [
    { src: makePoster("Выезд на природу", "#16a34a"), caption: "Шашлыки после первой сессии" },
    { src: makePoster("Экскурсия", "#0d9488"), caption: "По дороге на станцию" }
  ],
  "Перерывы": [
    { src: makePoster("Большая перемена", "#d97706"), caption: "Очередь в буфет" },
    { src: makePoster("Перед зачётом", "#dc2626"), caption: "Повторяем билеты за 10 минут" }
  ]
};

const albumTabs = document.getElementById("album-tabs");
const photoGrid = document.getElementById("photo-grid");
let activeAlbum = Object.keys(albums)[0];

function renderAlbums() {
  albumTabs.innerHTML = "";
  Object.keys(albums).forEach((name) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = name === activeAlbum ? "tab-btn active" : "tab-btn";
    btn.textContent = name;
    btn.addEventListener("click", () => {
      activeAlbum = name;
      renderAlbums();
    });
    albumTabs.appendChild(btn);
  });

  photoGrid.innerHTML = "";
  albums[activeAlbum].forEach((photo) => {
    const figure = document.createElement("figure");
    figure.className = "photo-card";
    figure.innerHTML = `
      <img src="${photo.src}" alt="${photo.caption}">
      <figcaption>${photo.caption}</figcaption>
    `;
    photoGrid.appendChild(figure);
  });
}

renderAlbums();
