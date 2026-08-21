/* ==========================================================================
   BIRTHDAY GIFT — V5 "ROMANTIC LUXURY"
   Vanilla JS · aucun framework · aucun backend · tout en local
   ==========================================================================
   ⚙️  TOUT CE QUE TU PEUX MODIFIER EST DANS L'OBJET "CONFIG" CI-DESSOUS.
   ========================================================================== */

const CONFIG = {

  /* Le prénom affiché partout */
  name: "Sara",

  /* Le code secret du coffret (3 à 6 chiffres) */
  finalCode: "2608",

  /* Indice affiché après 2 erreurs (mets "" pour le désactiver) */
  codeHint: "Indice : le jour et le mois de ton anniversaire.",

  /* Fichier musique, dans le même dossier */
  music: "music.mp3",

  /* Photos, dans le même dossier */
  photos: [
    "photo1.jpg",
    "photo2.jpg",
    "photo3.jpg",
    "photo4.jpg"
  ],

  /* Un texte par photo (même ordre) */
  photoTexts: [
    "Certains souvenirs...",
    "...ne s'effacent jamais.",
    "Chaque instant avec toi",
    "vaut tout l'or du monde."
  ],

  /* L'énigme — entièrement personnalisable */
  riddle: {
    question: "Huit symboles ornent le coffret. Un seul ne suit pas la règle des autres. Lequel ouvre le passage ?",
    glyphs: ["❖", "✦", "❖", "✦", "❖", "✦", "♥", "✦"],
    hint: "Regarde ce qui se répète... et ce qui ne se répète jamais.",
    options: ["❖", "✦", "♥", "✧"],
    answer: "♥",
    wrongText: "Non... celui-ci revient plusieurs fois.",
    rightText: "Un seul cœur. Unique. Comme toi."
  },

  /* Message sous le gâteau */
  birthdayMessage:
    "Une année de plus, et toujours la même lumière dans tes yeux. Que celle-ci t'apporte tout ce que tu mérites.",

  /* Message de l'écran final */
  finalMessage:
    "Merci d'exister, tout simplement. J'espère que ce petit voyage t'a fait sourire autant que toi tu me fais sourire.",

  /* Réglages du défi */
  challenge: {
    goal: 10,
    seconds: 15
  }
};

/* ==========================================================================
   ⛔ À partir d'ici, tu n'as normalement plus rien à modifier.
   ========================================================================== */

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand  = (a, b) => a + Math.random() * (b - a);
const randI = (a, b) => Math.floor(rand(a, b + 1));
const wait  = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick  = arr => arr[randI(0, arr.length - 1)];

function vibrate(p) { if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }

/* ==========================================================================
   AUDIO — musique de fond + effets synthétisés (aucun fichier son requis)
   ========================================================================== */
const Sound = {
  ctx: null, enabled: true, bgm: null, _fade: null,

  init() {
    this.bgm = $('#bgm');
    this.bgm.src = CONFIG.music;
    this.bgm.volume = 0;
  },

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  playMusic() {
    if (!this.bgm || !this.enabled) return;
    const p = this.bgm.play();
    if (p && p.catch) p.catch(() => {});
    let v = 0;
    clearInterval(this._fade);
    this._fade = setInterval(() => {
      v = Math.min(0.4, v + 0.02);
      try { this.bgm.volume = v; } catch (e) {}
      if (v >= 0.4) clearInterval(this._fade);
    }, 90);
  },

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.playMusic();
    else { clearInterval(this._fade); try { this.bgm.pause(); } catch (e) {} }
    $('#musicBtn').textContent = this.enabled ? '🔊' : '🔇';
  },

  tone(freq = 660, dur = .16, type = 'sine', gain = .07) {
    if (!this.enabled || !this.ctx) return;
    try {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, this.ctx.currentTime);
      g.gain.setValueAtTime(0, this.ctx.currentTime);
      g.gain.linearRampToValueAtTime(gain, this.ctx.currentTime + .012);
      g.gain.exponentialRampToValueAtTime(.0001, this.ctx.currentTime + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(); o.stop(this.ctx.currentTime + dur + .02);
    } catch (e) {}
  },

  good()  { this.tone(784, .16, 'sine', .06); setTimeout(() => this.tone(1175, .26, 'sine', .05), 95); },
  bad()   { this.tone(165, .24, 'sawtooth', .045); },
  click() { this.tone(560, .06, 'triangle', .045); },
  chime() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, .34, 'sine', .05), i * 105)); },
  swell() { this.tone(110, .7, 'sine', .08); setTimeout(() => this.tone(220, .9, 'triangle', .045), 70); }
};

/* ==========================================================================
   POUSSIÈRE DORÉE (canvas)
   ========================================================================== */
