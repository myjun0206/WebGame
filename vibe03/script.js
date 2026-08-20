const COLS = 21;
const ROWS = 23;
const TILE = 24;
const POWER_TIME = 7000;
const MAX_LEVEL = 2;
const PLAYER_SPEED = 7.4;
const GHOST_SPEED = 5.1;
const FRIGHTENED_SPEED = 2.7;
const EATEN_SPEED = 9.5;
const CENTER_EPSILON = 0.035;
const DIRECTIONS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const DIRECTION_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right' };

const canvas = document.querySelector('#game-canvas');
const context = canvas.getContext('2d');
const overlay = document.querySelector('#overlay');
const overlayKicker = document.querySelector('#overlay-kicker');
const overlayTitle = document.querySelector('#overlay-title');
const overlayHint = document.querySelector('#overlay-hint');
const scoreElement = document.querySelector('#score');
const highScoreElement = document.querySelector('#high-score');
const livesElement = document.querySelector('#lives');
const livesCountElement = document.querySelector('#lives-count');
const statusElement = { textContent: '' };
const pauseButton = document.querySelector('#pause-button');
const newGameButton = document.querySelector('#new-game');
const levelElement = document.querySelector('#level-indicator');
const previewLevel = Number(new URLSearchParams(window.location.search).get('preview'));
canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;

const ghostHouse = { x: 10, y: 11 };
let maze;

function createConnectedMaze(difficulty) {
    const layouts = [
        [
            '#####################', '#.........#.........#', '#.###.###.#.###.###.#', '#...................#', '#.###.#.#####.#.###.#', '#.....#...#...#.....#', '#####.###.#.###.#####', '#.....#.......#.....#', '#.###.#.#####.#.###.#', '#.#.................#', '#.#.###.##g##.###.#.#', '.....................', '#.#.###.#####.###.#.#', '#.#.................#', '#.###.#.#####.#.###.#', '#.....#.......#.....#', '#####.###.#.###.#####', '#.....#...#...#.....#', '#.###.#.#####.#.###.#', '#...................#', '#.###.###.#.###.###.#', '#.........#.........#', '#####################'
        ],
        [
            '#####################', '#.........#.........#', '#.#####.#.#.#.#####.#', '#.....#.#...#.#.....#', '###.#.#.#####.#.#.###', '#...#...#...#...#...#', '#.#####.#.#.#####.#.#', '#.....#.#.#.#.....#.#', '#.###.#.#.###.###.#.#', '#.#.................#', '#.#.###.##g##.###.#.#', '.....................', '#.#.###.#####.###.#.#', '#.#.................#', '#.#.###.###.#.###.#.#', '#.#.....#.#.#.....#.#', '#.#.#####.#.#####.#.#', '#...#...#...#...#...#', '###.#.#.#####.#.#.###', '#.....#.#...#.#.....#', '#.#####.#.#.#.#####.#', '#.........#.........#', '#####################'
        ],
        [
            '#####################', '#.......#...#.......#', '#.#####.#.#.#.#####.#', '#.#...#.#.#.#.#...#.#', '#.#.#.#.#...#.#.#.#.#', '#...#...#####...#...#', '###.#.###.#.###.#.###', '#...#.#...#...#.#...#', '#.#.#.#.#####.#.#.#.#', '#.#.................#', '#.#.###.##g##.###.#.#', '.....................', '#.#.###.#####.###.#.#', '#.#.................#', '#.#.#.#.#####.#.#.#.#', '#...#.#...#...#.#...#', '###.#.###.#.###.#.###', '#...#...#####...#...#', '#.#.#.#.#...#.#.#.#.#', '#.#...#.#.#.#.#...#.#', '#.#####.#.#.#.#####.#', '#.......#...#.......#', '#####################'
        ]
    ];
    const nextMaze = layouts[(difficulty - 1) % MAX_LEVEL].map((row) => row.split(''));
    const openings = difficulty === 1
        ? [[2, 3], [2, 7], [2, 13], [2, 17], [4, 3], [4, 17], [18, 3], [18, 17], [20, 3], [20, 7], [20, 13], [20, 17]]
        : difficulty === 2
            ? [[2, 3], [2, 17], [4, 3], [4, 17], [6, 3], [6, 17], [16, 3], [16, 17], [18, 3], [18, 17], [20, 3], [20, 17]]
            : [[2, 3], [2, 17], [20, 3], [20, 17]];
    openings.forEach(([row, column]) => { nextMaze[row][column] = '.'; });
    if (difficulty === 1) {
        [[2, 3], [2, 7], [2, 13], [2, 17], [4, 3], [4, 7], [4, 13], [4, 17], [18, 3], [18, 7], [18, 13], [18, 17], [20, 3], [20, 7], [20, 13], [20, 17]].forEach(([row, column]) => { nextMaze[row][column] = '.'; });
    }
    if (difficulty === 3) {
        [[3, 5], [3, 15], [5, 3], [5, 17], [17, 3], [17, 17], [19, 5], [19, 15]].forEach(([row, column]) => { nextMaze[row][column] = '#'; });
    }
    for (let row = 10; row <= 12; row += 1) for (let column = 9; column <= 11; column += 1) nextMaze[row][column] = 'g';
    nextMaze[9][10] = '.';
    nextMaze[13][10] = '.';
    nextMaze[11][0] = '.';
    nextMaze[11][COLS - 1] = '.';
    nextMaze[19][10] = '.';
    nextMaze[18][10] = '.';
    nextMaze[19][9] = '.';
    nextMaze[19][11] = '.';
    return nextMaze;
}

