const InvadersGame = {
    name: 'SPACE INVADERS',
    canvas: null,
    ctx: null,
    score: 0,
    lives: 3,
    gameOver: false,
    gameLoop: null,
    keys: {},

    player: { x: 0, y: 0, width: 36, height: 20, speed: 5 },
    playerBullets: [],
    enemyBullets: [],
    enemies: [],
    enemyDir: 1,
    enemySpeed: 0.5,
    enemyDropAmount: 15,
    enemyShootChance: 0.005,
    particles: [],
    wave: 1,

    init(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        canvas.width = 600;
        canvas.height = 500;
    },

    reset() {
        this.score = 0;
        this.lives = 3;
        this.gameOver = false;
        this.keys = {};
        this.playerBullets = [];
        this.enemyBullets = [];
        this.particles = [];
        this.wave = 1;
        this.enemySpeed = 0.5;
        this.player.x = (this.canvas.width - this.player.width) / 2;
        this.player.y = this.canvas.height - 50;
        this.createEnemies();
    },

    createEnemies() {
        this.enemies = [];
        this.enemyDir = 1;
        const colors = ['#ff0040', '#ff6600', '#ffe600', '#39ff14', '#00d4ff'];
        const rows = 5;
        const cols = 10;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                this.enemies.push({
                    x: 50 + c * 48,
                    y: 40 + r * 36,
                    width: 30,
                    height: 22,
                    color: colors[r],
                    alive: true,
                    type: r
                });
            }
        }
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
        if (e.type === 'keydown') {
            this.keys[e.key] = true;
            if (e.key === ' ' && this.playerBullets.length < 3) {
                this.playerBullets.push({
                    x: this.player.x + this.player.width / 2,
                    y: this.player.y,
                    dy: -7
                });
            }
        }
        if (e.type === 'keyup') this.keys[e.key] = false;
        if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    },

    update() {
        // Player movement
        if (this.keys['ArrowLeft']) this.player.x -= this.player.speed;
        if (this.keys['ArrowRight']) this.player.x += this.player.speed;
        this.player.x = Math.max(0, Math.min(this.canvas.width - this.player.width, this.player.x));

        // Move enemies
        let hitEdge = false;
        const aliveEnemies = this.enemies.filter(e => e.alive);

        for (const enemy of aliveEnemies) {
            enemy.x += this.enemySpeed * this.enemyDir;
            if (enemy.x <= 5 || enemy.x + enemy.width >= this.canvas.width - 5) {
                hitEdge = true;
            }
        }

        if (hitEdge) {
            this.enemyDir = -this.enemyDir;
            for (const enemy of aliveEnemies) {
                enemy.y += this.enemyDropAmount;
            }
        }

        // Enemy shooting
        for (const enemy of aliveEnemies) {
            if (Math.random() < this.enemyShootChance) {
                this.enemyBullets.push({
                    x: enemy.x + enemy.width / 2,
                    y: enemy.y + enemy.height,
                    dy: 4
                });
            }
            // Check if enemies reached the player
            if (enemy.y + enemy.height >= this.player.y) {
                return this.end();
            }
        }

        // Player bullets
        this.playerBullets = this.playerBullets.filter(b => {
            b.y += b.dy;
            return b.y > -10;
        });

        // Enemy bullets
        this.enemyBullets = this.enemyBullets.filter(b => {
            b.y += b.dy;
            return b.y < this.canvas.height + 10;
        });

        // Player bullet -> enemy collision
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            const b = this.playerBullets[i];
            for (const enemy of this.enemies) {
                if (!enemy.alive) continue;
                if (b.x > enemy.x && b.x < enemy.x + enemy.width &&
                    b.y > enemy.y && b.y < enemy.y + enemy.height) {
                    enemy.alive = false;
                    this.playerBullets.splice(i, 1);
                    this.score += (5 - enemy.type) * 10;
                    updateScore(this.score);

                    for (let k = 0; k < 5; k++) {
                        const angle = Math.random() * Math.PI * 2;
                        this.particles.push({
                            x: enemy.x + enemy.width / 2,
                            y: enemy.y + enemy.height / 2,
                            dx: Math.cos(angle) * (1 + Math.random() * 2),
                            dy: Math.sin(angle) * (1 + Math.random() * 2),
                            color: enemy.color,
                            life: 15 + Math.random() * 10
                        });
                    }
                    break;
                }
            }
        }

        // Enemy bullet -> player collision
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const b = this.enemyBullets[i];
            if (b.x > this.player.x && b.x < this.player.x + this.player.width &&
                b.y > this.player.y && b.y < this.player.y + this.player.height) {
                this.enemyBullets.splice(i, 1);
                this.lives--;
                if (this.lives <= 0) return this.end();
            }
        }

        // Particles
        this.particles = this.particles.filter(p => {
            p.x += p.dx;
            p.y += p.dy;
            p.life--;
            return p.life > 0;
        });

        // Wave complete
        if (aliveEnemies.length === 0) {
            this.wave++;
            this.enemySpeed += 0.3;
            this.enemyShootChance += 0.002;
            this.createEnemies();
        }
    },

    draw() {
        const ctx = this.ctx;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Player
        ctx.fillStyle = '#00d4ff';
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 8;
        // Ship shape
        ctx.beginPath();
        ctx.moveTo(this.player.x + this.player.width / 2, this.player.y);
        ctx.lineTo(this.player.x, this.player.y + this.player.height);
        ctx.lineTo(this.player.x + this.player.width, this.player.y + this.player.height);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;

        // Enemies
        for (const enemy of this.enemies) {
            if (!enemy.alive) continue;
            ctx.fillStyle = enemy.color;
            ctx.shadowColor = enemy.color;
            ctx.shadowBlur = 5;

            const ex = enemy.x;
            const ey = enemy.y;
            const ew = enemy.width;
            const eh = enemy.height;

            // Simple invader shape
            ctx.fillRect(ex + 4, ey, ew - 8, eh);
            ctx.fillRect(ex, ey + 4, ew, eh - 8);
            ctx.fillRect(ex + 2, ey + 2, 5, 5);
            ctx.fillRect(ex + ew - 7, ey + 2, 5, 5);

            // Eyes
            ctx.fillStyle = '#000';
            ctx.fillRect(ex + 8, ey + 6, 4, 4);
            ctx.fillRect(ex + ew - 12, ey + 6, 4, 4);
        }
        ctx.shadowBlur = 0;

        // Player bullets
        ctx.fillStyle = '#39ff14';
        ctx.shadowColor = '#39ff14';
        ctx.shadowBlur = 6;
        for (const b of this.playerBullets) {
            ctx.fillRect(b.x - 1.5, b.y, 3, 10);
        }

        // Enemy bullets
        ctx.fillStyle = '#ff0040';
        ctx.shadowColor = '#ff0040';
        for (const b of this.enemyBullets) {
            ctx.fillRect(b.x - 1.5, b.y, 3, 8);
        }
        ctx.shadowBlur = 0;

        // Particles
        for (const p of this.particles) {
            const alpha = p.life / 25;
            ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
            if (!ctx.fillStyle.includes('rgba')) {
                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
            }
            ctx.fillRect(p.x - 1, p.y - 1, 3, 3);
            ctx.globalAlpha = 1;
        }

        // Lives / Wave
        ctx.fillStyle = '#ff0040';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText('LIVES: ' + this.lives, 10, this.canvas.height - 10);
        ctx.fillStyle = '#8888aa';
        ctx.fillText('WAVE: ' + this.wave, this.canvas.width - 130, this.canvas.height - 10);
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

        const colors = ['#ff0040', '#ff6600', '#ffe600', '#39ff14'];
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 6; c++) {
                ctx.fillStyle = colors[r];
                ctx.fillRect(25 + c * 26, 15 + r * 22, 18, 14);
            }
        }

        // Player
        ctx.fillStyle = '#00d4ff';
        ctx.beginPath();
        ctx.moveTo(100, 118);
        ctx.lineTo(85, 135);
        ctx.lineTo(115, 135);
        ctx.closePath();
        ctx.fill();

        // Bullet
        ctx.fillStyle = '#39ff14';
        ctx.fillRect(99, 100, 3, 10);
    }
};
