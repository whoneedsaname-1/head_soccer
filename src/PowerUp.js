class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'freeze', 'speed', 'big_goal', 'small_goal'
        this.radius = 20;
        this.vy = 2; // Falling speed
        this.active = true;
    }

    update() {
        this.y += this.vy;
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Bubble background
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Icon/Symbol
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        let symbol = '?';
        let color = '#000';

        switch (this.type) {
            case 'freeze':
                symbol = '❄️';
                break;
            case 'speed':
                symbol = '⚡';
                break;
            case 'big_goal':
                symbol = '🥅+';
                color = 'green';
                break;
            case 'small_goal':
                symbol = '🥅-';
                color = 'red';
                break;
        }

        ctx.fillStyle = color;
        ctx.fillText(symbol, 0, 2);

        ctx.restore();
    }
}
