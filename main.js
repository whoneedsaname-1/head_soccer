// Imports removed for file:// compatibility

window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const game = new Game(canvas);

    // UI Elements
    const mainMenu = document.getElementById('main-menu');
    const hud = document.getElementById('hud');
    const gameOverScreen = document.getElementById('game-over');
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const winnerText = document.getElementById('winner-text');

    // Event Listeners
    startBtn.addEventListener('click', () => {
        mainMenu.classList.remove('active');
        mainMenu.classList.add('hidden');

        hud.classList.remove('hidden');
        hud.classList.add('active');

        game.start();
    });

    restartBtn.addEventListener('click', () => {
        gameOverScreen.classList.remove('active');
        gameOverScreen.classList.add('hidden');

        hud.classList.remove('hidden');
        hud.classList.add('active');

        game.reset();
        game.start();
    });

    // Listen for game over event from the game instance
    window.addEventListener('game-over', (e) => {
        const winner = e.detail.winner;
        winnerText.textContent = winner === 'Draw' ? 'Draw!' : `Winner: ${winner}!`;

        hud.classList.remove('active');
        hud.classList.add('hidden');

        gameOverScreen.classList.remove('hidden');
        gameOverScreen.classList.add('active');
    });
});