const Dust = {
  cv: null, cx: null, ps: [], w: 0, h: 0, dpr: 1,

  start() {
    this.cv = $('#dust');
    this.cx = this.cv.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.loop();
  },

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr;
    this.cv.style.width = this.w + 'px'; this.cv.style.height = this.h + 'px';
    this.cx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.build();
  },

  build() {
    const n = clamp(Math.round((this.w * this.h) / 7000), 60, 170);
    this.ps = [];
    for (let i = 0; i < n; i++) {
      const d = rand(.3, 1);
      this.ps.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        r: .4 + d * 1.5,
        d,
        a: rand(.2, .9),
        ph: Math.random() * 6.28,
        sp: rand(.008, .026),
        vy: -rand(.05, .22) * d,
        vx: rand(-.14, .14) * d
      });
    }
  },

  loop() {
    const cx = this.cx;
    cx.clearRect(0, 0, this.w, this.h);
    for (const p of this.ps) {
      p.ph += p.sp;
      p.y += p.vy;
      p.x += p.vx + Math.sin(p.ph) * .16;
      if (p.y < -6) { p.y = this.h + 6; p.x = Math.random() * this.w; }
      if (p.x < -6) p.x = this.w + 6;
      if (p.x > this.w + 6) p.x = -6;
      const tw = .35 + .65 * (.5 + .5 * Math.sin(p.ph * 1.6));
      cx.globalAlpha = p.a * tw * .9;
      cx.fillStyle = Math.random() < .5 ? '#f7e0a8' : '#f6d4da';
      cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
      cx.globalAlpha = p.a * tw * .12;
      cx.beginPath(); cx.arc(p.x, p.y, p.r * 5, 0, 6.283); cx.fill();
    }
    cx.globalAlpha = 1;
    requestAnimationFrame(() => this.loop());
  }
};

/* ==========================================================================
   PÉTALES DE ROSE FLOTTANTS (ambiance de fond)
   ========================================================================== */
const Petals = {
  host: null, timer: null,

  start() {
    this.host = $('#petals');
    clearInterval(this.timer);
    this.timer = setInterval(() => this.spawn(), 1400);
    for (let i = 0; i < 4; i++) setTimeout(() => this.spawn(), i * 400);
  },

  spawn(force = false) {
    if (!force && this.host.children.length > 10) return;
    const p = document.createElement('i');
    p.className = 'petal';
    const d = rand(.35, 1);
    const size = 9 + d * 14;
    const dur = 15 - d * 6;
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    p.style.left = rand(-5, 100) + 'vw';
    p.style.top = '-8vh';
    p.style.filter = `blur(${(1 - d) * 1.6}px)`;
    this.host.appendChild(p);
    p.animate([
      { transform: 'translate3d(0,0,0) rotate(0deg)', opacity: 0 },
      { opacity: .18 + d * .5, offset: .12 },
      { opacity: .18 + d * .5, offset: .82 },
      { transform: `translate3d(${rand(-90, 90)}px,118vh,0) rotate(${rand(220, 700)}deg)`, opacity: 0 }
    ], { duration: dur * 1000, easing: 'linear' }).onfinish = () => p.remove();
  }
};

/* ==========================================================================
   ÉCRANS
   ========================================================================== */
const Screens = {
  current: null, busy: false,

  async go(id, { flash = false, delay = 0 } = {}) {
    if (this.busy) return;
    this.busy = true;
    if (delay) await wait(delay);

    const next = $('#' + id), prev = this.current;

    if (flash) { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

    if (prev && prev !== next) {
      prev.classList.remove('is-active');
      prev.classList.add('is-leaving');
      await wait(560);
      prev.classList.remove('is-leaving', 'is-mounted');
      if (typeof onLeave[prev.id] === 'function') onLeave[prev.id]();
    }

    next.classList.add('is-mounted');
    void next.offsetWidth;
    next.classList.add('is-active');
    this.current = next;
    this.busy = false;

    if (typeof onEnter[id] === 'function') onEnter[id]();
  },

  mountFirst(id) {
    const el = $('#' + id);
    el.classList.add('is-mounted', 'is-active');
    this.current = el;
  },

  is(id) { return this.current && this.current.id === id; }
};

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show ' + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = kind; }, 1600);
}

/* ---------- Éclat de particules ---------- */
function burst(x, y, host = document.body, opts = {}) {
  const n = opts.count || 16;
  const colors = opts.colors || ['#f7e0a8', '#d8ae63', '#f6d4da', '#e9a9b8', '#fff7ef'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'spark';
    const size = rand(3, 8);
    p.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;color:${pick(colors)};`;
    host.appendChild(p);
    const ang = rand(0, 6.283), dist = rand(30, 135);
    p.animate([
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(0)`, opacity: 0 }
    ], { duration: rand(520, 1050), easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => p.remove();
  }
}

/* ---------- Texte mot par mot ---------- */
function revealWords(el, text, { step = 130, start = 0 } = {}) {
  el.innerHTML = '';
  const words = String(text).split(' ');
  const last = words[words.length - 1];
  /* un emoji seul ne doit pas tomber sur une ligne isolée */
  if (words.length > 1 && [...last].length <= 2 && !/[\w'’]/.test(last)) {
    words[words.length - 2] += ' ' + words.pop();
  }
  words.forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'word';
    s.textContent = w;
    s.style.animationDelay = (start + i * step) + 'ms';
    el.appendChild(s);
    el.appendChild(document.createTextNode(' '));
  });
  return start + words.length * step + 850;
}