function createMaze(difficulty) {
    const nextMaze = Array.from({ length: ROWS }, (_, row) => Array.from({ length: COLS }, (_, column) => row === 0 || row === ROWS - 1 || column === 0 || column === COLS - 1 ? '#' : '.'));
    const wallSegments = [
        [[2, 1, 5], [2, 7, 13], [2, 15, 19], [4, 1, 5], [4, 7, 13], [4, 15, 19], [6, 3, 7], [6, 13, 17], [8, 1, 5], [8, 7, 13], [8, 15, 19], [14, 1, 5], [14, 7, 13], [14, 15, 19], [16, 3, 7], [16, 13, 17], [18, 1, 5], [18, 7, 13], [18, 15, 19], [20, 1, 5], [20, 7, 13], [20, 15, 19]],
        [[2, 1, 5], [2, 7, 13], [2, 15, 19], [4, 1, 5], [4, 7, 13], [4, 15, 19], [6, 1, 3], [6, 5, 9], [6, 11, 15], [6, 17, 19], [8, 3, 7], [8, 13, 17], [14, 3, 7], [14, 13, 17], [16, 1, 3], [16, 5, 9], [16, 11, 15], [16, 17, 19], [18, 1, 5], [18, 7, 13], [18, 15, 19], [20, 1, 5], [20, 7, 13], [20, 15, 19]],
        [[2, 1, 5], [2, 7, 13], [2, 15, 19], [4, 3, 9], [4, 11, 17], [6, 1, 5], [6, 7, 13], [6, 15, 19], [8, 3, 7], [8, 13, 17], [14, 3, 7], [14, 13, 17], [16, 1, 5], [16, 7, 13], [16, 15, 19], [18, 3, 9], [18, 11, 17], [20, 1, 5], [20, 7, 13], [20, 15, 19]],
        [[2, 1, 5], [2, 7, 13], [2, 15, 19], [4, 1, 3], [4, 5, 9], [4, 11, 15], [4, 17, 19], [6, 3, 7], [6, 13, 17], [8, 1, 5], [8, 7, 13], [8, 15, 19], [14, 1, 5], [14, 7, 13], [14, 15, 19], [16, 3, 7], [16, 13, 17], [18, 1, 3], [18, 5, 9], [18, 11, 15], [18, 17, 19], [20, 1, 5], [20, 7, 13], [20, 15, 19]],
        [[2, 1, 5], [2, 7, 13], [2, 15, 19], [4, 3, 7], [4, 13, 17], [6, 1, 5], [6, 7, 13], [6, 15, 19], [8, 3, 9], [8, 11, 17], [14, 3, 9], [14, 11, 17], [16, 1, 5], [16, 7, 13], [16, 15, 19], [18, 3, 7], [18, 13, 17], [20, 1, 5], [20, 7, 13], [20, 15, 19]]
    ];
    wallSegments[(difficulty - 1) % MAX_LEVEL].forEach(([row, start, end]) => { for (let column = start; column <= end; column += 1) nextMaze[row][column] = '#'; });
    const verticalLayouts = [
        [[3, 1, 2], [3, 4, 6], [3, 8, 14], [3, 16, 20], [17, 1, 6], [17, 8, 14], [17, 16, 20], [6, 9, 12], [14, 9, 12]],
        [[3, 1, 2], [3, 4, 7], [3, 10, 13], [3, 16, 20], [5, 2, 5], [5, 8, 14], [5, 17, 20], [15, 2, 5], [15, 8, 14], [15, 17, 20], [17, 1, 6], [17, 16, 20]],
        [[3, 1, 2], [3, 4, 7], [3, 10, 13], [3, 16, 20], [5, 2, 6], [5, 9, 13], [5, 16, 20], [15, 2, 6], [15, 9, 13], [15, 16, 20], [17, 1, 6], [17, 16, 20]]
    ];
    const verticalSegments = verticalLayouts[(difficulty - 1) % MAX_LEVEL];
    verticalSegments.forEach(([column, start, end]) => { for (let row = start; row <= end; row += 1) nextMaze[row][column] = '#'; });
    [1, 17].forEach((column) => { for (let row = 10; row <= 12; row += 1) nextMaze[row][column] = '.'; });
    nextMaze[19][10] = '.';
    nextMaze[18][10] = '.';
    nextMaze[19][9] = '.';
    nextMaze[19][11] = '.';
    nextMaze[ghostHouse.y][ghostHouse.x] = 'g';
    nextMaze[ghostHouse.y][ghostHouse.x - 1] = 'g';
    nextMaze[ghostHouse.y][ghostHouse.x + 1] = 'g';
    nextMaze[ghostHouse.y - 1][ghostHouse.x] = 'g';
    return nextMaze;
}

