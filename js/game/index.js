import { t, onLangChange } from '../i18n/index.js';
import { DIRS, OPPOSITE, isWall, parseMaze } from './maze.js';
import { render } from './render.js';
import { PASSWORD, UNLOCK_SCORE } from '../secrets.js';

const START_LIVES = 3;
const FIX_SECONDS = 6;
const BANNER_MS = 1400;
const MAX_FRAME_S = 0.05;
const BUG_COLORS = ['#da1e28', '#24a148', '#8a3ffc'];
const POINTS = { bean: 10, fix: 50, bug: 200 };
const BEST_KEY = 'coffee-best';
const KEYS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};
const SWIPE_MIN_PX = 18;

/** Something that moves tile to tile; `t` is the 0..1 progress towards (nx, ny). */
class Actor {
  constructor({ x, y }, dir) {
    this.x = x;
    this.y = y;
    this.nx = x;
    this.ny = y;
    this.t = 0;
    this.dir = dir;
  }

  get position() {
    return [this.x + (this.nx - this.x) * this.t, this.y + (this.ny - this.y) * this.t];
  }

  /** Advance by speed tiles/s; `onTile` runs whenever the actor lands on a tile centre. */
  advance(grid, speed, dt, canUseDoor, onTile) {
    this.t += speed * dt;
    while (this.t >= 1) {
      this.t -= 1;
      this.x = this.nx;
      this.y = this.ny;
      onTile(this);
      const [dx, dy] = DIRS[this.dir];
      if (isWall(grid, this.x + dx, this.y + dy, canUseDoor)) {
        this.t = 0;
        return;
      }
      this.nx = this.x + dx;
      this.ny = this.y + dy;
    }
  }
}

class Bug extends Actor {
  constructor(home, color, wait) {
    super(home, 'up');
    this.home = home;
    this.color = color;
    this.wait = wait;
  }

  sendHome(wait) {
    Object.assign(this, new Actor(this.home, 'up'));
    this.wait = wait;
  }
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    /* storage unavailable */
  }
}

const manhattan = (x, y, [px, py]) => Math.abs(x - px) + Math.abs(y - py);

class Game {
  constructor(canvas, ui) {
    this.ctx = canvas.getContext('2d');
    this.canvas = canvas;
    this.ui = ui;
    this.best = readBest();
    this.running = false;
    this.banner = '';
    this.bannerUntil = 0;
    this.overKey = null;
    this.newRound(true);
  }

  newRound(fullReset) {
    const maze = parseMaze();
    this.grid = maze.grid;
    this.beans = maze.beans;
    this.playerStart = maze.player;
    this.player = new Actor(maze.player, 'left');
    this.bugs = maze.bugs.map((home, i) => new Bug(home, BUG_COLORS[i % BUG_COLORS.length], i * 1.6));
    this.frightened = 0;
    if (fullReset) {
      this.score = 0;
      this.lives = START_LIVES;
      this.level = 1;
    }
    this.updateHud();
  }

  start() {
    this.newRound(true);
    this.running = true;
    this.overKey = null;
    this.ui.start.hidden = true;
    this.flash(t('play.msgGo'));
  }

  steer(dir) {
    if (DIRS[dir]) this.player.next = dir;
  }

  flash(text) {
    this.ui.live.textContent = text;
    this.banner = text;
    this.bannerUntil = performance.now() + BANNER_MS;
  }

  updateHud() {
    if (!this.secretShown && this.score >= UNLOCK_SCORE) {
      this.secretShown = true;
      this.ui.password.textContent = PASSWORD;
      this.ui.passwordRow.hidden = false;
      this.flash(t('play.msgSecret', { password: PASSWORD }));
    }
    this.ui.score.textContent = this.score;
    this.ui.best.textContent = this.best;
    this.ui.lives.textContent = this.lives;
  }

  eat = (actor) => {
    const want = DIRS[actor.next ?? actor.dir];
    if (!isWall(this.grid, actor.x + want[0], actor.y + want[1])) actor.dir = actor.next ?? actor.dir;
    const cell = this.grid[actor.y][actor.x];
    if (cell !== '.' && cell !== 'o') return;
    this.grid[actor.y][actor.x] = ' ';
    this.beans -= 1;
    this.score += cell === 'o' ? POINTS.fix : POINTS.bean;
    if (cell === 'o') this.frightened = FIX_SECONDS;
    this.updateHud();
  };

