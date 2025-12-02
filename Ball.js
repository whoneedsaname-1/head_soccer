class Ball {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 25;
        this.restitution = 0.85; // Bouncy
        this.mass = 1; // Light
        this.type = 'ball';
        this.rotation = 0;
    }

    update(physics) {
        physics.applyPhysics(this);

        // Rotate based on velocity
        this.rotation += this.vx * 0.1;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Draw Ball Pattern (Classic Soccer)
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pentagons (Simplified)
        ctx.fillStyle = '#000';
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.arc(12 * Math.cos(i * Math.PI * 2 / 5), 12 * Math.sin(i * Math.PI * 2 / 5), 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
