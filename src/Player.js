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

        this.shoeAngle = 0;
        this.isKicking = false;
        this.kickCooldown = 0;

        // Injury/Stun
        this.hitCount = 0;
        this.isStunned = false;
        this.stunTimer = 0;

        this.hasHitBall = false;

        // Super Shot
        this.energy = 0;
        this.maxEnergy = 100;
    }

    update(input, physics) {
        // Handle Stun
        if (this.isStunned) {
            this.stunTimer--;
            if (this.stunTimer <= 0) {
                this.isStunned = false;
                this.hitCount = 0; // Reset hits after recovery
            }
            // Apply physics but skip controls
            physics.applyPhysics(this);
            // Check ground
            if (this.y >= physics.groundY - this.radius - 1) {
                this.isGrounded = true;
            } else {
                this.isGrounded = false;
            }
            return;
        }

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

    checkKickCollision(ball) {
        // Simple sector check or offset circle check
        // Let's use an offset circle for the foot
        const kickDir = this.isPlayer1 ? 1 : -1;
        const footX = this.x + (50 * kickDir); // Offset forward
        const footY = this.y + 30; // Offset down
        const footRadius = 75; // Increased hit area again (was 65)

        const dx = ball.x - footX;
        const dy = ball.y - footY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < footRadius + ball.radius) {
            return true;
        }
        return false;
    }

    addEnergy(amount) {
        this.energy += amount;
        if (this.energy > this.maxEnergy) this.energy = this.maxEnergy;
    }

    kick(ball) {
        this.isKicking = true;
        this.kickCooldown = 20;
        this.shoeAngle = -0.5; // Wind up
        this.hasHitBall = false; // Reset hit flag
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

        ctx.stroke();

        // Draw Face (Eyes)
        ctx.fillStyle = this.isStunned ? '#555' : '#000'; // Grey eyes if stunned
        const eyeOffset = this.isPlayer1 ? 15 : -15;
        ctx.beginPath();
        // X eyes if stunned
        if (this.isStunned) {
            ctx.moveTo(eyeOffset - 3, -23);
            ctx.lineTo(eyeOffset + 3, -17);
            ctx.moveTo(eyeOffset + 3, -23);
            ctx.lineTo(eyeOffset - 3, -17);
            ctx.lineWidth = 2;
            ctx.stroke();
        } else {
            ctx.arc(eyeOffset, -20, 5, 0, Math.PI * 2);
            ctx.fill();
        }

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
        ctx.restore();
    }
}
