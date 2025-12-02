class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        // Resize canvas
        this.canvas.width = 1280;
        this.canvas.height = 720;

        this.physics = new Physics({
            gravity: 0.6,
            groundY: 600,
            wallLeft: 50,
            wallRight: 1230,
            ceiling: -500
        });

        this.input = {
            keys: {}
        };

        this.setupInputs();

        this.isRunning = false;
        this.timer = 60;
        this.score = { p1: 0, p2: 0 };
        this.isGoalScored = false;
        this.goalMessage = '';
        this.goalFrameTimer = 0;

        // Power-ups
        this.powerUps = [];
        this.powerUpTimer = 0;
        this.nextPowerUpTime = 600; // First spawn at 10s (60fps)

        // Entities
        this.p1 = new Player(200, 500, '#3498db', {
            left: 'ArrowLeft',
            right: 'ArrowRight',
            up: 'ArrowUp',
            kick: ' ' // Space
        }, true);

        this.p2 = new Player(1080, 500, '#e74c3c', {
            left: 'a',
            right: 'd',
            up: 'w',
            kick: 'Enter'
        }, false);

        this.isAIEnabled = true; // Enable AI by default for now

        this.ball = new Ball(640, 200);

        this.lastTime = 0;
        this.timerInterval = null;
    }

    setupInputs() {
        window.addEventListener('keydown', (e) => {
            this.input.keys[e.key] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.input.keys[e.key] = false;
        });
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.lastTime = performance.now();
        this.gameLoop(this.lastTime);

        // Start Timer
        this.startTimer();
    }

    reset() {
        this.score = { p1: 0, p2: 0 };
        this.timer = 60;
        this.updateHUD();
        this.resetPositions();

        // Reset Power-ups
        this.powerUps = [];
        this.powerUpTimer = 0;
        this.physics.leftGoalHeight = 220; // Reset to default
        this.physics.rightGoalHeight = 220; // Reset to default
        this.p1.speed = 9; // Reset to default
        this.p2.speed = 9; // Reset to default
        this.p1.isFrozen = false;
        this.p2.isFrozen = false;
    }

    resetPositions() {
        this.p1.x = 200;
        this.p1.y = 500;
        this.p1.vx = 0;
        this.p1.vy = 0;

        this.p2.x = 1080;
        this.p2.y = 500;
        this.p2.vx = 0;
        this.p2.vy = 0;

        this.ball.x = 640;
        this.ball.y = 200;
        this.ball.vx = 0;
        this.ball.vy = 0;
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            if (!this.isRunning) return;
            this.timer--;
            this.updateHUD();

            if (this.timer <= 0) {
                this.endGame();
            }
        }, 1000);
    }

    endGame() {
        this.isRunning = false;
        clearInterval(this.timerInterval);

        let winner = 'Draw';
        if (this.score.p1 > this.score.p2) winner = 'Player 1';
        if (this.score.p2 > this.score.p1) winner = 'Player 2';

        const event = new CustomEvent('game-over', { detail: { winner } });
        window.dispatchEvent(event);
    }

    updateHUD() {
        document.querySelector('.player-score.p1').textContent = this.score.p1;
        document.querySelector('.player-score.p2').textContent = this.score.p2;
        document.querySelector('.timer').textContent = this.timer;
    }

    gameLoop(timestamp) {
        if (!this.isRunning) return;

        // Calculate delta time (optional, using fixed step for simplicity for now)
        // const dt = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update();
        this.draw();

        requestAnimationFrame((t) => this.gameLoop(t));
    }

    update() {
        if (this.isGoalScored) {
            this.goalFrameTimer--;
            if (this.goalFrameTimer <= 0) {
                this.resetRound();
            }
            return;
        }

        // Power-up Spawning
        this.powerUpTimer++;
        if (this.powerUpTimer > this.nextPowerUpTime) {
            this.spawnPowerUp();
            this.powerUpTimer = 0;
            this.nextPowerUpTime = 600 + Math.random() * 600; // 10-20 seconds
        }

        // Update Power-ups
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const p = this.powerUps[i];
            p.update();

            // Check Collision with Players
            if (this.checkPowerUpCollision(this.p1, p)) {
                this.activatePowerUp(this.p1, this.p2, p);
                this.powerUps.splice(i, 1);
                continue;
            }
            if (this.checkPowerUpCollision(this.p2, p)) {
                this.activatePowerUp(this.p2, this.p1, p);
                this.powerUps.splice(i, 1);
                continue;
            }

            // Remove if off screen
            if (p.y > 720) {
                this.powerUps.splice(i, 1);
            }
        }

        // Update Players (Check Freeze)
        if (!this.p1.isFrozen) this.p1.update(this.input, this.physics);

        if (this.isAIEnabled) {
            if (!this.p2.isFrozen) this.updateAI(this.p2, this.ball);
        } else {
            if (!this.p2.isFrozen) {
                this.p2.update(this.input, this.physics);
                // Manual kick check for P2 if not AI
                if (this.input.keys[this.p2.controls.kick] && this.p2.kickCooldown <= 0) {
                    this.p2.kick(this.ball);
                }
            }
        }

        // Manual kick check for P1
        if (!this.p1.isFrozen && this.input.keys[this.p1.controls.kick] && this.p1.kickCooldown <= 0) {
            this.p1.kick(this.ball);
        }

        this.ball.update(this.physics);

        // Collisions
        // P1 vs Ball
        const c1 = this.physics.checkCircleCollision(this.p1, this.ball);
        this.physics.resolveCircleCollision(this.p1, this.ball, c1);

        // P2 vs Ball
        const c2 = this.physics.checkCircleCollision(this.p2, this.ball);
        this.physics.resolveCircleCollision(this.p2, this.ball, c2);

        // P1 vs P2 (Optional, maybe they can push each other)
        const c3 = this.physics.checkCircleCollision(this.p1, this.p2);
        this.physics.resolveCircleCollision(this.p1, this.p2, c3);

        // Goal Check
        this.checkGoal();
    }

    spawnPowerUp() {
        const x = 100 + Math.random() * 1080;
        const types = ['freeze', 'speed', 'big_goal', 'small_goal'];
        const type = types[Math.floor(Math.random() * types.length)];
        this.powerUps.push(new PowerUp(x, -50, type));
    }

    checkPowerUpCollision(player, powerUp) {
        const dx = player.x - powerUp.x;
        const dy = player.y - powerUp.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist < player.radius + powerUp.radius;
    }

    activatePowerUp(collector, opponent, powerUp) {
        console.log(`PowerUp ${powerUp.type} collected by ${collector.isPlayer1 ? 'P1' : 'P2'}`);

        switch (powerUp.type) {
            case 'freeze':
                opponent.isFrozen = true;
                setTimeout(() => { opponent.isFrozen = false; }, 3000);
                break;
            case 'speed':
                const originalSpeed = collector.speed;
                collector.speed *= 1.5;
                setTimeout(() => { collector.speed = originalSpeed; }, 5000);
                break;
            case 'big_goal':
                // Make opponent's goal bigger (easier to score)
                if (collector.isPlayer1) {
                    this.physics.rightGoalHeight += 100;
                    setTimeout(() => { this.physics.rightGoalHeight -= 100; }, 10000);
                } else {
                    this.physics.leftGoalHeight += 100;
                    setTimeout(() => { this.physics.leftGoalHeight -= 100; }, 10000);
                }
                break;
            case 'small_goal':
                // Make my goal smaller (harder to score on me)
                if (collector.isPlayer1) {
                    this.physics.leftGoalHeight = Math.max(50, this.physics.leftGoalHeight - 100);
                    setTimeout(() => { this.physics.leftGoalHeight += 100; }, 10000);
                } else {
                    this.physics.rightGoalHeight = Math.max(50, this.physics.rightGoalHeight - 100);
                    setTimeout(() => { this.physics.rightGoalHeight += 100; }, 10000);
                }
                break;
        }
    }

    checkGoal() {
        // Left Goal (Player 2 scores)
        // Use dynamic height for check
        const leftCrossbarY = this.physics.groundY - this.physics.leftGoalHeight;
        if (this.ball.x < this.physics.wallLeft + 10 && this.ball.y > leftCrossbarY + 25) { // +25 buffer
            this.score.p2++;
            this.handleGoal('Player 2');
        }
        // Right Goal (Player 1 scores)
        else {
            const rightCrossbarY = this.physics.groundY - this.physics.rightGoalHeight;
            if (this.ball.x > this.physics.wallRight - 10 && this.ball.y > rightCrossbarY + 25) {
                this.score.p1++;
                this.handleGoal('Player 1');
            }
        }
    }

    handleGoal(winner) {
        this.isGoalScored = true;
        this.goalMessage = winner + ' Score!';
        this.goalFrameTimer = 90; // 1.5 second delay (at 60fps)
        this.updateHUD();
    }

    resetRound() {
        this.isGoalScored = false;
        this.resetPositions();
    }

    updateAI(player, ball) {
        // Smarter AI with Reaction Delay and Mistakes

        // 1. Setup AI state if not exists
        if (!player.aiState) {
            player.aiState = {
                reactionTimer: 0,
                targetX: player.x,
                mode: 'idle' // idle, attack, defend, panic
            };
        }

        // 2. Update Reaction Timer (AI doesn't react every frame)
        player.aiState.reactionTimer++;
        if (player.aiState.reactionTimer < 10) { // React every 10 frames (~6 times/sec)
            // Keep previous inputs
            player.update(this.input, this.physics);
            return;
        }
        player.aiState.reactionTimer = 0;

        const dx = ball.x - player.x;
        const dy = ball.y - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Reset keys
        this.input.keys[player.controls.left] = false;
        this.input.keys[player.controls.right] = false;
        this.input.keys[player.controls.up] = false;
        this.input.keys[player.controls.kick] = false;

        // Logic

        // PANIC: Ball is behind AI (towards goal)
        if (ball.x > player.x) {
            this.input.keys[player.controls.right] = true;
        }
        // DEFEND: Ball is far away on opponent side
        else if (ball.x < 600) { // Wait further back
            // Stay in goal area
            if (player.x > 1100) {
                this.input.keys[player.controls.left] = true;
            } else if (player.x < 1000) {
                this.input.keys[player.controls.right] = true;
            }
        }
        // ATTACK: Ball is coming towards AI or is close
        else {
            // Move towards ball but not perfectly
            if (ball.x < player.x - 60) {
                this.input.keys[player.controls.left] = true;
            } else if (ball.x > player.x + 60) {
                this.input.keys[player.controls.right] = true;
            }

            // Jump logic (Less frequent)
            if (ball.y < player.y - 50 && Math.abs(dx) < 150 && player.isGrounded) {
                // 20% chance to jump when needed
                if (Math.random() < 0.2) this.input.keys[player.controls.up] = true;
            }
        }

        // Kick logic (Nerfed)
        // Only kick if ball is in range AND in front
        if (dist < 140 && ball.x < player.x && player.kickCooldown <= 0) {
            // 10% chance to kick per reaction tick
            if (Math.random() < 0.1) player.kick(ball);
        }

        player.update(this.input, this.physics);
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Background (Simple Grass & Sky)
        // Sky
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Grass
        this.ctx.fillStyle = '#2ecc71';
        this.ctx.fillRect(0, 600, this.canvas.width, 120);

        // Goals (Pass dynamic heights)
        this.drawGoal(50, 600, true, this.physics.leftGoalHeight); // Left
        this.drawGoal(1230, 600, false, this.physics.rightGoalHeight); // Right

        // Power-ups
        this.powerUps.forEach(p => p.draw(this.ctx));

        // Entities
        this.p1.draw(this.ctx);
        this.p2.draw(this.ctx);
        this.ball.draw(this.ctx);

        // Goal Message Overlay
        if (this.isGoalScored) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 60px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.goalMessage, this.canvas.width / 2, this.canvas.height / 2 - 20);

            // Countdown
            const countdown = Math.ceil(this.goalFrameTimer / 30); // 3-2-1 (30 frames each)
            this.ctx.font = 'bold 80px Arial';
            this.ctx.fillText(countdown, this.canvas.width / 2, this.canvas.height / 2 + 60);
        }
    }

    drawGoal(x, y, isLeft, height = 220) {
        this.ctx.save();
        this.ctx.lineWidth = 5;
        this.ctx.lineJoin = 'round';
        this.ctx.strokeStyle = '#fff';

        // const height = 220; // Replaced by argument
        const width = isLeft ? -80 : 80; // Depth into the goal
        const topOffset = isLeft ? -30 : 30; // Slight angle for top bar

        // 1. Draw Net (Behind the posts)
        this.ctx.beginPath();
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 1;

        // Vertical Net Lines
        for (let i = 0; i <= 10; i++) {
            const progress = i / 10;
            const netX = x + (width * progress);
            const netTopX = x + (topOffset * progress);

            this.ctx.moveTo(netX, y);
            this.ctx.lineTo(netTopX, y - height);
        }

        // Horizontal Net Lines
        for (let i = 0; i <= 10; i++) {
            const progress = i / 10;
            const netY = y - (height * progress);
            // Interpolate X between bottom width and top offset
            const startX = x;
            const endX = x + width - (width - topOffset) * progress;

            this.ctx.moveTo(x, netY);
            this.ctx.lineTo(endX, netY);
        }
        this.ctx.stroke();

        // 2. Draw Frame (The solid white posts)
        this.ctx.beginPath();
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 6;

        // Front Post (Vertical)
        this.ctx.moveTo(x, y);
        this.ctx.lineTo(x, y - height);

        // Top Bar (Horizontal-ish)
        this.ctx.lineTo(x + width, y - height);

        // Back Support (Angled down)
        this.ctx.lineTo(x + width, y);

        // Bottom Support (Ground)
        this.ctx.lineTo(x, y);

        this.ctx.stroke();

        this.ctx.restore();
    }
}
