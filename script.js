const cells = document.querySelectorAll('.cell');
const statusMessage = document.getElementById('statusMessage');
const restartBtn = document.getElementById('restartBtn');
const scoreXElement = document.getElementById('scoreX');
const scoreOElement = document.getElementById('scoreO');
const scoreDrawsElement = document.getElementById('scoreDraws');
const themeToggle = document.getElementById('themeToggle');
const aiToggle = document.getElementById('aiToggle');
const scoreboardX = document.querySelector('.score-card.player-x');
const scoreboardO = document.querySelector('.score-card.player-o');
const moonIcon = document.getElementById('moonIcon');
const sunIcon = document.getElementById('sunIcon');
const canvas = document.getElementById('confetti');
const ctx = canvas.getContext('2d');

let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = true;
let scores = { X: 0, O: 0, Draws: 0 };
let vsAI = false;
let autoRestartTimeout = null;

const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

// Audio Context setup
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

function playTone(freq, type, duration, vol=0.05) {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = type;
    oscillator.frequency.value = freq;
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    oscillator.stop(audioCtx.currentTime + duration);
}

function playMoveSound() { playTone(440 * (currentPlayer === 'X' ? 1.2 : 1), 'sine', 0.1); }
function playWinSound() { 
    playTone(523.25, 'triangle', 0.1); 
    setTimeout(() => playTone(659.25, 'triangle', 0.1), 100);
    setTimeout(() => playTone(783.99, 'triangle', 0.3), 200);
}
function playDrawSound() {
    playTone(300, 'square', 0.2);
    setTimeout(() => playTone(250, 'square', 0.3), 200);
}

// Initialization and Event Listeners
function init() {
    cells.forEach(cell => cell.addEventListener('click', handleCellClick));
    restartBtn.addEventListener('click', restartGame);
    themeToggle.addEventListener('click', toggleTheme);
    aiToggle.addEventListener('change', (e) => {
        vsAI = e.target.checked;
        restartGame();
    });
    
    updateStatusMessage();
    updateScoreboardActive();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
}

function handleCellClick(e) {
    const cell = e.target;
    const index = parseInt(cell.getAttribute('data-index'));

    if (board[index] !== '' || !gameActive) return;

    makeMove(index);

    if (gameActive && vsAI && currentPlayer === 'O') {
        setTimeout(makeAIMove, 500); // slight delay for realism
    }
}

function makeMove(index) {
    board[index] = currentPlayer;
    const cell = document.querySelector(`[data-index="${index}"]`);
    cell.textContent = currentPlayer;
    cell.classList.add(currentPlayer.toLowerCase());
    
    playMoveSound();
    checkWinOrDraw();
    
    if (gameActive) {
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        updateStatusMessage();
        updateScoreboardActive();
    }
}

function checkWinOrDraw() {
    let roundWon = false;
    let winningCells = [];

    for (let i = 0; i < winningConditions.length; i++) {
        const [a, b, c] = winningConditions[i];
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            roundWon = true;
            winningCells = [a, b, c];
            break;
        }
    }

    if (roundWon) {
        statusMessage.textContent = `Player ${currentPlayer} Wins!`;
        statusMessage.className = `status-${currentPlayer.toLowerCase()}`;
        scores[currentPlayer]++;
        updateScores();
        gameActive = false;
        
        winningCells.forEach(index => {
            document.querySelector(`[data-index="${index}"]`).classList.add('winner');
        });
        
        playWinSound();
        startConfetti();
        
        // Auto restart after 3 seconds
        autoRestartTimeout = setTimeout(restartGame, 3000);
        return;
    }

    if (!board.includes('')) {
        statusMessage.textContent = "It's a Draw!";
        statusMessage.className = 'status-draw';
        scores.Draws++;
        updateScores();
        gameActive = false;
        playDrawSound();
        
        // Auto restart after 3 seconds
        autoRestartTimeout = setTimeout(restartGame, 3000);
        return;
    }
}

function updateStatusMessage() {
    statusMessage.textContent = `Player ${currentPlayer}'s Turn`;
    statusMessage.className = `status-${currentPlayer.toLowerCase()}`;
}

function updateScoreboardActive() {
    scoreboardX.classList.toggle('active', currentPlayer === 'X');
    scoreboardO.classList.toggle('active', currentPlayer === 'O');
}

function updateScores() {
    scoreXElement.textContent = scores.X;
    scoreOElement.textContent = scores.O;
    scoreDrawsElement.textContent = scores.Draws;
}

function restartGame() {
    if (autoRestartTimeout) {
        clearTimeout(autoRestartTimeout);
        autoRestartTimeout = null;
    }
    
    board = ['', '', '', '', '', '', '', '', ''];
    currentPlayer = 'X';
    gameActive = true;
    cells.forEach(cell => {
        cell.textContent = '';
        cell.className = 'cell';
    });
    stopConfetti();
    updateStatusMessage();
    updateScoreboardActive();
    
    // In case AI config was toggled and AI plays X, but here X is always human
}

function makeAIMove() {
    if (!gameActive) return;
    
    const emptyIndices = board.map((val, idx) => val === '' ? idx : null).filter(val => val !== null);
    if (emptyIndices.length === 0) return;

    let move = getWinningMove('O') ?? getWinningMove('X');
    
    if (move === null) {
        if (board[4] === '') {
            move = 4; // center
        } else {
            const corners = [0, 2, 6, 8].filter(i => emptyIndices.includes(i));
            if (corners.length > 0) {
                move = corners[Math.floor(Math.random() * corners.length)];
            } else {
                move = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
            }
        }
    }

    if (move !== null && move !== undefined) {
        makeMove(move);
    }
}

function getWinningMove(player) {
    for (let i = 0; i < winningConditions.length; i++) {
        const [a, b, c] = winningConditions[i];
        if (board[a] === player && board[b] === player && board[c] === '') return c;
        if (board[a] === player && board[c] === player && board[b] === '') return b;
        if (board[b] === player && board[c] === player && board[a] === '') return a;
    }
    return null;
}

function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
    if (isDark) {
        moonIcon.style.display = 'block';
        sunIcon.style.display = 'none';
    } else {
        moonIcon.style.display = 'none';
        sunIcon.style.display = 'block';
    }
}

// Confetti Effect
let particles = [];
let confettiActive = false;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function createParticles() {
    const colors = ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
    for (let i = 0; i < 120; i++) {
        particles.push({
            x: canvas.width / 2,
            y: canvas.height + 20,
            r: Math.random() * 6 + 2,
            dx: Math.random() * 20 - 10,
            dy: Math.random() * -20 - 10,
            color: colors[Math.floor(Math.random() * colors.length)],
            tilt: Math.random() * 10 - 10,
            tiltAngleInc: (Math.random() * 0.07) + 0.05,
            tiltAngle: 0
        });
    }
}

function drawParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p, i) => {
        p.tiltAngle += p.tiltAngleInc;
        p.y += (Math.cos(p.tiltAngle) + 1 + p.r / 2) / 2;
        p.x += Math.sin(p.tiltAngle) * 2;
        p.dy += 0.4; // gravity
        p.x += p.dx;
        p.y += p.dy;

        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r);
        ctx.stroke();

        if (p.y > canvas.height + 50 || p.x < -50 || p.x > canvas.width + 50) {
            particles.splice(i, 1);
        }
    });

    if (particles.length > 0 && confettiActive) {
        requestAnimationFrame(drawParticles);
    }
}

function startConfetti() {
    confettiActive = true;
    createParticles();
    drawParticles();
}

function stopConfetti() {
    confettiActive = false;
    particles = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// Start app
init();
