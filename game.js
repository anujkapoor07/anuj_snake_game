// Nokia Snake Game
// Classic Nokia 3310 Snake implementation with menu system

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menuCanvas = document.getElementById('menuCanvas');
const menuCtx = menuCanvas.getContext('2d');

const scoreElement = document.getElementById('score');
const finalScoreElement = document.getElementById('final-score');
const menuScreen = document.getElementById('menu-screen');
const gameOverScreen = document.getElementById('game-over');
const highScoreElement = document.getElementById('high-score');
const difficultyDisplay = document.getElementById('difficulty-display');
const newHighScoreElement = document.getElementById('new-high-score');

// Nokia LCD colors
const COLORS = {
    background: '#8bac0f',
    snake: '#0f380f',
    food: '#0f380f',
    grid: '#7aa00d'
};

// Game settings
const BLOCK_SIZE = 8;
const GRID_WIDTH = Math.floor(canvas.width / BLOCK_SIZE);
const GRID_HEIGHT = Math.floor(canvas.height / BLOCK_SIZE);

// Game state
let snake = [];
let food = { x: 0, y: 0 };
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let score = 0;
let gameRunning = false;
let gameLoop = null;
let gameSpeed = 150;

// Menu state
let menuState = 'menu'; // 'menu', 'playing', 'gameover'
let selectedMenuItem = 0;
let difficulty = 5; // 1-9, affects starting speed
let highScore = 0;

// Menu animation
let menuSnake = [];
let menuAnimationFrame = null;
let menuSnakeDirection = 1;

// Difficulty speed mapping (1=slowest, 9=fastest)
const DIFFICULTY_SPEEDS = {
    1: 250,
    2: 220,
    3: 190,
    4: 170,
    5: 150,
    6: 130,
    7: 110,
    8: 90,
    9: 70
};

// Load high score from localStorage
function loadHighScore() {
    const saved = localStorage.getItem('nokiaSnakeHighScore');
    if (saved) {
        highScore = parseInt(saved, 10);
        highScoreElement.textContent = highScore;
    }
}

// Save high score to localStorage
function saveHighScore() {
    localStorage.setItem('nokiaSnakeHighScore', highScore.toString());
    highScoreElement.textContent = highScore;
}

// Initialize menu snake animation
function initMenuSnake() {
    menuSnake = [];
    const startY = 3;
    for (let i = 0; i < 8; i++) {
        menuSnake.push({ x: 10 - i, y: startY });
    }
    menuSnakeDirection = 1;
}

