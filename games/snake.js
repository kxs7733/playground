const SnakeGame = {
    name: 'SNAKE',
    canvas: null,
    ctx: null,
    gridSize: 20,
    snake: [],
    food: null,
    direction: 'right',
    nextDirection: 'right',
    score: 0,
    speed: 120,
    gameLoop: null,
    gameOver: false,

    init(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        canvas.width = 600;
        canvas.height = 400;
        this.reset();
    },

    reset() {
        const startX = Math.floor(this.canvas.width / this.gridSize / 2);
        const startY = Math.floor(this.canvas.height / this.gridSize / 2);
        this.snake = [
            { x: startX, y: startY },
            { x: startX - 1, y: startY },
            { x: startX - 2, y: startY }
        ];
        this.direction = 'right';
        this.nextDirection = 'right';
        this.score = 0;
        this.gameOver = false;
        this.speed = 120;
        this.spawnFood();
    },

    spawnFood() {
        const cols = this.canvas.width / this.gridSize;
        const rows = this.canvas.height / this.gridSize;
        do {
            this.food = {
                x: Math.floor(Math.random() * cols),
                y: Math.floor(Math.random() * rows)
            };
        } while (this.snake.some(s => s.x === this.food.x && s.y === this.food.y));
    },

    start() {
        this.reset();
        updateScore(this.score);
        this.gameLoop = setInterval(() => this.update(), this.speed);
    },

    stop() {
        if (this.gameLoop) clearInterval(this.gameLoop);
        this.gameLoop = null;
    },

    handleKey(e) {
        const keyMap = {
            'ArrowUp': 'up', 'ArrowDown': 'down',
            'ArrowLeft': 'left', 'ArrowRight': 'right'
        };
        const dir = keyMap[e.key];
        if (!dir) return;
        e.preventDefault();
        const opposites = { up: 'down', down: 'up', left: 'right', right: 'left' };
        if (dir !== opposites[this.direction]) {
            this.nextDirection = dir;
        }
    },

    update() {
        if (this.gameOver) return;

        this.direction = this.nextDirection;
        const head = { ...this.snake[0] };
        switch (this.direction) {
            case 'up': head.y--; break;
            case 'down': head.y++; break;
            case 'left': head.x--; break;
            case 'right': head.x++; break;
        }

        const cols = this.canvas.width / this.gridSize;
        const rows = this.canvas.height / this.gridSize;

        if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows) {
            return this.end();
        }
        if (this.snake.some(s => s.x === head.x && s.y === head.y)) {
            return this.end();
        }

        this.snake.unshift(head);

        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            updateScore(this.score);
            this.spawnFood();
            if (this.speed > 60) {
                this.speed -= 2;
                clearInterval(this.gameLoop);
                this.gameLoop = setInterval(() => this.update(), this.speed);
            }
        } else {
            this.snake.pop();
        }

        this.draw();
    },

    draw() {
        const ctx = this.ctx;
        const g = this.gridSize;

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        for (let x = 0; x < this.canvas.width; x += g) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.canvas.height); ctx.stroke();
        }
        for (let y = 0; y < this.canvas.height; y += g) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.canvas.width, y); ctx.stroke();
        }

        // Draw snake
        this.snake.forEach((seg, i) => {
            const brightness = 1 - (i / this.snake.length) * 0.6;
            ctx.fillStyle = `rgba(57, 255, 20, ${brightness})`;
            ctx.shadowColor = '#39ff14';
            ctx.shadowBlur = i === 0 ? 10 : 4;
            ctx.fillRect(seg.x * g + 1, seg.y * g + 1, g - 2, g - 2);
        });
        ctx.shadowBlur = 0;

        // Draw food
        ctx.fillStyle = '#ff0040';
        ctx.shadowColor = '#ff0040';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(this.food.x * g + g / 2, this.food.y * g + g / 2, g / 2 - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    },

    end() {
        this.gameOver = true;
        this.stop();
        showGameOver(this.score);
    },

    drawPreview(canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, 200, 150);

        // Draw a static snake
        const segments = [
            {x: 5, y: 4}, {x: 4, y: 4}, {x: 3, y: 4}, {x: 2, y: 4},
            {x: 2, y: 5}, {x: 2, y: 6}, {x: 3, y: 6}, {x: 4, y: 6}
        ];
        segments.forEach((s, i) => {
            const brightness = 1 - (i / segments.length) * 0.6;
            ctx.fillStyle = `rgba(57, 255, 20, ${brightness})`;
            ctx.fillRect(s.x * 15 + 20, s.y * 15 + 10, 13, 13);
        });

        ctx.fillStyle = '#ff0040';
        ctx.beginPath();
        ctx.arc(8 * 15 + 26, 4 * 15 + 17, 6, 0, Math.PI * 2);
        ctx.fill();
    }
};