/* ---------- Machine à écrire ---------- */
function typeText(el, text, speed = 34) {
  return new Promise(resolve => {
    el.textContent = '';
    let i = 0;
    const id = setInterval(() => {
      el.textContent += text[i++];
      if (i >= text.length) { clearInterval(id); resolve(); }
    }, speed);
  });
}

/* ==========================================================================
   ÉTAT
   ========================================================================== */
const State = {
  seals: { 1: false, 2: false, 3: false },
  get count() { return Object.values(this.seals).filter(Boolean).length; }
};

function grantSeal(n) {
  State.seals[n] = true;
  $('#fragCount').textContent = State.count;
  $(`.sdot[data-f="${n}"]`).classList.add('on');
  $(`.card[data-mission="${n}"]`).classList.add('done');
  const left = 3 - State.count;
  $('#hubSub').textContent = left === 0 ? 'Les trois sceaux sont réunis'
    : left === 1 ? 'Encore une carte...' : 'Choisis une carte';
}

async function finishMission(n, label) {
  Sound.chime();
  vibrate([18, 60, 18]);
  toast(label, 'good');
  await wait(1500);
  grantSeal(n);
  if (State.count === 3) await Screens.go('scr-fusion', { flash: true });
  else await Screens.go('scr-hub');
}

/* ==========================================================================
   1 · INTRO
   ========================================================================== */
function initIntro() {
  $('#nameSlot').textContent = CONFIG.name;
  setTimeout(() => $('#introRule1').classList.add('in'), 700);
  setTimeout(() => $('#introKicker').classList.add('in'), 1100);
  setTimeout(() => $('#introName').classList.add('in'), 2700);
  setTimeout(() => $('#introRule2').classList.add('in'), 3400);
  setTimeout(() => $('#startBtn').classList.add('in'), 4200);
  setTimeout(() => $('#introHint').classList.add('in'), 4900);

  $('#startBtn').addEventListener('click', () => {
    Sound.unlock(); Sound.click(); Sound.playMusic();
    $('#musicBtn').classList.add('show');
    $('#musicBtn').textContent = '🔊';
    Screens.go('scr-hub', { flash: true });
  });
}

/* ==========================================================================
   2 · HUB — LES TROIS CARTES
   ========================================================================== */
