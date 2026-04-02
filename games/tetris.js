const TetrisGame = {
    name: 'TETRIS',
    canvas: null,
    ctx: null,
    cols: 10,
    rows: 20,
    cellSize: 0,
    board: [],
    current: null,
    score: 0,
    level: 1,
    lines: 0,
    gameOver: false,
    gameLoop: null,
    dropInterval: 800,
    lastDrop: 0,

    pieces: [
        { shape: [[1,1,1,1]], color: '#00d4ff' },           // I
        { shape: [[1,1],[1,1]], color: '#ffe600' },          // O
        { shape: [[0,1,0],[1,1,1]], color: '#a64dff' },      // T
        { shape: [[1,0,0],[1,1,1]], color: '#ff6600' },      // L
        { shape: [[0,0,1],[1,1,1]], color: '#00d4ff' },      // J
        { shape: [[0,1,1],[1,1,0]], color: '#39ff14' },      // S
        { shape: [[1,1,0],[0,1,1]], color: '#ff0040' },      // Z
    ],

    init(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        canvas.width = 300;
        canvas.height = 600;
        this.cellSize = canvas.width / this.cols;
    },

    reset() {
        this.board = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.dropInterval = 800;
        this.lastDrop = 0;
        this.spawnPiece();
    },

    spawnPiece() {
        const p = this.pieces[Math.floor(Math.random() * this.pieces.length)];
        this.current = {
            shape: p.shape.map(r => [...r]),
            color: p.color,
            x: Math.floor((this.cols - p.shape[0].length) / 2),
            y: 0
        };
        if (this.collides(this.current.shape, this.current.x, this.current.y)) {
            this.end();
        }
    },

    collides(shape, px, py) {
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (!shape[r][c]) continue;
                const x = px + c;
                const y = py + r;
                if (x < 0 || x >= this.cols || y >= this.rows) return true;
                if (y >= 0 && this.board[y][x]) return true;
            }
        }
        return false;
    },

    rotate(shape) {
        const rows = shape.length;
        const cols = shape[0].length;
        const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                rotated[c][rows - 1 - r] = shape[r][c];
            }
        }
        return rotated;
    },

    lock() {
        const { shape, x, y, color } = this.current;
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c] && y + r >= 0) {
                    this.board[y + r][x + c] = color;
                }
            }
        }
        this.clearLines();
        this.spawnPiece();
    },

    clearLines() {
        let cleared = 0;
        for (let r = this.rows - 1; r >= 0; r--) {
            if (this.board[r].every(cell => cell !== null)) {
                this.board.splice(r, 1);
                this.board.unshift(Array(this.cols).fill(null));
                cleared++;
                r++;
            }
        }
        if (cleared > 0) {
            const points = [0, 100, 300, 500, 800];
            this.score += (points[cleared] || 0) * this.level;
            this.lines += cleared;
            this.level = Math.floor(this.lines / 10) + 1;
            this.dropInterval = Math.max(100, 800 - (this.level - 1) * 70);
            updateScore(this.score);
        }
    },

    start() {
        this.reset();
        updateScore(this.score);
        this.lastDrop = performance.now();
        const loop = (time) => {
            if (this.gameOver) return;
            if (time - this.lastDrop > this.dropInterval) {
                this.drop();
                this.lastDrop = time;
            }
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
        if (this.gameOver) return;
        const { current } = this;
        switch (e.key) {
            case 'ArrowLeft':
                if (!this.collides(current.shape, current.x - 1, current.y)) current.x--;
                e.preventDefault();
                break;
            case 'ArrowRight':
                if (!this.collides(current.shape, current.x + 1, current.y)) current.x++;
                e.preventDefault();
                break;
            case 'ArrowDown':
                this.drop();
                e.preventDefault();
                break;
            case 'ArrowUp':
                const rotated = this.rotate(current.shape);
                if (!this.collides(rotated, current.x, current.y)) current.shape = rotated;
                e.preventDefault();
                break;
            case ' ':
                while (!this.collides(current.shape, current.x, current.y + 1)) current.y++;
                this.lock();
                e.preventDefault();
                break;
        }
        this.draw();
    },

    drop() {
        if (!this.collides(this.current.shape, this.current.x, this.current.y + 1)) {
            this.current.y++;
        } else {
            this.lock();
        }
    },

    draw() {
        const ctx = this.ctx;
        const cs = this.cellSize;

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Grid
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        for (let x = 0; x <= this.cols; x++) {
            ctx.beginPath(); ctx.moveTo(x * cs, 0); ctx.lineTo(x * cs, this.canvas.height); ctx.stroke();
        }
        for (let y = 0; y <= this.rows; y++) {
            ctx.beginPath(); ctx.moveTo(0, y * cs); ctx.lineTo(this.canvas.width, y * cs); ctx.stroke();
        }

        // Board
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.board[r][c]) {
                    ctx.fillStyle = this.board[r][c];
                    ctx.shadowColor = this.board[r][c];
                    ctx.shadowBlur = 4;
                    ctx.fillRect(c * cs + 1, r * cs + 1, cs - 2, cs - 2);
                }
            }
        }

        // Current piece
        if (this.current) {
            const { shape, x, y, color } = this.current;
            ctx.fillStyle = color;
            ctx.shadowColor = color;
            ctx.shadowBlur = 8;
            for (let r = 0; r < shape.length; r++) {
                for (let c = 0; c < shape[r].length; c++) {
                    if (shape[r][c]) {
                        ctx.fillRect((x + c) * cs + 1, (y + r) * cs + 1, cs - 2, cs - 2);
                    }
                }
            }
        }
        ctx.shadowBlur = 0;

        // Level display
        ctx.fillStyle = '#8888aa';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText('LV.' + this.level, 5, this.canvas.height - 8);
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

        const blocks = [
            { cells: [[4,10],[5,10],[6,10],[7,10]], color: '#00d4ff' },
            { cells: [[2,8],[3,8],[2,9],[3,9]], color: '#ffe600' },
            { cells: [[8,7],[9,7],[9,8],[10,8]], color: '#39ff14' },
            { cells: [[5,5],[6,5],[7,5],[7,6]], color: '#ff6600' },
            { cells: [[1,10],[2,10],[3,10],[3,11]], color: '#a64dff' },
        ];
        blocks.forEach(b => {
            ctx.fillStyle = b.color;
            b.cells.forEach(([x, y]) => {
                ctx.fillRect(x * 13 + 20, y * 13 - 45, 11, 11);
            });
        });
    }
};
