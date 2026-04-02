const PongGame = {
    name: 'PONG',
    canvas: null,
    ctx: null,
    score: 0,
    playerScore: 0,
    aiScore: 0,
    gameOver: false,
    gameLoop: null,
    winScore: 7,
    keys: {},

    player: { x: 20, y: 0, width: 12, height: 70, speed: 5 },
    ai: { x: 0, y: 0, width: 12, height: 70, speed: 3.5 },
    ball: { x: 0, y: 0, dx: 4, dy: 3, radius: 6, speed: 4 },

    init(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        canvas.width = 600;
        canvas.height = 400;
    },

    reset() {
        this.playerScore = 0;
        this.aiScore = 0;
        this.score = 0;
        this.gameOver = false;
        this.keys = {};
        this.ai.x = this.canvas.width - 32;
        this.player.y = (this.canvas.height - this.player.height) / 2;
        this.ai.y = (this.canvas.height - this.ai.height) / 2;
        this.resetBall();
    },

    resetBall() {
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.canvas.height / 2;
        this.ball.speed = 4;
        const angle = (Math.random() - 0.5) * Math.PI / 3;
        const dir = Math.random() > 0.5 ? 1 : -1;
        this.ball.dx = this.ball.speed * dir * Math.cos(angle);
        this.ball.dy = this.ball.speed * Math.sin(angle);
    },

    start() {
        this.reset();
        updateScore(this.score);
        const loop = () => {
            if (this.gameOver) return;
            this.update();
            this.draw();
            this.gameLoop = requestAnimationFrame(loop);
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
        if (['w', 's', 'W', 'S', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
    },

    update() {
        // Player movement
        if (this.keys['w'] || this.keys['W'] || this.keys['ArrowUp']) this.player.y -= this.player.speed;
        if (this.keys['s'] || this.keys['S'] || this.keys['ArrowDown']) this.player.y += this.player.speed;
        this.player.y = Math.max(0, Math.min(this.canvas.height - this.player.height, this.player.y));

        // AI movement
        const aiCenter = this.ai.y + this.ai.height / 2;
        const diff = this.ball.y - aiCenter;
        if (Math.abs(diff) > 10) {
            this.ai.y += Math.sign(diff) * this.ai.speed;
        }
        this.ai.y = Math.max(0, Math.min(this.canvas.height - this.ai.height, this.ai.y));

        // Ball movement
        this.ball.x += this.ball.dx;
        this.ball.y += this.ball.dy;

        // Top/bottom walls
        if (this.ball.y - this.ball.radius <= 0 || this.ball.y + this.ball.radius >= this.canvas.height) {
            this.ball.dy = -this.ball.dy;
        }

        // Paddle collisions
        const paddles = [this.player, this.ai];
        for (const paddle of paddles) {
            if (this.ball.x + this.ball.radius > paddle.x &&
                this.ball.x - this.ball.radius < paddle.x + paddle.width &&
                this.ball.y > paddle.y &&
                this.ball.y < paddle.y + paddle.height) {
                this.ball.dx = -this.ball.dx;
                this.ball.speed += 0.15;
                const hitPos = (this.ball.y - paddle.y) / paddle.height - 0.5;
                this.ball.dy = hitPos * this.ball.speed * 1.5;
                this.ball.x = paddle === this.player ?
                    paddle.x + paddle.width + this.ball.radius :
                    paddle.x - this.ball.radius;
            }
        }

        // Scoring
        if (this.ball.x < 0) {
            this.aiScore++;
            this.score = this.playerScore;
            updateScore(this.score);
            if (this.aiScore >= this.winScore) return this.end(false);
            this.resetBall();
        }
        if (this.ball.x > this.canvas.width) {
            this.playerScore++;
            this.score = this.playerScore;
            updateScore(this.score);
            if (this.playerScore >= this.winScore) return this.end(true);
            this.resetBall();
        }
    },

    draw() {
        const ctx = this.ctx;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Center line
        ctx.setLineDash([8, 8]);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.canvas.width / 2, 0);
        ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;

        // Scores
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.font = '48px "Press Start 2P"';
        ctx.textAlign = 'center';
        ctx.fillText(this.playerScore, this.canvas.width / 4, 60);
        ctx.fillText(this.aiScore, this.canvas.width * 3 / 4, 60);
        ctx.textAlign = 'left';

        // Paddles
        ctx.fillStyle = '#00d4ff';
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 10;
        ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);

        ctx.fillStyle = '#ff00e5';
        ctx.shadowColor = '#ff00e5';
        ctx.fillRect(this.ai.x, this.ai.y, this.ai.width, this.ai.height);
        ctx.shadowBlur = 0;

        // Ball
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    },

    end(won) {
        this.gameOver = true;
        this.stop();
        showGameOver(this.playerScore, won ? 'YOU WIN!' : 'AI WINS!');
    },

    drawPreview(canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, 200, 150);

        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.moveTo(100, 0);
        ctx.lineTo(100, 150);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#00d4ff';
        ctx.fillRect(15, 45, 8, 45);

        ctx.fillStyle = '#ff00e5';
        ctx.fillRect(177, 55, 8, 45);

        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(100, 75, 5, 0, Math.PI * 2);
        ctx.fill();
    }
};