function initHub() {
  $$('.card').forEach(c => {
    c.addEventListener('click', () => {
      const m = +c.dataset.mission;
      if (State.seals[m]) { toast('Sceau déjà obtenu'); return; }
      Sound.click();
      c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', opacity: .15 }],
        { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' });
      setTimeout(() => Screens.go('scr-game' + m, { flash: true }), 320);
    });
  });
}

/* ==========================================================================
   3 · JEU 1 — SOUVENIRS (les lucioles)
   ========================================================================== */
const Game1 = {
  found: 0, _hint: null,

  build() {
    const field = $('#g1Field');
    field.innerHTML = '';
    this.found = 0;
    $('#g1Count').textContent = '0';
    $('#g1Foot').textContent = 'Touche les lumières pour les révéler';

    const total = 16, cols = 4, rows = 4;
    const specials = new Set();
    while (specials.size < 3) specials.add(randI(0, total - 1));

    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
    for (let i = cells.length - 1; i > 0; i--) { const j = randI(0, i); [cells[i], cells[j]] = [cells[j], cells[i]]; }

    for (let i = 0; i < total; i++) {
      const [c, r] = cells[i];
      const el = document.createElement('button');
      el.className = 'firefly';
      el.style.left = (((c + .5) / cols) * 100 + rand(-7, 7)) + '%';
      el.style.top  = (((r + .5) / rows) * 100 + rand(-7, 7)) + '%';
      el.style.animationDelay = rand(0, 4) + 's';
      el.style.animationDuration = rand(4.5, 8) + 's';
      el.dataset.special = specials.has(i) ? '1' : '0';
      el.addEventListener('click', e => this.tap(e, el, field));
      field.appendChild(el);
    }

    clearTimeout(this._hint);
    this._hint = setTimeout(() => {
      if (this.found < 3 && Screens.is('scr-game1')) {
        $$('.firefly[data-special="1"]', field).forEach(s => s.classList.add('reveal'));
        $('#g1Foot').textContent = 'Un indice : elles brillent d\'une lumière plus rose';
      }
    }, 12000);
  },

  tap(e, el, field) {
    if (el.classList.contains('hit') || el.classList.contains('dead')) return;
    const box = field.getBoundingClientRect();
    const x = e.clientX - box.left, y = e.clientY - box.top;

    if (el.dataset.special === '1') {
      el.classList.add('hit');
      burst(x, y, field, { count: 22 });
      Sound.good(); vibrate(20);
      this.found++;
      $('#g1Count').textContent = this.found;
      if (this.found >= 3) {
        clearTimeout(this._hint);
        setTimeout(() => finishMission(1, 'Sceau obtenu ❤'), 520);
      } else {
        toast(this.found === 1 ? 'Une première lumière...' : 'Plus qu\'une seule', 'good');
      }
    } else {
      el.classList.add('miss', 'dead');
      setTimeout(() => el.classList.remove('miss'), 460);
      Sound.bad(); vibrate([12, 40, 12]);
      toast('Pas celle-ci...', 'bad');
      const scr = $('#scr-game1');
      scr.classList.add('shake');
      setTimeout(() => scr.classList.remove('shake'), 440);
    }
  }
};

/* ==========================================================================
   4 · JEU 2 — MYSTÈRE
   ========================================================================== */
const Game2 = {
  tries: 0, _hint: null,

  build() {
    const R = CONFIG.riddle;
    this.tries = 0;
    $('#riddleQ').textContent = R.question;
    $('#riddleHint').textContent = '';

    const gw = $('#riddleGlyphs');
    gw.innerHTML = '';
    R.glyphs.forEach((g, i) => {
      const s = document.createElement('span');
      s.className = 'glyph';
      s.textContent = g;
      s.style.animationDelay = (300 + i * 90) + 'ms, ' + (i * 260) + 'ms';
      gw.appendChild(s);
    });

    const ow = $('#riddleOptions');
    ow.innerHTML = '';
    R.options.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.textContent = o;
      b.style.animationDelay = (700 + i * 110) + 'ms';
      b.addEventListener('click', () => this.answer(b, o, ow));
      ow.appendChild(b);
    });

    clearTimeout(this._hint);
    this._hint = setTimeout(() => {
      if (Screens.is('scr-game2')) $('#riddleHint').textContent = R.hint;
    }, 18000);
  },

  answer(btn, value, wrap) {
    const R = CONFIG.riddle;
    if (btn.classList.contains('mute')) return;

    if (value === R.answer) {
      clearTimeout(this._hint);
      $$('.opt', wrap).forEach(o => { if (o !== btn) o.classList.add('mute'); });
      btn.classList.add('good');
      Sound.good(); vibrate(24);
      const r = btn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, document.body, { count: 24 });
      $('#riddleHint').textContent = R.rightText;
      setTimeout(() => finishMission(2, 'Sceau obtenu ◆'), 750);
    } else {
      this.tries++;
      btn.classList.add('bad');
      Sound.bad(); vibrate([14, 50, 14]);
      toast(R.wrongText, 'bad');
      setTimeout(() => btn.classList.remove('bad'), 500);
      if (this.tries >= 2) $('#riddleHint').textContent = R.hint;
    }
  }
};

/* ==========================================================================
   5 · JEU 3 — DÉFI
   ========================================================================== */