// Animate menu snake
function animateMenuSnake() {
    if (menuState !== 'menu') return;

    // Clear menu canvas
    menuCtx.fillStyle = COLORS.background;
    menuCtx.fillRect(0, 0, menuCanvas.width, menuCanvas.height);

    // Move snake
    const head = { ...menuSnake[0] };
    head.x += menuSnakeDirection;

    // Bounce off walls
    if (head.x >= 19 || head.x <= 1) {
        menuSnakeDirection *= -1;
        head.x += menuSnakeDirection * 2;
    }

    menuSnake.unshift(head);
    menuSnake.pop();

    // Draw snake
    menuCtx.fillStyle = COLORS.snake;
    menuSnake.forEach((segment, i) => {
        menuCtx.fillRect(
            segment.x * BLOCK_SIZE,
            segment.y * BLOCK_SIZE,
            BLOCK_SIZE - 1,
            BLOCK_SIZE - 1
        );
    });

    // Draw some food dots for decoration
    menuCtx.fillRect(3 * BLOCK_SIZE, 2 * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
    menuCtx.fillRect(17 * BLOCK_SIZE, 4 * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE - 1);

    menuAnimationFrame = requestAnimationFrame(() => {
        setTimeout(animateMenuSnake, 100);
    });
}

// Show menu
function showMenu() {
    menuState = 'menu';
    menuScreen.classList.remove('hidden');
    gameOverScreen.classList.add('hidden');
    selectedMenuItem = 0;
    updateMenuSelection();
    initMenuSnake();
    animateMenuSnake();

    // Clear game canvas
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Update menu selection display
function updateMenuSelection() {
    const items = document.querySelectorAll('.menu-item[data-action]');
    items.forEach((item, index) => {
        if (index === selectedMenuItem) {
            item.classList.add('selected');
        } else {
            item.classList.remove('selected');
        }
    });
    difficultyDisplay.textContent = difficulty;
}

// Handle menu input
function handleMenuInput(key) {
    const menuItems = document.querySelectorAll('.menu-item[data-action]');
    const maxIndex = menuItems.length - 1;

    switch (key) {
        case 'up':
            selectedMenuItem = Math.max(0, selectedMenuItem - 1);
            updateMenuSelection();
            break;
        case 'down':
            selectedMenuItem = Math.min(maxIndex, selectedMenuItem + 1);
            updateMenuSelection();
            break;
        case 'left':
            if (selectedMenuItem === 1) { // Difficulty
                difficulty = Math.max(1, difficulty - 1);
                updateMenuSelection();
            }
            break;
        case 'right':
            if (selectedMenuItem === 1) { // Difficulty
                difficulty = Math.min(9, difficulty + 1);
                updateMenuSelection();
            }
            break;
        case 'select':
            const action = menuItems[selectedMenuItem].dataset.action;
            if (action === 'start') {
                startGame();
            } else if (action === 'difficulty') {
                // Cycle difficulty on select
                difficulty = difficulty >= 9 ? 1 : difficulty + 1;
                updateMenuSelection();
            }
            break;
    }
}

// Initialize the game
function init() {
    const startX = Math.floor(GRID_WIDTH / 2);
    const startY = Math.floor(GRID_HEIGHT / 2);

    snake = [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
    ];

    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    scoreElement.textContent = score;

    spawnFood();
    draw();
}

// Spawn food
function spawnFood() {
    let validPosition = false;

    while (!validPosition) {
        food.x = Math.floor(Math.random() * GRID_WIDTH);
        food.y = Math.floor(Math.random() * GRID_HEIGHT);

        validPosition = !snake.some(segment =>
            segment.x === food.x && segment.y === food.y
        );
    }
}

// Draw game
function draw() {
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = COLORS.snake;
    snake.forEach((segment) => {
        ctx.fillRect(
            segment.x * BLOCK_SIZE,
            segment.y * BLOCK_SIZE,
            BLOCK_SIZE - 1,
            BLOCK_SIZE - 1
        );
    });

    ctx.fillStyle = COLORS.food;
    ctx.fillRect(
        food.x * BLOCK_SIZE,
        food.y * BLOCK_SIZE,
        BLOCK_SIZE - 1,
        BLOCK_SIZE - 1
    );
}

// Update game state
function update() {
    direction = { ...nextDirection };

    const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    // Wall wrap
    if (head.x < 0) head.x = GRID_WIDTH - 1;
    if (head.x >= GRID_WIDTH) head.x = 0;
    if (head.y < 0) head.y = GRID_HEIGHT - 1;
    if (head.y >= GRID_HEIGHT) head.y = 0;

    // Self collision
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreElement.textContent = score;
        spawnFood();

        // Speed up every 50 points
        if (score % 50 === 0 && gameSpeed > 50) {
            gameSpeed -= 5;
            clearInterval(gameLoop);
            gameLoop = setInterval(gameStep, gameSpeed);
        }
    } else {
        snake.pop();
    }
}

// Game step
function gameStep() {
    update();
    draw();
}

// Start the game
function startGame() {
    if (gameRunning) return;

    // Stop menu animation
    if (menuAnimationFrame) {
        cancelAnimationFrame(menuAnimationFrame);
    }

    init();
    gameRunning = true;
    menuState = 'playing';
    gameSpeed = DIFFICULTY_SPEEDS[difficulty];
    menuScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');

    document.body.focus();

    gameLoop = setInterval(gameStep, gameSpeed);
}

// Game over
function gameOver() {
    gameRunning = false;
    menuState = 'gameover';
    clearInterval(gameLoop);

    finalScoreElement.textContent = score;

    // Check for new high score
    if (score > highScore) {
        highScore = score;
        saveHighScore();
        newHighScoreElement.classList.remove('hidden');
    } else {
        newHighScoreElement.classList.add('hidden');
    }

    gameOverScreen.classList.remove('hidden');
}

// Handle keyboard input
function handleKeydown(e) {
    if (menuState === 'menu') {
        switch (e.code) {
            case 'ArrowUp':
            case 'KeyW':
                e.preventDefault();
                handleMenuInput('up');
                break;
            case 'ArrowDown':
            case 'KeyS':
                e.preventDefault();
                handleMenuInput('down');
                break;
            case 'ArrowLeft':
            case 'KeyA':
                e.preventDefault();
                handleMenuInput('left');
                break;
            case 'ArrowRight':
            case 'KeyD':
                e.preventDefault();
                handleMenuInput('right');
                break;
            case 'Space':
            case 'Enter':
                e.preventDefault();
                handleMenuInput('select');
                break;
        }
        return;
    }

    if (menuState === 'gameover') {
        if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            showMenu();
        }
        return;
    }

    // Game controls
    if (!gameRunning) return;

    switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
            e.preventDefault();
            if (direction.y !== 1) {
                nextDirection = { x: 0, y: -1 };
            }
            break;
        case 'ArrowDown':
        case 'KeyS':
            e.preventDefault();
            if (direction.y !== -1) {
                nextDirection = { x: 0, y: 1 };
            }
            break;
        case 'ArrowLeft':
        case 'KeyA':
            e.preventDefault();
            if (direction.x !== 1) {
                nextDirection = { x: -1, y: 0 };
            }
            break;
        case 'ArrowRight':
        case 'KeyD':
            e.preventDefault();
            if (direction.x !== -1) {
                nextDirection = { x: 1, y: 0 };
            }
            break;
    }
}