  chooseBugDir = (bug) => {
    let options = Object.keys(DIRS).filter((dir) => {
      const [dx, dy] = DIRS[dir];
      return dir !== OPPOSITE[bug.dir] && !isWall(this.grid, bug.x + dx, bug.y + dy, true);
    });
    if (!options.length) options = [OPPOSITE[bug.dir]];

    const chaseChance = Math.min(0.55 + this.level * 0.08, 0.85);
    if (Math.random() >= chaseChance) {
      bug.dir = options[Math.floor(Math.random() * options.length)];
      return;
    }
    const target = this.player.position;
    const score = (dir) => manhattan(bug.x + DIRS[dir][0], bug.y + DIRS[dir][1], target);
    options.sort((a, b) => (this.frightened > 0 ? score(b) - score(a) : score(a) - score(b)));
    bug.dir = options[0];
  };

  update(dt) {
    this.frightened = Math.max(0, this.frightened - dt);
    this.player.advance(this.grid, 6.2 + this.level * 0.3, dt, false, this.eat);
    const playerPos = this.player.position;

    for (const bug of this.bugs) {
      if (bug.wait > 0) {
        bug.wait -= dt;
        continue;
      }
      const speed = this.frightened > 0 ? 3.6 : 4.8 + this.level * 0.35;
      bug.advance(this.grid, speed, dt, true, this.chooseBugDir);
      if (manhattan(...bug.position, playerPos) >= 0.7) continue;

      if (this.frightened > 0) {
        this.score += POINTS.bug;
        bug.sendHome(2);
        this.updateHud();
      } else {
        this.loseLife();
        return;
      }
    }

    if (this.beans <= 0) {
      this.level += 1;
      this.newRound(false);
      this.flash(t('play.msgLevel', { n: this.level }));
    }
  }

  loseLife() {
    this.lives -= 1;
    this.updateHud();
    if (this.lives <= 0) {
      this.gameOver();
      return;
    }
    this.player = new Actor(this.playerStart, 'left');
    this.bugs.forEach((bug, i) => bug.sendHome(i * 1.2 + 0.8));
    this.frightened = 0;
    this.flash(t('play.msgHit', { n: this.lives }));
  }

  gameOver() {
    this.running = false;
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(this.best);
    }
    this.updateHud();
    this.overKey = 'play.msgOver';
    this.banner = t('play.msgOver', { n: this.score });
    this.ui.start.dataset.i18n = 'play.again';
    this.ui.start.textContent = t('play.again');
    this.ui.start.hidden = false;
  }

  /** Re-translate the visible game texts when the page language changes. */
  relabel() {
    if (this.overKey) this.banner = t(this.overKey, { n: this.score });
  }

  frame = (now) => {
    const dt = Math.min((now - this.last) / 1000, MAX_FRAME_S);
    this.last = now;
    const paused = now < this.bannerUntil;
    if (this.running && !paused) this.update(dt);
    const showBanner = paused || (!this.running && this.overKey);
    render(this.ctx, { ...this, banner: showBanner ? this.banner : '' }, now);
    requestAnimationFrame(this.frame);
  };

  run() {
    requestAnimationFrame((now) => {
      this.last = now;
      this.frame(now);
    });
  }
}

function bindControls(game, canvas) {
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    const dir = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!game.running || !dir) return;
    const r = canvas.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    e.preventDefault();
    game.steer(dir);
  });

  let sx = 0;
  let sy = 0;
  canvas.addEventListener(
    'touchstart',
    (e) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    },
    { passive: true },
  );
  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (game.running) e.preventDefault();
    },
    { passive: false },
  );
  canvas.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) return;
    if (Math.abs(dx) > Math.abs(dy)) game.steer(dx > 0 ? 'right' : 'left');
    else game.steer(dy > 0 ? 'down' : 'up');
  });

  document.querySelectorAll('.pad button').forEach((button) => {
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      game.steer(button.dataset.dir);
    });
  });
}

export function initGame() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ui = {
    score: document.getElementById('g-score'),
    best: document.getElementById('g-best'),
    lives: document.getElementById('g-lives'),
    start: document.getElementById('g-start'),
    password: document.getElementById('g-password'),
    passwordRow: document.getElementById('g-password-row'),
    live: document.getElementById('g-live'),
  };
  const game = new Game(canvas, ui);
  ui.start.addEventListener('click', () => game.start());
  onLangChange(() => game.relabel());
  bindControls(game, canvas);
  game.run();
}