const Game3 = {
  running: false, score: 0, timeLeft: 0, items: [],
  raf: null, lastSpawn: 0, lastTime: 0, elapsed: 0,

  ready(msg) {
    $('#g3Overlay').classList.remove('off');
    $('#g3OverTitle').textContent = msg ? msg.title : 'Prêt ?';
    $('#g3OverSub').textContent = msg ? msg.sub
      : `Attrape ${CONFIG.challenge.goal} éclats en ${CONFIG.challenge.seconds} secondes`;
    $('#g3Start .btn-label').textContent = msg ? 'RÉESSAYER' : 'COMMENCER';
  },

  start() {
    Sound.click();
    $('#g3Overlay').classList.add('off');
    $('#g3Field').innerHTML = '';
    this.items = []; this.score = 0; this.elapsed = 0; this.lastSpawn = 0;
    this.timeLeft = CONFIG.challenge.seconds;
    this.running = true;
    $('#g3Score').textContent = '0';
    $('#g3Time').textContent = this.timeLeft;
    $('#g3Bar').style.transform = 'scaleX(1)';
    this.lastTime = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(t => this.tick(t));
  },

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.items.forEach(i => i.el.remove());
    this.items = [];
  },

  spawn() {
    const field = $('#g3Field');
    const box = field.getBoundingClientRect();
    if (!box.width) return;

    const r = Math.random();
    let cls, glyph, value;
    if (r < .18)      { cls = 't-c'; glyph = '✗'; value = -2; }
    else if (r < .40) { cls = 't-b'; glyph = '✦'; value = 2; }
    else              { cls = 't-a'; glyph = '✦'; value = 1; }

    const el = document.createElement('button');
    el.className = 'token ' + cls;
    el.textContent = glyph;

    const progress = this.elapsed / CONFIG.challenge.seconds;
    const speed = rand(58, 100) * (1 + progress * 1.2);
    const life  = rand(2.4, 3.2) * (1 - progress * .34);

    const item = {
      el, value,
      x: rand(14, box.width - 14),
      y: box.height + 30,
      vx: rand(-22, 22),
      vy: -speed,
      life, age: 0, dead: false
    };
    el.style.transform = `translate(${item.x}px,${item.y}px)`;
    el.addEventListener('click', e => this.hit(e, item, field));
    field.appendChild(el);
    this.items.push(item);
  },

  hit(e, item, field) {
    if (item.dead || !this.running) return;
    item.dead = true;
    item.el.classList.add('gone');
    const box = field.getBoundingClientRect();
    burst(e.clientX - box.left, e.clientY - box.top, field, {
      count: item.value > 0 ? 14 : 10,
      colors: item.value > 0 ? ['#f7e0a8', '#fff7ef', '#f6d4da'] : ['#a8203f', '#e9a9b8']
    });

    if (item.value > 0) { Sound.tone(item.value === 2 ? 1046 : 784, .12, 'sine', .055); vibrate(12); }
    else {
      Sound.bad(); vibrate([16, 40, 16]);
      const scr = $('#scr-game3');
      scr.classList.add('shake');
      setTimeout(() => scr.classList.remove('shake'), 440);
    }

    this.score = clamp(this.score + item.value, 0, 999);
    $('#g3Score').textContent = this.score;
    if (this.score >= CONFIG.challenge.goal) this.win();
  },

  tick(t) {
    if (!this.running) return;
    const dt = Math.min((t - this.lastTime) / 1000, .05);
    this.lastTime = t;
    this.elapsed += dt;

    const left = Math.max(0, CONFIG.challenge.seconds - this.elapsed);
    this.timeLeft = Math.ceil(left);
    $('#g3Time').textContent = this.timeLeft;
    $('#g3Bar').style.transform = `scaleX(${left / CONFIG.challenge.seconds})`;

    const progress = this.elapsed / CONFIG.challenge.seconds;
    this.lastSpawn += dt;
    if (this.lastSpawn >= (0.62 - progress * 0.34)) { this.lastSpawn = 0; this.spawn(); }

    const field = $('#g3Field');
    const h = field.clientHeight;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.el.style.transform = `translate(${it.x}px,${it.y}px) rotate(${Math.sin(it.age * 3) * 10}deg)`;
      if (!it.dead && it.age > it.life) it.el.style.opacity = Math.max(0, 1 - (it.age - it.life) / .4);
      if (it.dead || it.age > it.life + .45 || it.y < -80 || it.y > h + 130) {
        it.el.remove();
        this.items.splice(i, 1);
      }
    }

    if (left <= 0) { this.lose(); return; }
    this.raf = requestAnimationFrame(tt => this.tick(tt));
  },

  win() {
    this.stop();
    setTimeout(() => finishMission(3, 'Sceau obtenu ✦'), 400);
  },

  lose() {
    this.stop();
    Sound.bad(); vibrate([30, 60, 30]);
    this.ready({ title: 'Presque !', sub: `Tu as fait ${this.score} / ${CONFIG.challenge.goal}. Encore un essai ?` });
  }
};

/* ==========================================================================
   6 · FUSION DES SCEAUX
   ========================================================================== */
async function runFusion() {
  const stage = $('#fusionStage'), txt = $('#fusionText');
  stage.classList.remove('merge');
  txt.style.opacity = 1;
  txt.textContent = 'Les trois sceaux se réveillent...';

  await wait(1600);
  txt.style.opacity = 0;
  await wait(500);
  txt.textContent = 'Ils ne font plus qu\'un.';
  txt.style.opacity = 1;
  stage.classList.add('merge');
  Sound.chime();
  vibrate([20, 80, 20, 80, 40]);

  await wait(1900);
  const r = $('#keyCore').getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, document.body, { count: 32 });

  await wait(1400);
  txt.style.opacity = 0;
  await wait(600);
  Screens.go('scr-vault', { flash: true });
}

/* ==========================================================================
   7 · COFFRET VERROUILLÉ
   ========================================================================== */
