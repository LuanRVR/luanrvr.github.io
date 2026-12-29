/**
 * Maze legend: # wall · . bean · o fix (power-up) · - door (bugs only)
 *              P player start · B bug spawn · (space) empty floor
 */
export const MAZE = [
  '#####################',
  '#.........#.........#',
  '#o##.####.#.####.##o#',
  '#...................#',
  '#.##.#.#######.#.##.#',
  '#....#....#....#....#',
  '####.####.#.####.####',
  '####.#.........#.####',
  '####.#.###-###.#.####',
  '#.......#BBB#.......#',
  '####.#.#######.#.####',
  '####.#.........#.####',
  '####.#.#######.#.####',
  '#.........#.........#',
  '#.##.####.#.####.##.#',
  '#o.#......P......#.o#',
  '##.#.#.#######.#.#.##',
  '#....#....#....#....#',
  '#.#######.#.#######.#',
  '#...................#',
  '#####################',
];

export const SIZE = MAZE.length;
export const TILE = 20;

export const DIRS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

/** Parse the maze into a mutable grid plus the start positions it marks. */
export function parseMaze(rows = MAZE) {
  const grid = rows.map((row) => row.split(''));
  let beans = 0;
  let player = null;
  const bugs = [];
  grid.forEach((row, y) =>
    row.forEach((cell, x) => {
      if (cell === '.' || cell === 'o') beans += 1;
      if (cell === 'P') {
        player = { x, y };
        row[x] = ' ';
      }
      if (cell === 'B') {
        bugs.push({ x, y });
        row[x] = ' ';
      }
    }),
  );
  return { grid, beans, player, bugs };
}

export function isWall(grid, x, y, canUseDoor = false) {
  const cell = grid[y]?.[x];
  if (cell === undefined) return true;
  return cell === '#' || (cell === '-' && !canUseDoor);
}

/** Cells the player can reach from (x, y); used by tests to prove every bean is collectable. */
export function reachableFrom(grid, start) {
  const seen = new Set([`${start.x},${start.y}`]);
  const queue = [start];
  while (queue.length) {
    const { x, y } = queue.shift();
    Object.values(DIRS).forEach(([dx, dy]) => {
      const next = { x: x + dx, y: y + dy };
      const key = `${next.x},${next.y}`;
      if (!seen.has(key) && !isWall(grid, next.x, next.y)) {
        seen.add(key);
        queue.push(next);
      }
    });
  }
  return seen;
}
