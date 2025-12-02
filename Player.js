class Player {
    constructor(x, y, color, controls, isPlayer1 = true) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 40; // Head radius
        this.color = color;
        this.controls = controls;
        this.isPlayer1 = isPlayer1;

        this.speed = 9; // Faster movement
        this.jumpForce = -15;
        this.restitution = 0.2; // Low bounce for player
        this.mass = 10; // Heavy
        this.type = 'player';

        this.isGrounded = false;

        // Shoe/Kick properties
        this.shoeAngle = 0;
        this.isKicking = false;
        this.kickCooldown = 0;
    }

    update(input, physics) {
        // Horizontal Movement
        if (input.keys[this.controls.left]) {
            this.vx = -this.speed;
        } else if (input.keys[this.controls.right]) {
            this.vx = this.speed;
        } else {
            this.vx = 0;
        }

        // Jump
        if (input.keys[this.controls.up] && this.isGrounded) {
            this.vy = this.jumpForce;
            this.isGrounded = false;
        }

        // Kick state management
        if (this.kickCooldown > 0) this.kickCooldown--;
        if (this.isKicking) {
            this.shoeAngle += 0.5; // Swing leg
            if (this.shoeAngle > 1.5) { // End kick
                this.isKicking = false;
                this.shoeAngle = 0;
            }
        }

        // Apply Physics
        physics.applyPhysics(this);

        // Check ground status (simple check based on y)
        if (this.y >= physics.groundY - this.radius - 1) {
            this.isGrounded = true;
        } else {
            this.isGrounded = false;
        }
    }

    kick(ball) {
        this.isKicking = true;
        this.kickCooldown = 20; // Faster cooldown (was 30)
        this.shoeAngle = -0.5; // Wind up

        // Check immediate collision if ball is provided
        if (ball) {
            this.checkKickCollision(ball);
        }
    }

    checkKickCollision(ball) {
        // Simple sector check or offset circle check
        // Let's use an offset circle for the foot
        const kickDir = this.isPlayer1 ? 1 : -1;
        const footX = this.x + (50 * kickDir); // Offset forward
        const footY = this.y + 30; // Offset down
        const footRadius = 65; // Larger hit area (was 55)

        const dx = ball.x - footX;
        const dy = ball.y - footY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < footRadius + ball.radius) {
            // HIT!
            // Calculate force vector
            const angle = Math.atan2(ball.y - this.y, ball.x - this.x);
            const force = 36; // Stronger kick (was 32)

            ball.vx = Math.cos(angle) * force;
            ball.vy = Math.sin(angle) * force - 12; // More lift (was -8)
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Draw Body (Simple small body below head)
        ctx.fillStyle = this.color;
        ctx.fillRect(-15, 10, 30, 35); // Shorter body (was 50)

        // Draw Head (Raised)
        ctx.beginPath();
        ctx.arc(0, -15, this.radius, 0, Math.PI * 2); // Raised by 15px
        ctx.fillStyle = '#ffccaa'; // Skin tone
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw Face (Eyes)
        ctx.fillStyle = '#000';
        const eyeOffset = this.isPlayer1 ? 15 : -15;
        ctx.beginPath();
        ctx.arc(eyeOffset, -20, 5, 0, Math.PI * 2); // Eyes raised (was -5)
        ctx.fill();

        // Draw Shoe (Procedural Sneaker)
        ctx.save();
        // Pivot point for leg (Raised)
        ctx.translate(0, 45); // Raised pivot
        const kickDir = this.isPlayer1 ? 1 : -1;
        ctx.rotate(this.shoeAngle * kickDir);

        // Flip for Player 2
        if (!this.isPlayer1) {
            ctx.scale(-1, 1);
        }

        // Draw Sneaker
        // Offset to align with leg pivot
        const shoeX = -10;
        const shoeY = -5;
        const shoeScale = 1.2;

        ctx.translate(shoeX, shoeY);
        ctx.scale(shoeScale, shoeScale);

        // Main Shoe Body
        ctx.beginPath();
        ctx.moveTo(0, 0); // Heel top
        ctx.quadraticCurveTo(-5, 15, 0, 25); // Heel back
        ctx.lineTo(35, 25); // Sole line
        ctx.quadraticCurveTo(45, 25, 50, 15); // Toe tip
        ctx.quadraticCurveTo(40, 0, 15, 5); // Upper foot / tongue area
        ctx.lineTo(0, 0); // Back to heel top
        ctx.fillStyle = this.isPlayer1 ? '#333' : '#333'; // Dark shoe base
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Sole / Cleats
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.rect(5, 25, 5, 5); // Back stud
        ctx.rect(35, 25, 5, 5); // Front stud
        ctx.fill();

        // Stripe / Detail
        ctx.beginPath();
        ctx.moveTo(15, 10);
        ctx.lineTo(35, 15);
        ctx.strokeStyle = this.color; // Match player color
        ctx.lineWidth = 3;
        ctx.stroke();

        // Laces
        ctx.beginPath();
        ctx.moveTo(12, 5);
        ctx.lineTo(18, 5);
        ctx.moveTo(13, 8);
        ctx.lineTo(19, 8);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();

        ctx.restore();
    }
}