const Vault = {
  buffer: '', tries: 0, locked: false,

  init() {
    $('#keypad').addEventListener('click', e => {
      const k = e.target.closest('.key');
      if (!k || this.locked) return;
      this.press(k.dataset.k);
    });
  },

  reset() {
    this.buffer = ''; this.tries = 0; this.locked = false;
    $('#vaultTip').textContent = '';
    $('#vaultMsg').textContent = 'Entre le code';
    $('#vaultDoor').classList.remove('err', 'ok');
    $('#vaultLine1').classList.remove('in');
    $('#vaultLine2').classList.remove('in');
    this.render();
    setTimeout(() => $('#vaultLine1').classList.add('in'), 400);
    setTimeout(() => $('#vaultLine2').classList.add('in'), 1700);
  },

  render() {
    const len = CONFIG.finalCode.length;
    $$('.vd').forEach((d, i) => {
      d.style.display = i < len ? '' : 'none';
      d.classList.toggle('on', i < this.buffer.length);
    });
  },

  press(k) {
    Sound.click(); vibrate(8);
    if (k === 'del') {
      this.buffer = this.buffer.slice(0, -1);
      $('#vaultDoor').classList.remove('err');
      $('#vaultMsg').textContent = 'Entre le code';
    } else if (k === 'ok') { this.check(); return; }
    else {
      if (this.buffer.length >= CONFIG.finalCode.length) return;
      this.buffer += k;
    }
    this.render();
    if (this.buffer.length === CONFIG.finalCode.length) setTimeout(() => this.check(), 260);
  },

  check() {
    if (this.buffer.length < CONFIG.finalCode.length) { $('#vaultMsg').textContent = 'Code incomplet'; return; }

    if (this.buffer === CONFIG.finalCode) {
      this.locked = true;
      const d = $('#vaultDoor');
      d.classList.remove('err'); d.classList.add('ok');
      $('#vaultMsg').textContent = 'Coffret déverrouillé';
      Sound.chime(); vibrate([30, 60, 30, 60, 120]);
      this.granted();
    } else {
      this.tries++;
      const d = $('#vaultDoor');
      d.classList.remove('err'); void d.offsetWidth; d.classList.add('err');
      $('#vaultMsg').textContent = 'Code incorrect';
      Sound.bad(); vibrate([40, 70, 40]);
      this.buffer = ''; this.render();
      if (this.tries >= 2 && CONFIG.codeHint) $('#vaultTip').textContent = CONFIG.codeHint;
    }
  },

  async granted() {
    await wait(700);
    const g = document.createElement('div');
    g.className = 'granted';
    g.textContent = 'ACCÈS AUTORISÉ';
    document.body.appendChild(g);
    const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    for (let i = 0; i < 5; i++) {
      burst(rand(0, innerWidth), rand(0, innerHeight), document.body, { count: 12 });
      await wait(180);
    }
    await wait(900);
    g.remove();
    Screens.go('scr-gift');
  }
};

/* ==========================================================================
   8 · BOÎTE CADEAU 3D — caméra, orbite, ouverture
   ========================================================================== */
const Gift = {
  opened: false,
  stage: null,

  init() {
    this.stage = $('#giftStage');
    $('#boxSeal').textContent = (CONFIG.name || '?').trim().charAt(0).toUpperCase();
    this.stage.addEventListener('click', () => this.open());
  },

  reset() {
    this.opened = false;
    this.stage.classList.remove('open', 'revealed');
    $('#giftLine1').classList.remove('in');
    $('#giftLine2').classList.remove('in');
    $('#giftLine1').style.opacity = '';
    $('#giftLine2').style.opacity = '';
    $('#giftLine1').textContent = 'Une dernière surprise t\'attend...';
    $('#giftLine2').textContent = 'Appuie pour ouvrir 🎁';
    setTimeout(() => $('#giftLine1').classList.add('in'), 400);
    setTimeout(() => $('#giftLine2').classList.add('in'), 1800);
  },

  async open() {
    if (this.opened) return;
    this.opened = true;

    Sound.swell();
    vibrate([25, 50, 25, 50, 90]);
    this.stage.classList.add('open');
    $('#giftLine2').classList.remove('in');
    $('#giftLine2').style.opacity = '0';

    /* particules + pétales qui s'échappent de la boîte */
    const box = this.stage.getBoundingClientRect();
    const cx = box.left + box.width / 2, cy = box.top + box.height * .48;
    for (let i = 0; i < 5; i++) {
      burst(cx + rand(-45, 45), cy + rand(-25, 25), document.body, { count: 18 });
      await wait(170);
    }
    Sound.chime();
    confettiRain(70);
    for (let i = 0; i < 10; i++) Petals.spawn(true);

    /* le contenu reste mystérieux quelques instants */
    await wait(1500);
    this.stage.classList.add('revealed');
    $('#giftLine1').textContent = 'Pour toi ❤️';

    await wait(2600);
    Screens.go('scr-photos', { flash: true });
  }
};

/* ==========================================================================
   9 · PHOTOS — MODE FILM
   ========================================================================== */
