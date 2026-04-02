const AsteroidsGame = {
    name: 'ASTEROIDS',
    canvas: null,
    ctx: null,
    score: 0,
    lives: 3,
    gameOver: false,
    gameLoop: null,
    keys: {},
    ship: null,
    bullets: [],
    asteroids: [],
    particles: [],

    init(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        canvas.width = 600;
        canvas.height = 600;
    },

    reset() {
        this.score = 0;
        this.lives = 3;
        this.gameOver = false;
        this.keys = {};
        this.bullets = [];
        this.asteroids = [];
        this.particles = [];
        this.ship = {
            x: this.canvas.width / 2,
            y: this.canvas.height / 2,
            angle: -Math.PI / 2,
            dx: 0, dy: 0,
            radius: 14,
            invincible: 60
        };
        for (let i = 0; i < 5; i++) this.spawnAsteroid();
    },

    spawnAsteroid(x, y, size) {
        size = size || 3;
        if (x === undefined) {
            const edge = Math.floor(Math.random() * 4);
            switch (edge) {
                case 0: x = 0; y = Math.random() * this.canvas.height; break;
                case 1: x = this.canvas.width; y = Math.random() * this.canvas.height; break;
                case 2: x = Math.random() * this.canvas.width; y = 0; break;
                case 3: x = Math.random() * this.canvas.width; y = this.canvas.height; break;
            }
        }
        const speed = (4 - size) * 0.8 + 0.5;
        const angle = Math.random() * Math.PI * 2;
        const radii = [];
        const verts = 8 + Math.floor(Math.random() * 5);
        for (let i = 0; i < verts; i++) {
            radii.push(size * 12 + Math.random() * size * 8);
        }
        this.asteroids.push({
            x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
            size, radius: size * 16, radii, verts, angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.03
        });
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
            if (e.key === ' ' && !this.gameOver) {
                this.shoot();
            }
        }
        if (e.type === 'keyup') this.keys[e.key] = false;
        if (['ArrowUp', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    },

    shoot() {
        if (this.bullets.length >= 8) return;
        this.bullets.push({
            x: this.ship.x + Math.cos(this.ship.angle) * 18,
            y: this.ship.y + Math.sin(this.ship.angle) * 18,
            dx: Math.cos(this.ship.angle) * 7,
            dy: Math.sin(this.ship.angle) * 7,
            life: 50
        });
    },

    wrap(obj) {
        if (obj.x < -20) obj.x = this.canvas.width + 20;
        if (obj.x > this.canvas.width + 20) obj.x = -20;
        if (obj.y < -20) obj.y = this.canvas.height + 20;
        if (obj.y > this.canvas.height + 20) obj.y = -20;
    },

    update() {
        const ship = this.ship;

        // Ship rotation and thrust
        if (this.keys['ArrowLeft']) ship.angle -= 0.06;
        if (this.keys['ArrowRight']) ship.angle += 0.06;
        if (this.keys['ArrowUp']) {
            ship.dx += Math.cos(ship.angle) * 0.12;
            ship.dy += Math.sin(ship.angle) * 0.12;
        }

        // Friction
        ship.dx *= 0.99;
        ship.dy *= 0.99;
        ship.x += ship.dx;
        ship.y += ship.dy;
        this.wrap(ship);

        if (ship.invincible > 0) ship.invincible--;

        // Bullets
        this.bullets = this.bullets.filter(b => {
            b.x += b.dx;
            b.y += b.dy;
            b.life--;
            this.wrap(b);
            return b.life > 0;
        });

        // Asteroids
        for (const a of this.asteroids) {
            a.x += a.dx;
            a.y += a.dy;
            a.angle += a.spin;
            this.wrap(a);
        }

        // Bullet-asteroid collisions
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            for (let j = this.asteroids.length - 1; j >= 0; j--) {
                const a = this.asteroids[j];
                const dist = Math.hypot(b.x - a.x, b.y - a.y);
                if (dist < a.radius) {
                    this.bullets.splice(i, 1);
                    this.asteroids.splice(j, 1);

                    // Particles
                    for (let k = 0; k < 6; k++) {
                        const angle = Math.random() * Math.PI * 2;
                        this.particles.push({
                            x: a.x, y: a.y,
                            dx: Math.cos(angle) * (1 + Math.random() * 2),
                            dy: Math.sin(angle) * (1 + Math.random() * 2),
                            life: 20 + Math.random() * 15
                        });
                    }

                    if (a.size > 1) {
                        this.spawnAsteroid(a.x, a.y, a.size - 1);
                        this.spawnAsteroid(a.x, a.y, a.size - 1);
                    }

                    this.score += (4 - a.size) * 25;
                    updateScore(this.score);
                    break;
                }
            }
        }

        // Ship-asteroid collision
        if (ship.invincible <= 0) {
            for (const a of this.asteroids) {
                const dist = Math.hypot(ship.x - a.x, ship.y - a.y);
                if (dist < a.radius + ship.radius - 4) {
                    this.lives--;
                    if (this.lives <= 0) return this.end();
                    ship.x = this.canvas.width / 2;
                    ship.y = this.canvas.height / 2;
                    ship.dx = 0;
                    ship.dy = 0;
                    ship.invincible = 90;
                    break;
                }
            }
        }

        // Particles
        this.particles = this.particles.filter(p => {
            p.x += p.dx;
            p.y += p.dy;
            p.life--;
            return p.life > 0;
        });

        // Spawn more asteroids if cleared
        if (this.asteroids.length === 0) {
            for (let i = 0; i < 5 + Math.floor(this.score / 500); i++) {
                this.spawnAsteroid();
            }
        }
    },

    draw() {
        const ctx = this.ctx;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const ship = this.ship;

        // Ship
        if (ship.invincible <= 0 || Math.floor(ship.invincible / 4) % 2 === 0) {
            ctx.save();
            ctx.translate(ship.x, ship.y);
            ctx.rotate(ship.angle);
            ctx.strokeStyle = '#00d4ff';
            ctx.shadowColor = '#00d4ff';
            ctx.shadowBlur = 8;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(18, 0);
            ctx.lineTo(-10, -10);
            ctx.lineTo(-6, 0);
            ctx.lineTo(-10, 10);
            ctx.closePath();
            ctx.stroke();

            // Thrust
            if (this.keys['ArrowUp']) {
                ctx.strokeStyle = '#ff6600';
                ctx.shadowColor = '#ff6600';
                ctx.beginPath();
                ctx.moveTo(-8, -5);
                ctx.lineTo(-16 - Math.random() * 6, 0);
                ctx.lineTo(-8, 5);
                ctx.stroke();
            }
            ctx.restore();
        }
        ctx.shadowBlur = 0;

        // Asteroids
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 1.5;
        for (const a of this.asteroids) {
            ctx.save();
            ctx.translate(a.x, a.y);
            ctx.rotate(a.angle);
            ctx.beginPath();
            for (let i = 0; i <= a.verts; i++) {
                const idx = i % a.verts;
                const angle = (idx / a.verts) * Math.PI * 2;
                const r = a.radii[idx];
                const px = Math.cos(angle) * r;
                const py = Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }

        // Bullets
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 6;
        for (const b of this.bullets) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Particles
        for (const p of this.particles) {
            const alpha = p.life / 35;
            ctx.fillStyle = `rgba(255, 150, 50, ${alpha})`;
            ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        }
        ctx.shadowBlur = 0;

        // Lives
        ctx.fillStyle = '#ff0040';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText('LIVES: ' + this.lives, 10, this.canvas.height - 10);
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

        // Ship
        ctx.save();
        ctx.translate(100, 80);
        ctx.rotate(-0.3);
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-8, -8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // Asteroids
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 1.5;
        const astPositions = [[40, 30, 18], [155, 45, 22], [50, 120, 15], [160, 110, 12]];
        for (const [ax, ay, ar] of astPositions) {
            ctx.beginPath();
            for (let i = 0; i <= 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const r = ar + Math.sin(i * 3) * 5;
                if (i === 0) ctx.moveTo(ax + Math.cos(angle) * r, ay + Math.sin(angle) * r);
                else ctx.lineTo(ax + Math.cos(angle) * r, ay + Math.sin(angle) * r);
            }
            ctx.closePath();
            ctx.stroke();
        }

        // Bullets
        ctx.fillStyle = '#fff';
        ctx.fillRect(118, 72, 3, 3);
        ctx.fillRect(132, 66, 3, 3);
    }
};
