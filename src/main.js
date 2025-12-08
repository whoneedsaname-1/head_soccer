// Imports removed for file:// compatibility

window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const game = new Game(canvas);

    // UI Elements
    const mainMenu = document.getElementById('main-menu');
    const hud = document.getElementById('hud');
    const gameOverScreen = document.getElementById('game-over');
    // const startBtn = document.getElementById('start-btn'); // Removed
    const restartBtn = document.getElementById('restart-btn');
    const winnerText = document.getElementById('winner-text');

    // Event Listeners
    const difficultyMenu = document.getElementById('difficulty-menu');
    const diffButtons = document.querySelectorAll('.btn-diff');

    // Event Listeners
    const btn1P = document.getElementById('btn-1p');
    const btn2P = document.getElementById('btn-2p');

    // 1 Player Flow: Main -> Difficulty -> Game (AI=True)
    btn1P.addEventListener('click', () => {
        game.isAIEnabled = true;

        // 1P Controls: P1 = Arrows + Space
        game.setControls({
            left: 'ArrowLeft',
            right: 'ArrowRight',
            up: 'ArrowUp',
            kick: 'Space'
        }, null);

        mainMenu.classList.remove('active');
        mainMenu.classList.add('hidden');

        difficultyMenu.classList.remove('hidden');
        difficultyMenu.classList.add('active');
    });

    // 2 Player Flow: Main -> Game (AI=False)
    btn2P.addEventListener('click', () => {
        game.isAIEnabled = false;
        // Set Default speed for PvP
        if (game.p2) game.p2.speed = 9;

        // 2P Controls: P1 = WASD + V, P2 = Arrows + Period
        game.setControls({
            left: 'KeyA',
            right: 'KeyD',
            up: 'KeyW',
            kick: 'KeyV'
        }, {
            left: 'ArrowLeft',
            right: 'ArrowRight',
            up: 'ArrowUp',
            kick: 'Period'
        });

        mainMenu.classList.remove('active');
        mainMenu.classList.add('hidden');

        hud.classList.remove('hidden');
        hud.classList.add('active');

        game.start();
    });

    // --- TOURNAMENT MODE ---
    const btnTournament = document.getElementById('btn-tournament');
    const tournamentScreen = document.getElementById('tournament-screen');
    const btnNextMatch = document.getElementById('btn-next-match');
    const bracketCols = [
        document.getElementById('bracket-round-0'),
        document.getElementById('bracket-round-1'),
        document.getElementById('bracket-round-2')
    ];
    const roundMessage = document.getElementById('round-message');

    let tournament = new Tournament();
    let isTournamentMode = false;

    btnTournament.addEventListener('click', () => {
        isTournamentMode = true;
        tournament.generateBracket();
        updateBracketUI();

        mainMenu.classList.remove('active');
        mainMenu.classList.add('hidden');
        tournamentScreen.classList.remove('hidden');
        tournamentScreen.classList.add('active');
    });

    btnNextMatch.addEventListener('click', () => {
        if (tournament.isTournamentOver()) {
            // Back to main menu
            tournamentScreen.classList.remove('active');
            tournamentScreen.classList.add('hidden');
            mainMenu.classList.remove('hidden');
            mainMenu.classList.add('active');
            return;
        }

        const match = tournament.getCurrentMatch();
        if (match) {
            // Player's turn to play
            game.isAIEnabled = true;
            // Set difficulty based on bot skill? Or just Medium/Hard?
            // Let's map skill 1-10 to difficulty
            const enemySkill = match.p1.isPlayer ? match.p2.skill : match.p1.skill;
            let diff = 'easy';
            if (enemySkill > 4) diff = 'medium';
            if (enemySkill > 8) diff = 'hard';
            game.setDifficulty(diff);

            // 1P Controls
            game.setControls({
                left: 'ArrowLeft',
                right: 'ArrowRight',
                up: 'ArrowUp',
                kick: 'Space'
            }, null);

            tournamentScreen.classList.remove('active');
            tournamentScreen.classList.add('hidden');

            hud.classList.remove('hidden');
            hud.classList.add('active');

            game.reset(); // RESET STATE (Time, Score)
            game.start();
        } else {
            // Should not happen if logic is correct, but safe fallback
            tournament.playRound(false);
            updateBracketUI();
        }
    });

    function updateBracketUI() {
        // Render Bracket
        for (let i = 0; i < 3; i++) {
            const col = bracketCols[i];
            col.innerHTML = '';
            const rounds = tournament.bracket[i] || [];

            rounds.forEach(match => {
                const box = document.createElement('div');
                box.className = 'match-box';

                // Highlight player's match
                if (!match.winner && (match.p1.isPlayer || match.p2.isPlayer)) {
                    box.classList.add('active-match');
                }

                const p1Class = match.p1.isPlayer ? 'is-me' : '';
                const p2Class = match.p2.isPlayer ? 'is-me' : '';

                let p1Status = '';
                let p2Status = '';

                if (match.winner) {
                    p1Status = match.winner === match.p1 ? 'winner' : 'loser';
                    p2Status = match.winner === match.p2 ? 'winner' : 'loser';
                }

                box.innerHTML = `
                    <div class="player-name ${p1Class} ${p1Status}">${match.p1.name} <small>(${match.p1.skill})</small></div>
                    <div style="font-size: 0.8rem; opacity: 0.5;">VS</div>
                    <div class="player-name ${p2Class} ${p2Status}">${match.p2.name} <small>(${match.p2.skill})</small></div>
                `;
                col.appendChild(box);
            });
        }

        // Message
        if (tournament.isTournamentOver()) {
            if (tournament.didPlayerWinTournament()) {
                roundMessage.textContent = "🏆 CHAMPION! YOU WON THE TOURNAMENT! 🏆";
                roundMessage.style.color = '#2ecc71';
            } else {
                roundMessage.textContent = "You were eliminated. Game Over.";
                roundMessage.style.color = '#e74c3c';
            }
            btnNextMatch.textContent = "Back to Menu";
        } else {
            const match = tournament.getCurrentMatch();
            roundMessage.textContent = `Next Match: You vs ${match.p1.isPlayer ? match.p2.name : match.p1.name}`;
            btnNextMatch.textContent = "Start Match";
        }
    }

    diffButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const level = e.target.dataset.level;
            game.setDifficulty(level);

            difficultyMenu.classList.remove('active');
            difficultyMenu.classList.add('hidden');

            hud.classList.remove('hidden');
            hud.classList.add('active');

            game.start();
        });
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

        if (isTournamentMode) {
            // Determine result
            // Player is P1 in game
            const playerWon = (winner === 'Player 1');
            tournament.playRound(playerWon);
            updateBracketUI();

            tournamentScreen.classList.remove('hidden');
            tournamentScreen.classList.add('active');
        } else {
            gameOverScreen.classList.remove('hidden');
            gameOverScreen.classList.add('active');
        }
    });
});