const Photos = {
  index: 0, slides: [], ready: false,

  build() {
    if (this.ready) return;
    const layer = $('#photoLayer'), prog = $('#photoProgress');
    layer.innerHTML = ''; prog.innerHTML = '';

    CONFIG.photos.forEach(src => {
      const slide = document.createElement('div');
      slide.className = 'photo-slide';
      const ken = document.createElement('div');
      ken.className = 'ken';
      slide.appendChild(ken);

      const img = new Image();
      img.onload  = () => { ken.style.backgroundImage = `url("${src}")`; };
      img.onerror = () => {
        const fb = document.createElement('div');
        fb.className = 'photo-fallback';
        fb.innerHTML = `❦<small>${src} — ajoute cette photo dans le dossier</small>`;
        ken.appendChild(fb);
      };
      img.src = src;

      layer.appendChild(slide);
      this.slides.push(slide);

      const bar = document.createElement('span');
      bar.className = 'pbar';
      bar.innerHTML = '<i></i>';
      prog.appendChild(bar);
    });

    $('#photoTotal').textContent = String(CONFIG.photos.length).padStart(2, '0');
    this.ready = true;
  },

  show(i) {
    if (i < 0) return;
    if (i >= CONFIG.photos.length) { Screens.go('scr-cake', { flash: true }); return; }
    this.index = i;
    this.slides.forEach((s, k) => s.classList.toggle('on', k === i));
    const ken = this.slides[i].querySelector('.ken');
    if (ken) { ken.style.animation = 'none'; void ken.offsetWidth; ken.style.animation = ''; }
    $$('.pbar').forEach((b, k) => b.classList.toggle('done', k <= i));
    $('#photoIndex').textContent = String(i + 1).padStart(2, '0');
    revealWords($('#photoCaption'), CONFIG.photoTexts[i] || '', { step: 155, start: 400 });
    Sound.tone(392 + i * 66, .2, 'sine', .035);
    $('#photoHint').style.opacity = i === 0 ? '' : '0';
  },

  next() { this.show(this.index + 1); },
  prev() { if (this.index > 0) this.show(this.index - 1); },

  init() {
    $('#photoNext').addEventListener('click', e => { e.stopPropagation(); Sound.click(); this.next(); });
    $('#photoPrev').addEventListener('click', e => { e.stopPropagation(); Sound.click(); this.prev(); });

    const scr = $('#scr-photos');
    let x0 = null, y0 = null, t0 = 0, touchHandled = 0;

    scr.addEventListener('touchstart', e => {
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });

    scr.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      const dt = Date.now() - t0;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        touchHandled = Date.now();
        dx < 0 ? this.next() : this.prev();
      } else if (Math.abs(dx) < 14 && Math.abs(dy) < 14 && dt < 400 && !e.target.closest('.pnav')) {
        touchHandled = Date.now();
        this.next();
      }
      x0 = null;
    }, { passive: true });

    scr.addEventListener('click', e => {
      if (e.target.closest('.pnav')) return;
      if (Date.now() - touchHandled < 700) return;
      this.next();
    });
  }
};

/* ==========================================================================
   10 · GÂTEAU
   ========================================================================== */
const Cake = {
  blown: false, _sp: null,

  init() {
    $('#cakeScene').addEventListener('click', () => this.blow());
    $('#cakeNext').addEventListener('click', () => { Sound.click(); Screens.go('scr-final', { flash: true }); });
  },

  reset() {
    this.blown = false;
    $('#cakeFlame').classList.remove('out');
    $('#cakeCta').classList.remove('gone');
    $('#cakeCta').textContent = 'Touche la bougie pour souffler';
    $('#cakeMsg').textContent = '';
    $('#cakeNext').classList.add('hidden');
    $('#cakeNext').classList.remove('in');
    revealWords($('#cakeTitle'), `Joyeux anniversaire ${CONFIG.name}`, { step: 190, start: 450 });
    this.sparkleLoop();
  },

  sparkleLoop() {
    clearInterval(this._sp);
    const host = $('#cakeSparks');
    this._sp = setInterval(() => {
      if (!Screens.is('scr-cake')) return;
      const s = document.createElement('i');
      s.className = 'spark';
      s.style.cssText = `left:${rand(0, 100)}%;top:${rand(18, 100)}%;color:${pick(['#f7e0a8', '#f6d4da', '#fff7ef'])};`;
      host.appendChild(s);
      s.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.25)' }, { opacity: 0, transform: 'scale(0)' }],
        { duration: 1700, easing: 'ease-out' }).onfinish = () => s.remove();
    }, 430);
  },

  async blow() {
    if (this.blown) return;
    this.blown = true;
    Sound.tone(190, .55, 'triangle', .045);
    vibrate([20, 40, 60]);
    $('#cakeFlame').classList.add('out');
    $('#cakeCta').classList.add('gone');

    const f = $('#cakeFlame').getBoundingClientRect();
    burst(f.left + f.width / 2, f.top + f.height / 2, document.body,
      { count: 24, colors: ['#ffd98a', '#fff3d2', '#f6d4da'] });
    confettiRain(70);
    for (let i = 0; i < 8; i++) Petals.spawn(true);
    Sound.chime();

    await wait(950);
    const dur = revealWords($('#cakeMsg'), CONFIG.birthdayMessage, { step: 95, start: 200 });
    await wait(dur);
    $('#cakeNext').classList.remove('hidden');
    void $('#cakeNext').offsetWidth;
    $('#cakeNext').classList.add('in');
  }
};

/* ==========================================================================
   11 · FINAL
   ========================================================================== */
async function runFinal() {
  const l1 = $('#finalLine1'), l2 = $('#finalLine2'), msg = $('#finalMsg'), big = $('#finalBig');
  l1.innerHTML = ''; l2.innerHTML = ''; msg.innerHTML = ''; big.innerHTML = '';
  $('#replayBtn').classList.add('hidden');

  await wait(800);
  await typeText(l1, 'Une dernière chose...', 55);
  await wait(1400);

  revealWords(l2, 'Cette petite aventure était juste pour toi.', { step: 150 });
  await wait(2700);

  const d = revealWords(msg, CONFIG.finalMessage, { step: 85 });
  await wait(d);

  revealWords(big, 'Joyeux anniversaire ❤️', { step: 230 });
  Sound.chime();
  softRain(true);

  await wait(2800);
  $('#replayBtn').classList.remove('hidden');
}