// Handle D-pad clicks
function handleDpadClick(dir) {
    if (menuState === 'menu') {
        handleMenuInput(dir === 'up' ? 'up' : dir === 'down' ? 'down' : dir === 'left' ? 'left' : 'right');
        return;
    }

    if (!gameRunning) return;

    switch (dir) {
        case 'up':
            if (direction.y !== 1) nextDirection = { x: 0, y: -1 };
            break;
        case 'down':
            if (direction.y !== -1) nextDirection = { x: 0, y: 1 };
            break;
        case 'left':
            if (direction.x !== 1) nextDirection = { x: -1, y: 0 };
            break;
        case 'right':
            if (direction.x !== -1) nextDirection = { x: 1, y: 0 };
            break;
    }
}

// Event listeners
document.addEventListener('keydown', handleKeydown);

// D-pad buttons
document.querySelectorAll('.dpad-btn[data-dir]').forEach(btn => {
    btn.addEventListener('click', (e) => {
        handleDpadClick(btn.dataset.dir);
        e.target.blur();
    });

    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        handleDpadClick(btn.dataset.dir);
    });
});

// Center button acts as select
document.querySelector('.dpad-btn.center').addEventListener('click', (e) => {
    if (menuState === 'menu') {
        handleMenuInput('select');
    } else if (menuState === 'gameover') {
        showMenu();
    }
    e.target.blur();
});

// Start button
document.getElementById('start-btn').addEventListener('click', (e) => {
    if (menuState === 'menu') {
        handleMenuInput('select');
    } else if (menuState === 'gameover') {
        showMenu();
    }
    e.target.blur();
});

document.getElementById('start-btn').addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (menuState === 'menu') {
        handleMenuInput('select');
    } else if (menuState === 'gameover') {
        showMenu();
    }
});

// Menu item clicks
document.querySelectorAll('.menu-item[data-action]').forEach((item, index) => {
    item.addEventListener('click', () => {
        selectedMenuItem = index;
        updateMenuSelection();
        handleMenuInput('select');
    });
});

// Auto-focus
window.addEventListener('load', () => {
    document.body.setAttribute('tabindex', '-1');
    document.body.focus();
    loadHighScore();
    showMenu();
});

// Click anywhere on phone to regain focus
document.querySelector('.nokia-phone').addEventListener('click', () => {
    document.body.focus();
});
