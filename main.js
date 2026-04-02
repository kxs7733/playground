// Game registry
const games = {
    snake: SnakeGame,
    breakout: BreakoutGame,
    tetris: TetrisGame,
    pong: PongGame,
    asteroids: AsteroidsGame,
    invaders: InvadersGame
};

let currentGame = null;
let keyHandler = null;
let keyUpHandler = null;

// DOM elements
const gallery = document.getElementById('gallery');
const gameContainer = document.getElementById('game-container');
const gameCanvas = document.getElementById('game-canvas');
const gameTitle = document.getElementById('game-title');
const scoreValue = document.getElementById('score-value');
const gameOverlay = document.getElementById('game-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const mainHeader = document.getElementById('main-header');

// Draw all previews on load
window.addEventListener('load', () => {
    for (const [id, game] of Object.entries(games)) {
        const previewCanvas = document.getElementById(`${id}-preview`);
        if (previewCanvas && game.drawPreview) {
            game.drawPreview(previewCanvas);
        }
    }
});

function launchGame(gameId) {
    const game = games[gameId];
    if (!game) return;

    currentGame = game;
    gallery.classList.add('hidden');
    mainHeader.style.display = 'none';
    document.querySelector('footer').style.display = 'none';
    gameContainer.classList.remove('hidden');
    gameOverlay.classList.add('hidden');
    gameTitle.textContent = game.name;

    game.init(gameCanvas);
    game.start();

    // Keyboard events
    keyHandler = (e) => game.handleKey({ ...e, type: 'keydown', preventDefault: () => e.preventDefault() });
    keyUpHandler = (e) => {
        if (game.handleKey) {
            game.handleKey({ ...e, type: 'keyup', preventDefault: () => e.preventDefault() });
        }
    };
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('keyup', keyUpHandler);
}

function exitGame() {
    if (currentGame) {
        currentGame.stop();
        currentGame = null;
    }
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    if (keyUpHandler) document.removeEventListener('keyup', keyUpHandler);

    gameContainer.classList.add('hidden');
    gallery.classList.remove('hidden');
    mainHeader.style.display = '';
    document.querySelector('footer').style.display = '';

    // Redraw previews
    for (const [id, game] of Object.entries(games)) {
        const previewCanvas = document.getElementById(`${id}-preview`);
        if (previewCanvas && game.drawPreview) {
            game.drawPreview(previewCanvas);
        }
    }
}

function restartGame() {
    if (!currentGame) return;
    gameOverlay.classList.add('hidden');
    currentGame.start();
}

function updateScore(score) {
    scoreValue.textContent = score;
}

function showGameOver(score, title) {
    overlayTitle.textContent = title || 'GAME OVER';
    overlayScore.textContent = 'SCORE: ' + score;
    gameOverlay.classList.remove('hidden');
}