const ghostDefinitions = [
    { name: 'Blinky', color: '#ef364b', start: { x: 10, y: 10 }, corner: { x: 19, y: 1 } },
    { name: 'Pinky', color: '#ff91c8', start: { x: 9, y: 11 }, corner: { x: 1, y: 1 } },
    { name: 'Inky', color: '#41dce8', start: { x: 11, y: 11 }, corner: { x: 19, y: 21 } },
    { name: 'Clyde', color: '#f08a3d', start: { x: 10, y: 12 }, corner: { x: 1, y: 21 } }
];

let dots;
let player;
let ghosts;
let score = 0;
let highScore = Number(localStorage.getItem('pacman-high-score') || 0);
let lives = 3;
let level = 1;
let gameState = 'ready';
let lastTime = 0;
let powerUntil = 0;
let invincibleUntil = 0;
let ghostBonus = 200;
let deathUntil = 0;
let levelClearUntil = 0;
let mouthTime = 0;
let celebrationSeed = Array.from({ length: 34 }, (_, index) => ({ x: (index * 73) % (COLS * TILE), y: (index * 41) % (ROWS * TILE), speed: 18 + index % 9, color: ['#ffe02f', '#ef364b', '#41dce8', '#ff91c8'][index % 4] }));

function key(x, y) { return `${x},${y}`; }
function clonePosition(position) { return { x: position.x, y: position.y }; }
function tileOpen(x, y) { if (y < 0 || y >= ROWS) return false; if (x < 0 || x >= COLS) return true; return maze[y][x] !== '#'; }
function distance(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
function pathDistance(start, target) {
    const targetCell = { x: Math.max(0, Math.min(COLS - 1, Math.round(target.x))), y: Math.max(0, Math.min(ROWS - 1, Math.round(target.y))) };
    const queue = [{ x: Math.round(start.x), y: Math.round(start.y), distance: 0 }];
    const visited = new Set([key(queue[0].x, queue[0].y)]);
    while (queue.length) {
        const current = queue.shift();
        if (current.x === targetCell.x && current.y === targetCell.y) return current.distance;
        Object.values(DIRECTIONS).forEach((vector) => {
            let x = current.x + vector.x;
            const y = current.y + vector.y;
            if (x < 0) x = COLS - 1;
            if (x >= COLS) x = 0;
            const cellKey = key(x, y);
            if (!tileOpen(x, y) || visited.has(cellKey)) return;
            visited.add(cellKey);
            queue.push({ x, y, distance: current.distance + 1 });
        });
    }
    return Number.MAX_SAFE_INTEGER;
}
function directionToTarget(actor, target, legalDirections) {
    const scoredDirections = legalDirections.map((direction) => ({ direction, distance: pathDistance(nextPosition(actor, direction), target) }));
    scoredDirections.sort((first, second) => first.distance - second.distance);
    return scoredDirections[0]?.direction;
}
function addScore(value) { score += value; if (score > highScore) highScore = score; scoreElement.textContent = String(score).padStart(5, '0'); highScoreElement.textContent = String(highScore).padStart(5, '0'); localStorage.setItem('pacman-high-score', highScore); scoreElement.classList.remove('score-pop'); void scoreElement.offsetWidth; scoreElement.classList.add('score-pop'); }
function setOverlay(kicker, title, hint = '') { overlayKicker.textContent = kicker; overlayTitle.textContent = title; overlayHint.textContent = hint; overlay.classList.remove('hidden'); }
function hideOverlay() { overlay.classList.add('hidden'); }
function createDots() {
    dots = new Map();
    const start = { x: 10, y: 19 };
    const reachable = new Set([key(start.x, start.y)]);
    const queue = [start];
    while (queue.length) {
        const current = queue.shift();
        Object.values(DIRECTIONS).forEach((vector) => {
            let x = current.x + vector.x;
            const y = current.y + vector.y;
            if (x < 0) x = COLS - 1;
            if (x >= COLS) x = 0;
            const positionKey = key(x, y);
            if (y < 0 || y >= ROWS || maze[y][x] === '#' || reachable.has(positionKey)) return;
            reachable.add(positionKey);
            queue.push({ x, y });
        });
    }
    reachable.forEach((positionKey) => {
        const [x, y] = positionKey.split(',').map(Number);
        if (maze[y][x] === '.') dots.set(positionKey, 'dot');
    });
    [key(1, 1), key(COLS - 2, 1), key(1, ROWS - 2), key(COLS - 2, ROWS - 2)].forEach((pellet) => {
        const [x, y] = pellet.split(',').map(Number);
        if (reachable.has(pellet) && maze[y][x] === '.') dots.set(pellet, 'power');
    });
}
function resetActors() { player = { x: 10, y: 19, direction: 'left', nextDirection: 'left', target: null }; invincibleUntil = 0; resetGhosts(); }
function resetGhosts() { const releaseBase = performance.now(); ghosts = ghostDefinitions.map((definition, index) => ({ ...definition, x: definition.start.x, y: definition.start.y, direction: index % 2 ? 'left' : 'right', state: 'normal', released: index === 0, releaseAt: releaseBase + index * 850, target: null })); }
function renderLives() { livesCountElement.textContent = lives; livesElement.innerHTML = ''; for (let index = 0; index < lives; index += 1) { const life = document.createElement('i'); life.setAttribute('aria-hidden', 'true'); livesElement.append(life); } }
function resetGame() { score = 0; lives = 3; level = previewLevel >= 1 && previewLevel <= MAX_LEVEL ? previewLevel : 1; powerUntil = 0; gameState = 'ready'; maze = createConnectedMaze(level); scoreElement.textContent = '00000'; levelElement.textContent = `LEVEL ${level} / ${MAX_LEVEL}`; createDots(); resetActors(); renderLives(); setOverlay('READY!', 'PRESS AN ARROW KEY', '점과 파워 펠릿을 모두 먹으세요'); }

function getActorCell(actor) { return { x: Math.round(actor.x), y: Math.round(actor.y) }; }
function nextPosition(actor, direction) { const cell = getActorCell(actor); const vector = DIRECTIONS[direction]; let x = cell.x + vector.x; const y = cell.y + vector.y; if (x < 0) x = COLS - 1; if (x >= COLS) x = 0; return { x, y }; }
function canMove(actor, direction) { const next = nextPosition(actor, direction); return tileOpen(next.x, next.y); }
function isAtCenter(actor) { const cell = getActorCell(actor); return Math.abs(actor.x - cell.x) < CENTER_EPSILON && Math.abs(actor.y - cell.y) < CENTER_EPSILON; }
function snapToCenter(actor) { const cell = getActorCell(actor); actor.x = cell.x; actor.y = cell.y; return cell; }
function moveActor(actor, distanceToMove) {
    const visitedCells = [];
    let remaining = distanceToMove;
    while (remaining > 0) {
        if (!actor.target || isAtCenter(actor)) {
            const cell = snapToCenter(actor);
            if (canMove(actor, actor.nextDirection)) actor.direction = actor.nextDirection;
            if (!canMove(actor, actor.direction)) { actor.target = null; return; }
            actor.target = nextPosition({ ...actor, x: cell.x, y: cell.y }, actor.direction);
            if (Math.abs(actor.target.x - actor.x) > 1) {
                actor.x = actor.target.x;
                actor.target = null;
                visitedCells.push({ x: actor.x, y: actor.y });
                continue;
            }
        }

        const distanceToTarget = Math.hypot(actor.target.x - actor.x, actor.target.y - actor.y);
        const step = Math.min(remaining, distanceToTarget);
        const ratio = distanceToTarget ? step / distanceToTarget : 1;
        actor.x += (actor.target.x - actor.x) * ratio;
        actor.y += (actor.target.y - actor.y) * ratio;
        remaining -= step;
        if (step >= distanceToTarget - CENTER_EPSILON) {
            actor.x = actor.target.x;
            actor.y = actor.target.y;
            visitedCells.push({ x: actor.target.x, y: actor.target.y });
            actor.target = null;
        }
        if (step === 0) break;
    }
    return visitedCells;
}
function setDirection(direction) {
    player.nextDirection = direction;
    if (isAtCenter(player) && canMove(player, direction)) {
        player.target = null;
        player.direction = direction;
    }
    if (gameState === 'ready') { invincibleUntil = performance.now() + 2000; gameState = 'playing'; hideOverlay(); }
}
function eatDot(visitedCells = []) { const cellsToCheck = [...visitedCells]; if (isAtCenter(player)) cellsToCheck.push(getActorCell(player)); const checked = new Set(); cellsToCheck.forEach((cell) => { const dotKey = key(cell.x, cell.y); if (checked.has(dotKey)) return; checked.add(dotKey); const item = dots.get(dotKey); if (!item) return; dots.delete(dotKey); addScore(item === 'power' ? 50 : 10); if (item === 'power') activatePower(); }); if (!dots.size && gameState === 'playing') { gameState = 'level-clear'; levelClearUntil = performance.now() + 1800; setOverlay('LEVEL CLEAR', `LEVEL ${level}`, '다음 미로를 준비하세요'); } }
function activatePower() { powerUntil = performance.now() + Math.max(3500, POWER_TIME - (level - 1) * 500); ghostBonus = 200; ghosts.forEach((ghost) => { if (ghost.state !== 'eaten') { ghost.state = 'frightened'; ghost.direction = opposite(ghost.direction); } }); statusElement.textContent = 'POWER MODE · 유령이 겁먹었어요!'; }
function opposite(direction) { return { up: 'down', down: 'up', left: 'right', right: 'left' }[direction]; }
function targetForGhost(ghost) { if (ghost.state === 'eaten') return ghost.start; if (ghost.state === 'scatter') return ghost.corner; if (ghost.name === 'Blinky') return player; if (ghost.name === 'Pinky') { const vector = DIRECTIONS[player.direction]; return { x: player.x + vector.x * 4, y: player.y + vector.y * 4 }; } if (ghost.name === 'Inky') { const blinky = ghosts[0]; return { x: player.x * 2 - blinky.x, y: player.y * 2 - blinky.y }; } if (distance(ghost, player) < 7) return ghost.corner; return player; }
function chooseGhostDirection(ghost, now) { const options = Object.keys(DIRECTIONS).filter((direction) => canMove(ghost, direction)); const legal = options.length > 1 ? options.filter((direction) => direction !== opposite(ghost.direction)) : options; if (!legal.length) return; if (ghost.state === 'frightened') { legal.sort((a, b) => pathDistance(nextPosition(ghost, b), player) - pathDistance(nextPosition(ghost, a), player)); ghost.nextDirection = legal[0]; return; } if (ghost.state === 'eaten') { ghost.nextDirection = directionToTarget(ghost, ghost.start, legal) || legal[0]; return; } const mode = Math.floor(now / 6000) % 4 === 0 ? 'scatter' : 'chase'; ghost.state = mode; const target = targetForGhost(ghost); ghost.nextDirection = directionToTarget(ghost, target, legal) || legal[0]; }
function moveGhosts(now, elapsed) { ghosts.forEach((ghost) => { if (ghost.state === 'house') { if (now >= ghost.houseUntil) { ghost.state = 'normal'; ghost.released = true; ghost.target = null; } else return; } if (!ghost.released && ghost.state !== 'eaten' && now >= ghost.releaseAt) ghost.released = true; if (!ghost.released && ghost.state !== 'eaten') return; chooseGhostDirection(ghost, now); const speed = ghost.state === 'eaten' ? EATEN_SPEED : ghost.state === 'frightened' ? FRIGHTENED_SPEED : GHOST_SPEED + Math.min(level - 1, 5) * .12; moveActor(ghost, speed * elapsed / 1000); if (ghost.state === 'eaten' && distance(ghost, ghost.start) < .2) { ghost.x = ghost.start.x; ghost.y = ghost.start.y; ghost.target = null; ghost.state = 'house'; ghost.released = false; ghost.houseUntil = now + 1200; } }); }
function checkCollisions() { if (performance.now() < invincibleUntil) return; ghosts.forEach((ghost) => { if (!ghost.released || distance(ghost, player) > .58) return; if (ghost.state === 'frightened') { ghost.state = 'eaten'; addScore(ghostBonus); statusElement.textContent = `${ghost.name}를 잡았어요! +${ghostBonus}`; ghostBonus *= 2; } else if (ghost.state !== 'eaten') loseLife(); }); }
function loseLife() { if (gameState === 'dying') return; lives -= 1; renderLives(); gameState = 'dying'; deathUntil = performance.now() + 1300; setOverlay('OH NO!', lives ? 'ONE LIFE LOST' : 'GAME OVER', lives ? '현재 위치에서 다시 시작합니다' : '새 게임 버튼으로 다시 도전하세요'); }
function advanceLevel() {
    if (level >= MAX_LEVEL) {
        gameState = 'game-clear';
        setOverlay('GAME CLEAR!', 'CONGRATULATIONS!', '2개 스테이지를 모두 클리어했습니다 · 새 게임으로 다시 도전하세요');
        statusElement.textContent = '축하합니다! 2개 스테이지를 모두 클리어했습니다.';
        return;
    }
    level += 1;
    lives += 1;
    maze = createConnectedMaze(level);
    createDots();
    resetActors();
    renderLives();
    levelElement.textContent = `LEVEL ${level} / ${MAX_LEVEL}`;
    statusElement.textContent = '스테이지 클리어 보너스 목숨 +1';
    gameState = 'ready';
    setOverlay('LEVEL CLEAR', `LEVEL ${level}`, '보너스 목숨 +1 · 새로운 미로 · 방향키를 눌러 시작하세요');
}
function update(now) { if (gameState === 'dying' && now >= deathUntil) { if (lives) { resetGhosts(); invincibleUntil = now + 2000; powerUntil = 0; ghostBonus = 200; gameState = 'playing'; hideOverlay(); } else gameState = 'game-over'; } if (gameState === 'level-clear' && now >= levelClearUntil) advanceLevel(); if (powerUntil && now >= powerUntil) { powerUntil = 0; ghosts.forEach((ghost) => { if (ghost.state === 'frightened') ghost.state = 'normal'; }); statusElement.textContent = '파워 모드가 끝났습니다.'; } }
function tick(now) { if (!lastTime) lastTime = now; const elapsed = Math.min(now - lastTime, 100); lastTime = now; mouthTime += elapsed; update(now); if (gameState === 'playing') { const visitedCells = moveActor(player, PLAYER_SPEED * elapsed / 1000); eatDot(visitedCells); moveGhosts(now, elapsed); checkCollisions(); } draw(now); requestAnimationFrame(tick); }

function drawCelebration(now) { context.save(); context.globalAlpha = .92; celebrationSeed.forEach((piece, index) => { const y = (piece.y + now / piece.speed) % canvas.height; const x = piece.x + Math.sin(now / 280 + index) * 13; context.fillStyle = piece.color; context.save(); context.translate(x, y); context.rotate(now / 280 + index); context.fillRect(-3, -3, 7, 7); context.restore(); }); context.fillStyle = '#ffe02f'; context.font = 'bold 28px monospace'; context.textAlign = 'center'; context.fillText('★  ★  ★', canvas.width / 2, canvas.height / 2 + 104); context.restore(); }
function draw(now) { context.fillStyle = '#000'; context.fillRect(0, 0, canvas.width, canvas.height); context.save(); context.translate(0.5, 0.5); maze.forEach((row, y) => row.forEach((tile, x) => { if (tile === '#') { context.fillStyle = '#07134e'; context.fillRect(x * TILE, y * TILE, TILE, TILE); context.strokeStyle = '#2868f4'; context.lineWidth = 2; context.strokeRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4); } })); dots.forEach((item, position) => { const [x, y] = position.split(',').map(Number); context.fillStyle = item === 'power' ? '#fff4a0' : '#fff'; const radius = item === 'power' ? (Math.sin(now / 130) > 0 ? 6 : 3) : 2; context.beginPath(); context.arc(x * TILE + TILE / 2, y * TILE + TILE / 2, radius, 0, Math.PI * 2); context.fill(); }); drawGhostHouse(); drawPlayer(); ghosts.forEach((ghost) => drawGhost(ghost, now)); if (gameState === 'game-clear') drawCelebration(now); context.restore(); }
function drawGhostHouse() { const x = 9 * TILE; const y = 10 * TILE; context.strokeStyle = '#e86c9c'; context.lineWidth = 2; context.strokeRect(x, y, TILE * 3, TILE * 3); context.beginPath(); context.moveTo(x + TILE, y); context.lineTo(x + TILE * 2, y); context.stroke(); }
function drawPlayer() { const x = player.x * TILE + TILE / 2; const y = player.y * TILE + TILE / 2; const directionAngles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }; const opening = Math.abs(Math.sin(mouthTime / 90)) * .32; if (performance.now() < invincibleUntil && Math.floor(performance.now() / 120) % 2 === 0) return; context.fillStyle = '#ffe02f'; context.beginPath(); context.moveTo(x, y); context.arc(x, y, TILE * .44, directionAngles[player.direction] + opening, directionAngles[player.direction] - opening + Math.PI * 2); context.closePath(); context.fill(); }
function drawGhost(ghost, now) { const x = ghost.x * TILE + TILE / 2; const y = ghost.y * TILE + TILE / 2; if (ghost.state === 'eaten') { drawEyes(x, y, ghost.direction); return; } const frightened = ghost.state === 'frightened'; const color = frightened ? (powerUntil - now < 1800 && Math.floor(now / 180) % 2 ? '#fff' : '#1747b9') : ghost.color; context.fillStyle = color; context.beginPath(); context.arc(x, y - 1, TILE * .4, Math.PI, 0); context.lineTo(x + TILE * .4, y + TILE * .4); for (let index = 0; index < 3; index += 1) { context.lineTo(x + TILE * (.27 - index * .27), y + TILE * .27); context.lineTo(x + TILE * (.14 - index * .27), y + TILE * .4); } context.lineTo(x - TILE * .4, y + TILE * .4); context.closePath(); context.fill(); if (frightened) { context.fillStyle = '#fff'; context.font = 'bold 13px monospace'; context.textAlign = 'center'; context.fillText('•ᴗ•', x, y + 4); } else drawEyes(x, y - 1, ghost.direction); }
function drawEyes(x, y, direction) { const vector = DIRECTIONS[direction]; context.fillStyle = '#fff'; context.beginPath(); context.ellipse(x - 5, y - 2, 4, 5, 0, 0, Math.PI * 2); context.ellipse(x + 5, y - 2, 4, 5, 0, 0, Math.PI * 2); context.fill(); context.fillStyle = '#15215d'; context.beginPath(); context.arc(x - 5 + vector.x * 2, y - 2 + vector.y * 2, 2, 0, Math.PI * 2); context.arc(x + 5 + vector.x * 2, y - 2 + vector.y * 2, 2, 0, Math.PI * 2); context.fill(); }

document.addEventListener('keydown', (event) => { const direction = DIRECTION_KEYS[event.key]; if (direction) { event.preventDefault(); setDirection(direction); } if (event.key.toLowerCase() === 'p' && (gameState === 'playing' || gameState === 'paused')) togglePause(); });
function togglePause() { if (gameState === 'playing') { gameState = 'paused'; setOverlay('PAUSED', 'PRESS P TO RESUME', ''); } else if (gameState === 'paused') { gameState = 'playing'; hideOverlay(); } }
pauseButton.addEventListener('click', togglePause); newGameButton.addEventListener('click', resetGame); document.addEventListener('visibilitychange', () => { if (document.hidden && gameState === 'playing') togglePause(); });
resetGame(); requestAnimationFrame(tick);