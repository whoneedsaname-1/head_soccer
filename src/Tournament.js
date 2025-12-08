class Tournament {
    constructor() {
        this.participants = [];
        this.bracket = []; // Array of rounds (Quarter, Semi, Final)
        this.currentRoundIndex = 0;
        this.playerIsActive = true;
    }

    generateBracket() {
        // 1. Create Participants
        this.participants = [
            { name: "You", skill: 10, isPlayer: true, color: '#3498db' },
            { name: "Sticky Feet", skill: 2, isPlayer: false, color: '#95a5a6' }, // Was Noob
            { name: "Grass Roller", skill: 4, isPlayer: false, color: '#f1c40f' }, // Was Amateur
            { name: "Net Buster", skill: 6, isPlayer: false, color: '#e67e22' }, // Was Pro
            { name: "Golden Boot", skill: 8, isPlayer: false, color: '#e74c3c' }, // Was Elite
            { name: "Goal Machine", skill: 9, isPlayer: false, color: '#8e44ad' }, // Was Master
            { name: "The Goat", skill: 10, isPlayer: false, color: '#2c3e50' }, // Was Legend
            { name: "Soccer God", skill: 11, isPlayer: false, color: '#000000' } // Was God
        ];

        // Shuffle AI only (keep player at index 0 or random?)
        // Let's keep "You" fixed at slot 0 for simplicity of the tree, 
        // or shuffle everyone but ensure "You" is tracked.
        // Let's simple shuffle everyone for fairness in bracket placement
        // But to ensure we play, we can just track the object.
        this.shuffle(this.participants);

        // 2. Setup Quarter Finals (4 matches)
        const round1 = [];
        for (let i = 0; i < 8; i += 2) {
            round1.push({
                p1: this.participants[i],
                p2: this.participants[i + 1],
                winner: null
            });
        }

        this.bracket = [round1]; // Round 1 initialized
        this.currentRoundIndex = 0;
        this.playerIsActive = true;
    }

    shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    getCurrentMatch() {
        const round = this.bracket[this.currentRoundIndex];
        return round.find(match => match.p1.isPlayer || match.p2.isPlayer);
    }

    playRound(playerWon) {
        // Logic to simulate the whole round
        const currentRoundMatches = this.bracket[this.currentRoundIndex];
        const nextRoundMatches = [];

        // 1. Determine winners for current round
        currentRoundMatches.forEach(match => {
            if (match.p1.isPlayer || match.p2.isPlayer) {
                // This is the player's match
                if (playerWon) {
                    match.winner = match.p1.isPlayer ? match.p1 : match.p2;
                } else {
                    match.winner = match.p1.isPlayer ? match.p2 : match.p1;
                    this.playerIsActive = false;
                }
            } else {
                // AI vs AI Simulation
                // Higher skill has higher chance, but add some randomness
                const totalSkill = match.p1.skill + match.p2.skill;
                const r = Math.random() * totalSkill;
                if (r < match.p1.skill) {
                    match.winner = match.p1;
                } else {
                    match.winner = match.p2;
                }
            }
        });

        // 2. Prepare Next Round (if not final)
        if (this.currentRoundIndex < 2) { // 0=Quarter, 1=Semi, 2=Final
            // Pair winners: Match 0 vs Match 1, Match 2 vs Match 3
            for (let i = 0; i < currentRoundMatches.length; i += 2) {
                const m1 = currentRoundMatches[i];
                const m2 = currentRoundMatches[i + 1];
                nextRoundMatches.push({
                    p1: m1.winner,
                    p2: m2.winner,
                    winner: null
                });
            }
            this.bracket.push(nextRoundMatches);
            this.currentRoundIndex++;
        }
    }

    isTournamentOver() {
        // Over if player lost OR current round is final and we have a winner
        if (!this.playerIsActive) return true;
        // Check if final round has a winner
        if (this.bracket[2] && this.bracket[2][0] && this.bracket[2][0].winner) return true;
        return false;
    }

    didPlayerWinTournament() {
        if (!this.bracket[2]) return false;
        const finalMatch = this.bracket[2][0];
        return finalMatch.winner && finalMatch.winner.isPlayer;
    }
}
