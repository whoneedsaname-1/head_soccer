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
        // Default: 1P Mode (Arrows + Space for P1)
        this.p1 = new Player(200, 500, '#3498db', {
            left: 'ArrowLeft',
            right: 'ArrowRight',
            up: 'ArrowUp',
            kick: 'Space'
        }, true);

        // P2 (Right) - Default AI (controls not used by AI usually, but defined)
        this.p2 = new Player(1080, 500, '#e74c3c', {
            left: 'KeyA',
            right: 'KeyD',
            up: 'KeyW',
            kick: 'KeyV'
        }, false);

        this.isAIEnabled = true;

        this.ball = new Ball(640, 200);

        this.lastTime = 0;
        this.timerInterval = null;
        this.difficulty = 'medium'; // Default
    }

    setControls(p1Controls, p2Controls) {
        if (p1Controls) this.p1.controls = p1Controls;
        if (p2Controls) this.p2.controls = p2Controls;
    }

    setupInputs() {
        window.addEventListener('keydown', (e) => {
            this.input.keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.input.keys[e.code] = false;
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
        if (this.difficulty === 'impossible') {
            this.p2.speed = 13; // Super speed for impossible mode
        } else {
            this.p2.speed = this.difficulty === 'easy' ? 5 : (this.difficulty === 'medium' ? 7 : 9);
        }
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
        const scoreP1 = document.querySelector('.player-score.p1');
        const scoreP2 = document.querySelector('.player-score.p2');
        const timerEl = document.querySelector('.timer');
        const p1Bar = document.getElementById('p1-energy');
        const p2Bar = document.getElementById('p2-energy');

        if (scoreP1) scoreP1.textContent = this.score.p1;
        if (scoreP2) scoreP2.textContent = this.score.p2;
        if (timerEl) timerEl.textContent = Math.ceil(this.timer);

        // Update Energy Bars
        if (p1Bar && this.p1) {
            p1Bar.style.width = `${this.p1.energy}%`;
            if (this.p1.energy >= 100) p1Bar.classList.add('full'); else p1Bar.classList.remove('full');
        }
        if (p2Bar && this.p2) {
            p2Bar.style.width = `${this.p2.energy}%`;
            if (this.p2.energy >= 100) p2Bar.classList.add('full'); else p2Bar.classList.remove('full');
        }
    }

    gameLoop(timestamp) {
        if (!this.isRunning) return;

        // Calculate delta time (optional)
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

                // P2 Input (Manual) - JUST TRIGGER START
                if (this.input.keys[this.p2.controls.kick] && this.p2.kickCooldown <= 0 && !this.p2.isStunned) {
                    this.p2.kick();
                }
            }
        }

        // P1 Input (Manual) - JUST TRIGGER START
        if (!this.p1.isFrozen && !this.p1.isStunned && this.input.keys[this.p1.controls.kick] && this.p1.kickCooldown <= 0) {
            this.p1.kick();
        }

        // CONTINUOUS KICK CHECK (Active Frames)
        this.processKick(this.p1, 'p1');
        this.processKick(this.p2, 'p2');

        this.ball.update(this.physics);

        // Collisions
        // P1 vs Ball
        const c1 = this.physics.checkCircleCollision(this.p1, this.ball);
        if (c1) {
            this.handleBallHit(this.p1, 'p2');
        }
        this.physics.resolveCircleCollision(this.p1, this.ball, c1);

        // P2 vs Ball
        const c2 = this.physics.checkCircleCollision(this.p2, this.ball);
        if (c2) {
            this.handleBallHit(this.p2, 'p1');
        }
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

    processKick(player, playerId) {
        if (player.isKicking && !player.hasHitBall) {
            if (player.checkKickCollision(this.ball)) {
                // HIT!
                player.hasHitBall = true;
                this.ball.lastKicker = playerId;

                // Physics Force
                const angle = Math.atan2(this.ball.y - player.y, this.ball.x - player.x);
                let force = 36;

                // SUPER SHOT LOGIC
                if (player.energy >= player.maxEnergy) {
                    force *= 2; // Double force!
                    player.energy = 0; // Consume
                    this.ball.isSuper = true;
                    console.log("SUPER SHOT ACTIVATED!");
                } else {
                    this.ball.isSuper = false;
                }

                this.ball.vx = Math.cos(angle) * force;
                this.ball.vy = Math.sin(angle) * force - 12;

                // Add Energy for hitting ball
                player.addEnergy(10);

                console.log(`${playerId} KICKED BALL!`);
            }
        }
    }

    handleBallHit(player, attackerId) {
        // Only count if ball was last kicked by attacker AND ball is moving fast enough
        if (this.ball.lastKicker === attackerId) {
            const speed = Math.sqrt(this.ball.vx * this.ball.vx + this.ball.vy * this.ball.vy);

            // SUPER STUN CHECk
            if (this.ball.isSuper && speed > 20) {
                player.isStunned = true;
                player.stunTimer = 180; // 3 seconds stun!
                player.hitCount = 0;
                this.ball.isSuper = false; // Reset after hit
                console.log("SUPER STUN HIT!");
                return;
            }

            // Increased threshold: Only very fast balls count (was 10)
            if (speed > 18) {
                player.hitCount++;
                console.log(`Player hit! Count: ${player.hitCount}`);

                // Reset lastKicker so one kick = one hit max (unless kicked again)
                this.ball.lastKicker = null;

                // Increased hits needed to stun (was 5)
                if (player.hitCount >= 7) {
                    player.isStunned = true;
                    player.stunTimer = 120; // 2 seconds at 60fps
                    player.hitCount = 0; // Reset
                    console.log("Player Stunned!");
                }
            }
        }
    }

    checkGoal() {
        // Left Goal (Player 2 scores)
        const leftCrossbarY = this.physics.groundY - this.physics.leftGoalHeight;
        if (this.ball.x < this.physics.wallLeft + 10 && this.ball.y > leftCrossbarY + 25) {
            this.score.p2++;
            this.p2.addEnergy(30); // Reward
            this.handleGoal('Player 2');
        }
        // Right Goal (Player 1 scores)
        else {
            const rightCrossbarY = this.physics.groundY - this.physics.rightGoalHeight;
            if (this.ball.x > this.physics.wallRight - 10 && this.ball.y > rightCrossbarY + 25) {
                this.score.p1++;
                this.p1.addEnergy(30); // Reward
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

    setDifficulty(level) {
        this.difficulty = level;
        // Update speed immediately if game is reset/started
        // Check if p2 exists (it should)
        if (this.p2) {
            if (this.difficulty === 'impossible') {
                this.p2.speed = 13;
            } else {
                this.p2.speed = this.difficulty === 'easy' ? 5 : (this.difficulty === 'medium' ? 7 : 9);
            }
        }
    }

    updateAI(player, ball) {
        // AI Difficulty Settings
        const settings = {
            easy: {
                reactionDelay: 20, // Slow reaction
                kickChance: 0.05,
                jumpChance: 0.05,
                errorMargin: 40 // Pixel error in movement target
            },
            medium: {
                reactionDelay: 10,
                kickChance: 0.1,
                jumpChance: 0.2,
                errorMargin: 0
            },
            hard: {
                reactionDelay: 5, // Fast reaction
                kickChance: 0.3,
                jumpChance: 0.4,
                errorMargin: 0
            },
            impossible: {
                reactionDelay: 0, // Instant reaction
                kickChance: 1.0, // Always kick if in range
                jumpChance: 0.8, // Very jumpy
                errorMargin: 0
            }
        };

        const currentSettings = settings[this.difficulty] || settings.medium;

        // 1. Setup AI state
        if (!player.aiState) {
            player.aiState = {
                reactionTimer: 0,
                targetX: player.x,
                mode: 'idle'
            };
        }

        // 2. Update Reaction Timer
        player.aiState.reactionTimer++;
        if (player.aiState.reactionTimer < currentSettings.reactionDelay) {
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

        // Logic based on difficulty
        let targetX = ball.x;

        // Add random error for easy mode (Smoothed)
        if (this.difficulty === 'easy') {
            // Initialize error offset if needed
            if (player.aiState.currentError === undefined) {
                player.aiState.currentError = 0;
                player.aiState.targetError = 0;
            }

            // Occasionally pick a new target error
            if (Math.random() < 0.1) {
                player.aiState.targetError = (Math.random() - 0.5) * currentSettings.errorMargin * 2;
            }

            // Smoothly interpolate current error towards target
            player.aiState.currentError += (player.aiState.targetError - player.aiState.currentError) * 0.1;

            targetX += player.aiState.currentError;
        }

        // Behavior Logic
        if (ball.x > player.x) {
            // Panic / Chase back
            this.input.keys[player.controls.right] = true;
        }
        else if (ball.x < 600 && this.difficulty !== 'hard') {
            // Defend (Easy/Medium wait in goal)
            if (player.x > 1100) {
                this.input.keys[player.controls.left] = true;
            } else if (player.x < 1000) {
                this.input.keys[player.controls.right] = true;
            }
        }
        else {
            // Attack / Intercept
            // Hard/Impossible mode tries to stay between ball and goal
            if ((this.difficulty === 'hard' || this.difficulty === 'impossible') && ball.x < 1000) {
                // Positioning logic could be improved here, but simple tracking is robust
            }

            if (targetX < player.x - 30) { // Tighter movement for impossible (was 60)
                this.input.keys[player.controls.left] = true;
            } else if (targetX > player.x + 30) {
                this.input.keys[player.controls.right] = true;
            }

            // Jump logic
            if (ball.y < player.y - 50 && Math.abs(dx) < 150 && player.isGrounded) {
                if (Math.random() < currentSettings.jumpChance) {
                    this.input.keys[player.controls.up] = true;
                }
            }
        }

        // Kick logic
        // Hard/Impossible mode kicks more aggressively
        let kickDist = 140;
        if (this.difficulty === 'hard') kickDist = 160;
        if (this.difficulty === 'impossible') kickDist = 200; // Larger kick range

        if (dist < kickDist && ball.x < player.x && player.kickCooldown <= 0) {
            if (Math.random() < currentSettings.kickChance) {
                player.kick();
            }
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
