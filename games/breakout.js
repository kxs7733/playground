const BreakoutGame = {
    name: 'BREAKOUT',
    canvas: null,
    ctx: null,
    score: 0,
    lives: 3,
    gameOver: false,
    gameLoop: null,
    paddle: { x: 0, y: 0, width: 80, height: 12, speed: 7 },
    ball: { x: 0, y: 0, dx: 4, dy: -4, radius: 6 },
    bricks: [],
    brickRows: 5,
    brickCols: 10,
    brickWidth: 0,
    brickHeight: 20,
    brickPadding: 4,
    brickTop: 40,
    keys: {},

    init(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        canvas.width = 600;
        canvas.height = 400;
    },

    reset() {
        this.score = 0;
        this.lives = 3;
        this.gameOver = false;
        this.keys = {};

        this.brickWidth = (this.canvas.width - this.brickPadding * (this.brickCols + 1)) / this.brickCols;

        this.bricks = [];
        const colors = ['#ff0040', '#ff6600', '#ffe600', '#39ff14', '#00d4ff'];
        for (let r = 0; r < this.brickRows; r++) {
            for (let c = 0; c < this.brickCols; c++) {
                this.bricks.push({
                    x: this.brickPadding + c * (this.brickWidth + this.brickPadding),
                    y: this.brickTop + r * (this.brickHeight + this.brickPadding),
                    width: this.brickWidth,
                    height: this.brickHeight,
                    color: colors[r],
                    alive: true
                });
            }
        }

        this.resetBall();
    },

    resetBall() {
        this.paddle.x = (this.canvas.width - this.paddle.width) / 2;
        this.paddle.y = this.canvas.height - 30;
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.paddle.y - this.ball.radius - 2;
        this.ball.dx = 4 * (Math.random() > 0.5 ? 1 : -1);
        this.ball.dy = -4;
    },

    start() {
        this.reset();
        updateScore(this.score);
        const loop = () => {
            if (!this.gameOver) {
                this.update();
                this.draw();
                this.gameLoop = requestAnimationFrame(loop);
            }
        };
        this.gameLoop = requestAnimationFrame(loop);
    },

    stop() {
        if (this.gameLoop) cancelAnimationFrame(this.gameLoop);
        this.gameLoop = null;
    },

    handleKey(e) {
        if (e.type === 'keydown') this.keys[e.key] = true;
        if (e.type === 'keyup') this.keys[e.key] = false;
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    },

    update() {
        // Move paddle
        if (this.keys['ArrowLeft']) this.paddle.x -= this.paddle.speed;
        if (this.keys['ArrowRight']) this.paddle.x += this.paddle.speed;
        this.paddle.x = Math.max(0, Math.min(this.canvas.width - this.paddle.width, this.paddle.x));

        // Move ball
        this.ball.x += this.ball.dx;
        this.ball.y += this.ball.dy;

        // Wall collisions
        if (this.ball.x - this.ball.radius <= 0 || this.ball.x + this.ball.radius >= this.canvas.width) {
            this.ball.dx = -this.ball.dx;
        }
        if (this.ball.y - this.ball.radius <= 0) {
            this.ball.dy = -this.ball.dy;
        }

        // Paddle collision
        if (this.ball.dy > 0 &&
            this.ball.y + this.ball.radius >= this.paddle.y &&
            this.ball.y + this.ball.radius <= this.paddle.y + this.paddle.height + 4 &&
            this.ball.x >= this.paddle.x &&
            this.ball.x <= this.paddle.x + this.paddle.width) {
            const hitPos = (this.ball.x - this.paddle.x) / this.paddle.width;
            const angle = (hitPos - 0.5) * Math.PI * 0.7;
            const speed = Math.sqrt(this.ball.dx ** 2 + this.ball.dy ** 2);
            this.ball.dx = speed * Math.sin(angle);
            this.ball.dy = -speed * Math.cos(angle);
        }

        // Ball fell
        if (this.ball.y > this.canvas.height) {
            this.lives--;
            if (this.lives <= 0) {
                this.end();
                return;
            }
            this.resetBall();
        }

        // Brick collisions
        for (const brick of this.bricks) {
            if (!brick.alive) continue;
            if (this.ball.x + this.ball.radius > brick.x &&
                this.ball.x - this.ball.radius < brick.x + brick.width &&
                this.ball.y + this.ball.radius > brick.y &&
                this.ball.y - this.ball.radius < brick.y + brick.height) {
                brick.alive = false;
                this.ball.dy = -this.ball.dy;
                this.score += 10;
                updateScore(this.score);

                if (this.bricks.every(b => !b.alive)) {
                    this.end(true);
                    return;
                }
                break;
            }
        }
    },

    draw() {
        const ctx = this.ctx;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Bricks
        for (const brick of this.bricks) {
            if (!brick.alive) continue;
            ctx.fillStyle = brick.color;
            ctx.shadowColor = brick.color;
            ctx.shadowBlur = 6;
            ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
        }
        ctx.shadowBlur = 0;

        // Paddle
        ctx.fillStyle = '#00d4ff';
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 8;
        ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
        ctx.shadowBlur = 0;

        // Ball
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Lives
        ctx.fillStyle = '#ff0040';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText('LIVES: ' + this.lives, 10, this.canvas.height - 8);
    },

    end(won) {
        this.gameOver = true;
        this.stop();
        showGameOver(this.score, won ? 'YOU WIN!' : null);
    },

    drawPreview(canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, 200, 150);

        const colors = ['#ff0040', '#ff6600', '#ffe600', '#39ff14', '#00d4ff'];
        for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 8; c++) {
                ctx.fillStyle = colors[r];
                ctx.fillRect(8 + c * 24, 12 + r * 12, 20, 9);
            }
        }

        ctx.fillStyle = '#00d4ff';
        ctx.fillRect(75, 125, 50, 8);

        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(100, 115, 4, 0, Math.PI * 2);
        ctx.fill();
    }
};
