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
        this.lastKicker = null; // 'p1' or 'p2' or null
        this.isSuper = false;
        this.trail = [];
    }

    update(physics) {
        physics.applyPhysics(this);

        // Rotate based on velocity
        this.rotation += this.vx * 0.1;

        // Trail Logic
        if (this.isSuper || Math.abs(this.vx) > 15 || Math.abs(this.vy) > 15) {
            this.trail.push({ x: this.x, y: this.y, alpha: 1.0 });
            if (this.trail.length > 10) this.trail.shift();
        } else {
            this.trail = [];
        }
    }

    draw(ctx) {
        // Draw Trail
        if (this.trail.length > 0) {
            ctx.save();
            for (let i = 0; i < this.trail.length; i++) {
                const p = this.trail[i];
                p.alpha -= 0.1;
                if (p.alpha <= 0) continue;

                ctx.beginPath();
                ctx.arc(p.x, p.y, this.radius * (i / this.trail.length), 0, Math.PI * 2);
                ctx.fillStyle = this.isSuper ? `rgba(255, 69, 0, ${p.alpha})` : `rgba(255, 255, 255, ${p.alpha * 0.5})`; // Fire for super, white for fast
                ctx.fill();
            }
            ctx.restore();
        }

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Glow if Super
        if (this.isSuper) {
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#ff4500'; // Orange-Red Glow
        }

        // Draw Ball Pattern (Classic Soccer)
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.isSuper ? '#ffeb3b' : '#fff'; // Yellowish if super
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pentagons (Simplified)
        ctx.fillStyle = this.isSuper ? '#d35400' : '#000'; // Reddish pentagons if super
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
