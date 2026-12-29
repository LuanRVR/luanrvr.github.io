import { SIZE, TILE } from './maze.js';

const COLORS = {
  floor: '#0d1530',
  wallFill: '#12245a',
  wallStroke: '#4589ff',
  door: '#78a9ff',
  bean: '#c8a27a',
  beanLine: '#6f4e37',
  fix: '#78a9ff',
  mug: '#f5efe6',
  coffee: '#6f4e37',
  code: '#0043ce',
  scared: '#78a9ff',
  blink: '#f1ebe3',
  text: '#f1ebe3',
};
const BOARD = SIZE * TILE;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawWall(ctx, x, y) {
  ctx.fillStyle = COLORS.wallFill;
  roundRect(ctx, x + 1, y + 1, TILE - 2, TILE - 2, 4);
  ctx.fill();
  ctx.strokeStyle = COLORS.wallStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawBean(ctx, x, y) {
  ctx.save();
  ctx.translate(x + TILE / 2, y + TILE / 2);
  ctx.rotate(0.6);
  ctx.fillStyle = COLORS.bean;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.beanLine;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-2.4, 0);
  ctx.lineTo(2.4, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFix(ctx, x, y, now) {
  const pulse = 1 + Math.sin(now / 200) * 0.15;
  ctx.fillStyle = COLORS.fix;
  roundRect(ctx, x + 4, y + 6, (TILE - 8) * pulse, 8, 2);
  ctx.fill();
  ctx.fillStyle = COLORS.floor;
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('fix', x + TILE / 2, y + 12.5);
}

function drawBoard(ctx, grid, now) {
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, 0, BOARD, BOARD);
  grid.forEach((row, ty) =>
    row.forEach((cell, tx) => {
      const x = tx * TILE;
      const y = ty * TILE;
      if (cell === '#') drawWall(ctx, x, y);
      else if (cell === '-') {
        ctx.fillStyle = COLORS.door;
        ctx.fillRect(x + 2, y + TILE / 2 - 1, TILE - 4, 2);
      } else if (cell === '.') drawBean(ctx, x, y);
      else if (cell === 'o') drawFix(ctx, x, y, now);
    }),
  );
}

function drawMug(ctx, [px, py], facingLeft) {
  ctx.save();
  ctx.translate(px * TILE + TILE / 2, py * TILE + TILE / 2);
  if (facingLeft) ctx.scale(-1, 1);
  ctx.strokeStyle = COLORS.mug;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(5, 0, 3.5, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = COLORS.mug;
  roundRect(ctx, -7, -6, 12, 13, 3);
  ctx.fill();
  ctx.fillStyle = COLORS.coffee;
  ctx.fillRect(-6, -5, 10, 3);
  ctx.fillStyle = COLORS.code;
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('</>', -1, 4.5);
  ctx.restore();
}

function drawBug(ctx, bug, [px, py], frightened, now) {
  const blinking = frightened > 0 && frightened < 1.6 && Math.floor(now / 150) % 2 === 1;
  let color = bug.color;
  if (frightened > 0) color = blinking ? COLORS.blink : COLORS.scared;
  const wiggle = Math.sin(now / 80 + bug.home.x) * 1.5;

  ctx.save();
  ctx.translate(px * TILE + TILE / 2, py * TILE + TILE / 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-3, i * 3);
    ctx.lineTo(-8, i * 3.5 + wiggle);
    ctx.moveTo(3, i * 3);
    ctx.lineTo(8, i * 3.5 - wiggle);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-2, -6);
  ctx.lineTo(-4, -9);
  ctx.moveTo(2, -6);
  ctx.lineTo(4, -9);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, 7);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-3, -5, 2, 2);
  ctx.fillRect(1, -5, 2, 2);
  ctx.restore();
}

function drawBanner(ctx, text) {
  ctx.fillStyle = 'rgba(13,21,48,.8)';
  ctx.fillRect(0, BOARD / 2 - 34, BOARD, 44);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, BOARD / 2, BOARD / 2 - 7);
}

/** Draw one frame from a read-only view of the game state. */
export function render(ctx, view, now) {
  drawBoard(ctx, view.grid, now);
  view.bugs.forEach((bug) => drawBug(ctx, bug, bug.position, view.frightened, now));
  drawMug(ctx, view.player.position, view.player.dir === 'left');
  if (view.banner) drawBanner(ctx, view.banner);
}