/* ---------- Pluie de pétales + cœurs ---------- */
let rainTimer = null;
function softRain(on) {
  const host = $('#rain');
  clearInterval(rainTimer);
  if (!on) { host.innerHTML = ''; return; }

  rainTimer = setInterval(() => {
    if (host.children.length > 55) return;
    const isHeart = Math.random() < .38;
    const d = rand(.35, 1);
    const el = document.createElement(isHeart ? 'span' : 'i');
    el.className = 'drop' + (isHeart ? ' heart' : ' petal');

    if (isHeart) {
      el.textContent = pick(['❤', '❤︎', '❥']);
      el.style.fontSize = (11 + d * 17) + 'px';
    } else {
      const s = 9 + d * 15;
      el.style.width = s + 'px';
      el.style.height = s + 'px';
      el.style.opacity = '';
    }
    el.style.left = rand(-4, 100) + 'vw';
    el.style.opacity = (.3 + d * .7).toFixed(2);
    el.style.filter = `blur(${(1 - d) * 1.5}px)`;
    el.style.setProperty('--dx', rand(-70, 70) + 'px');
    el.style.setProperty('--rot', rand(-280, 280) + 'deg');
    el.style.animationDuration = (11 - d * 5).toFixed(2) + 's';
    host.appendChild(el);
    setTimeout(() => el.remove(), 12000);
  }, 200);
}

/* ---------- Confettis champagne ---------- */
function confettiRain(n = 70) {
  const host = $('#confetti');
  const colors = ['#f7e0a8', '#d8ae63', '#f6d4da', '#e9a9b8', '#fff7ef', '#a8203f'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'conf';
    c.style.left = rand(0, 100) + 'vw';
    c.style.background = pick(colors);
    c.style.width = rand(4, 9) + 'px';
    c.style.height = rand(8, 16) + 'px';
    c.style.setProperty('--dx', rand(-120, 120) + 'px');
    c.style.setProperty('--rot', rand(-720, 720) + 'deg');
    c.style.animationDuration = rand(2.6, 5) + 's';
    c.style.animationDelay = rand(0, .7) + 's';
    host.appendChild(c);
    setTimeout(() => c.remove(), 6200);
  }
}

/* ==========================================================================
   HOOKS D'ÉCRAN
   ========================================================================== */
const onEnter = {
  'scr-hub'()    { softRain(false); },
  'scr-game1'()  { Game1.build(); },
  'scr-game2'()  { Game2.build(); },
  'scr-game3'()  { Game3.stop(); Game3.ready(); },
  'scr-fusion'() { runFusion(); },
  'scr-vault'()  { Vault.reset(); },
  'scr-gift'()   { Gift.reset(); },
  'scr-photos'() { Photos.build(); Photos.show(0); },
  'scr-cake'()   { Cake.reset(); },
  'scr-final'()  { runFinal(); }
};

const onLeave = {
  'scr-game3'() { Game3.stop(); },
  'scr-cake'()  { clearInterval(Cake._sp); }
};

/* ==========================================================================
   DÉMARRAGE
   ========================================================================== */
function boot() {
  document.title = `Joyeux anniversaire ${CONFIG.name}`;

  Dust.start();
  Petals.start();
  Sound.init();

  Screens.mountFirst('scr-intro');
  initIntro();
  initHub();
  Vault.init();
  Gift.init();
  Photos.init();
  Cake.init();

  $('#g3Start').addEventListener('click', () => Game3.start());
  $('#musicBtn').addEventListener('click', () => { Sound.unlock(); Sound.toggle(); });

  $('#replayBtn').addEventListener('click', () => {
    softRain(false);
    State.seals = { 1: false, 2: false, 3: false };
    $('#fragCount').textContent = '0';
    $$('.sdot').forEach(d => d.classList.remove('on'));
    $$('.card').forEach(c => c.classList.remove('done'));
    $('#hubSub').textContent = 'Choisis une carte';
    Photos.index = 0;
    Screens.go('scr-hub', { flash: true });
  });

  document.addEventListener('visibilitychange', () => {
    if (!Sound.bgm) return;
    if (document.hidden) { try { Sound.bgm.pause(); } catch (e) {} }
    else if (Sound.enabled) { try { Sound.bgm.play(); } catch (e) {} }
  });

  /* pas de zoom double-tap sur iOS */
  let lastTouch = 0;
  document.addEventListener('touchend', e => {
    const now = Date.now();
    if (now - lastTouch < 320) e.preventDefault();
    lastTouch = now;
  }, { passive: false });
}

document.addEventListener('DOMContentLoaded', boot);
