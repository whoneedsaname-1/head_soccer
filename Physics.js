/**
 * Physics Engine
 * Handles collisions and movement updates
 */
class Physics {
    constructor(params) {
        this.gravity = params.gravity || 0.5;
        this.friction = params.friction || 0.96; // Reduced friction (was 0.8) for better rolling
        this.airResistance = params.airResistance || 0.985; // Air resistance to prevent "teleporting" feel
        this.groundY = params.groundY || 500;
        this.wallLeft = params.wallLeft || 0;
        this.wallRight = params.wallRight || 1280;
        this.ceiling = params.ceiling || -1000; // Allow high jumps

        // Dynamic Goal Heights (Default 200px from ground)
        this.leftGoalHeight = 200;
        this.rightGoalHeight = 200;
    }

    applyGravity(entity) {
        entity.vy += this.gravity;
    }

    applyPhysics(entity) {
        this.applyGravity(entity);

        // Apply Air Resistance
        entity.vx *= this.airResistance;
        entity.vy *= this.airResistance;

        entity.x += entity.vx;
        entity.y += entity.vy;

        // Ground Collision
        if (entity.y + entity.radius > this.groundY) {
            entity.y = this.groundY - entity.radius;
            entity.vy *= -entity.restitution; // Bounce
            entity.vx *= this.friction; // Ground friction

            // Stop micro-bouncing
            if (Math.abs(entity.vy) < this.gravity * 2) {
                entity.vy = 0;
            }
        }

        // Wall Collisions

        // Check if entity is the ball and is below crossbar (in goal mouth)
        // Note: Goal mouth is below the crossbar Y (which is groundY - goalHeight)
        // Wait, crossbarHeight was Y coordinate. Let's calculate it.
        const leftCrossbarY = this.groundY - this.leftGoalHeight;
        const rightCrossbarY = this.groundY - this.rightGoalHeight;

        const inLeftGoal = entity.type === 'ball' && entity.y > leftCrossbarY;
        const inRightGoal = entity.type === 'ball' && entity.y > rightCrossbarY;

        if (entity.x - entity.radius < this.wallLeft) {
            if (!inLeftGoal) {
                entity.x = this.wallLeft + entity.radius;
                entity.vx *= -entity.restitution;
            }
        } else if (entity.x + entity.radius > this.wallRight) {
            if (!inRightGoal) {
                entity.x = this.wallRight - entity.radius;
                entity.vx *= -entity.restitution;
            }
        }

        // Ceiling Collision
        if (entity.y - entity.radius < this.ceiling) {
            entity.y = this.ceiling + entity.radius;
            entity.vy *= -entity.restitution;
        }
    }

    checkCircleCollision(c1, c2) {
        const dx = c2.x - c1.x;
        const dy = c2.y - c1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < c1.radius + c2.radius) {
            return {
                collision: true,
                dx: dx,
                dy: dy,
                distance: distance,
                overlap: (c1.radius + c2.radius) - distance
            };
        }
        return { collision: false };
    }

    resolveCircleCollision(c1, c2, collisionInfo) {
        if (!collisionInfo.collision) return;

        // Normalize collision vector
        const nx = collisionInfo.dx / collisionInfo.distance;
        const ny = collisionInfo.dy / collisionInfo.distance;

        // Move circles apart to resolve overlap (simple separation)
        const separationX = nx * collisionInfo.overlap * 0.5;
        const separationY = ny * collisionInfo.overlap * 0.5;

        // Adjust positions based on mass (assuming equal mass for now, or infinite mass for player vs ball)
        // If c1 is player (heavier/controlled) and c2 is ball (lighter)
        if (c1.type === 'player' && c2.type === 'ball') {
            c2.x += separationX * 2; // Move ball more
            c2.y += separationY * 2;
        } else if (c1.type === 'ball' && c2.type === 'player') {
            c1.x -= separationX * 2;
            c1.y -= separationY * 2;
        } else {
            c1.x -= separationX;
            c1.y -= separationY;
            c2.x += separationX;
            c2.y += separationY;
        }

        // Relative velocity
        const dvx = c2.vx - c1.vx;
        const dvy = c2.vy - c1.vy;

        // Velocity along normal
        const velAlongNormal = dvx * nx + dvy * ny;

        // Do not resolve if velocities are separating
        if (velAlongNormal > 0) return;

        // Restitution (bounciness) - min of both
        const e = Math.min(c1.restitution, c2.restitution);

        // Impulse scalar
        let j = -(1 + e) * velAlongNormal;
        j /= (1 / c1.mass + 1 / c2.mass);

        // Apply impulse
        const impulseX = j * nx;
        const impulseY = j * ny;

        // Apply to velocities
        // If player, we might want to impart EXTRA force (kick)
        let kickMultiplier = 1;
        if ((c1.type === 'player' || c2.type === 'player') && (c1.type === 'ball' || c2.type === 'ball')) {
            kickMultiplier = 1.5; // Extra bounce for fun
        }

        c1.vx -= (impulseX / c1.mass) * kickMultiplier;
        c1.vy -= (impulseY / c1.mass) * kickMultiplier;
        c2.vx += (impulseX / c2.mass) * kickMultiplier;
        c2.vy += (impulseY / c2.mass) * kickMultiplier;
    }
}
