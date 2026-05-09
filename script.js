class SnakeGame {
    constructor() {
        this.boardSize = 20;
        this.snake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
        this.direction = { x: 0, y: -1 };
        this.nextDirection = { x: 0, y: -1 };
        this.food = null;
        this.score = 0;
        this.highScore = localStorage.getItem('snake-3d-highscore') || 0;
        this.gameSpeed = 150;
        this.isPaused = false;
        this.isRunning = false;
        this.lastTime = 0;
        this.fruits = ['🍎', '🍓', '🍉', '🍒', '🍊', '🍍', '🥝'];
        this.audioCtx = null;

        // DOM Elements
        this.snakeContainer = document.getElementById('snake-container');
        this.foodContainer = document.getElementById('food-container');
        this.scoreEl = document.getElementById('current-score');
        this.highScoreEl = document.getElementById('high-score');
        this.boardEl = document.getElementById('game-board-3d');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.finalScoreEl = document.getElementById('final-score');
        this.finalLengthEl = document.getElementById('final-length');
        this.themeSwitch = document.getElementById('theme-switch');

        this.init();
    }

    init() {
        this.highScoreEl.textContent = this.highScore.toString().padStart(3, '0');
        this.setupEventListeners();
        this.setupParallax();
        this.createGrid();
        this.spawnFood();
    }

    setupEventListeners() {
        // Keyboard Controls
        window.addEventListener('keydown', (e) => {
            switch (e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    if (this.direction.y === 0) this.nextDirection = { x: 0, y: -1 };
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    if (this.direction.y === 0) this.nextDirection = { x: 0, y: 1 };
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    if (this.direction.x === 0) this.nextDirection = { x: -1, y: 0 };
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    if (this.direction.x === 0) this.nextDirection = { x: 1, y: 0 };
                    break;
                case ' ':
                    this.togglePause();
                    break;
            }
        });

        // UI Buttons
        document.getElementById('start-btn').onclick = () => this.startGame();
        document.getElementById('restart-btn').onclick = () => this.startGame();
        document.getElementById('pause-btn').onclick = () => this.togglePause();

        // Theme Toggle
        this.themeSwitch.onchange = (e) => {
            document.body.setAttribute('data-theme', e.target.checked ? 'pastel' : 'dark');
        };

        // Mobile D-Pad
        document.getElementById('move-up').onclick = () => { if (this.direction.y === 0) this.nextDirection = { x: 0, y: -1 }; };
        document.getElementById('move-down').onclick = () => { if (this.direction.y === 0) this.nextDirection = { x: 0, y: 1 }; };
        document.getElementById('move-left').onclick = () => { if (this.direction.x === 0) this.nextDirection = { x: -1, y: 0 }; };
        document.getElementById('move-right').onclick = () => { if (this.direction.x === 0) this.nextDirection = { x: 1, y: 0 }; };

        // Swipe Controls for Mobile
        let touchStartX = 0;
        let touchStartY = 0;
        window.addEventListener('touchstart', e => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        });
        window.addEventListener('touchend', e => {
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            if (Math.abs(dx) > Math.abs(dy)) {
                if (Math.abs(dx) > 30) {
                    if (dx > 0 && this.direction.x === 0) this.nextDirection = { x: 1, y: 0 };
                    else if (dx < 0 && this.direction.x === 0) this.nextDirection = { x: -1, y: 0 };
                }
            } else {
                if (Math.abs(dy) > 30) {
                    if (dy > 0 && this.direction.y === 0) this.nextDirection = { x: 0, y: 1 };
                    else if (dy < 0 && this.direction.y === 0) this.nextDirection = { x: 0, y: -1 };
                }
            }
        });
    }

    setupParallax() {
        window.addEventListener('mousemove', (e) => {
            if (!this.isRunning) return;
            const x = (e.clientX / window.innerWidth - 0.5) * 20;
            const y = (e.clientY / window.innerHeight - 0.5) * 20;
            
            // Base rotation + mouse tilt
            const rotX = 55 + (y * 0.5);
            const rotZ = x;
            this.boardEl.style.transform = `rotateX(${rotX}deg) rotateZ(${rotZ}deg)`;
        });
    }

    createGrid() {
        const grid = document.getElementById('grid-base');
        grid.innerHTML = '';
        for (let i = 0; i < this.boardSize * this.boardSize; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            grid.appendChild(cell);
        }
    }

    startGame() {
        this.snake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
        this.direction = { x: 0, y: -1 };
        this.nextDirection = { x: 0, y: -1 };
        this.score = 0;
        this.gameSpeed = 150;
        this.isRunning = true;
        this.isPaused = false;
        
        this.scoreEl.textContent = '000';
        this.startScreen.classList.remove('active');
        this.gameOverScreen.classList.remove('active');
        
        this.spawnFood();
        this.updateSnakeDisplay();
        
        requestAnimationFrame((t) => this.gameLoop(t));
    }

    togglePause() {
        if (!this.isRunning) return;
        this.isPaused = !this.isPaused;
        const btn = document.getElementById('pause-btn');
        btn.innerHTML = this.isPaused ? 
            '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>' : 
            '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';
    }

    spawnFood() {
        let newFood;
        while (true) {
            newFood = {
                x: Math.floor(Math.random() * this.boardSize),
                y: Math.floor(Math.random() * this.boardSize)
            };
            // Check if food is on snake
            const onSnake = this.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
            if (!onSnake) break;
        }
        this.food = newFood;
        this.updateFoodDisplay();
    }

    updateFoodDisplay() {
        this.foodContainer.innerHTML = '';
        const foodEl = document.createElement('div');
        foodEl.className = 'fruit';
        foodEl.textContent = this.fruits[Math.floor(Math.random() * this.fruits.length)];
        foodEl.style.left = `${this.food.x * (100 / this.boardSize)}%`;
        foodEl.style.top = `${this.food.y * (100 / this.boardSize)}%`;
        this.foodContainer.appendChild(foodEl);
    }

    updateSnakeDisplay() {
        const segments = this.snakeContainer.querySelectorAll('.snake-segment');
        
        // Match segment count
        if (segments.length < this.snake.length) {
            for (let i = segments.length; i < this.snake.length; i++) {
                const segEl = document.createElement('div');
                segEl.className = `snake-segment ${i === 0 ? 'head' : ''}`;
                this.snakeContainer.appendChild(segEl);
            }
        } else if (segments.length > this.snake.length) {
            for (let i = this.snake.length; i < segments.length; i++) {
                segments[i].remove();
            }
        }

        // Update positions
        const currentSegments = this.snakeContainer.querySelectorAll('.snake-segment');
        this.snake.forEach((segment, index) => {
            const segEl = currentSegments[index];
            segEl.style.left = `${segment.x * (100 / this.boardSize)}%`;
            segEl.style.top = `${segment.y * (100 / this.boardSize)}%`;
            
            // Add slight wiggle rotation based on index
            if (index > 0) {
                const angle = Math.sin(Date.now() / 200 + index * 0.5) * 5;
                segEl.style.transform = `translateZ(${index * -1}px) rotate(${angle}deg)`;
            } else {
                // Ensure head is always on top
                segEl.style.transform = `translateZ(5px)`;
            }
        });
    }

    gameLoop(timestamp) {
        if (!this.isRunning || this.isPaused) {
            if (this.isRunning) requestAnimationFrame((t) => this.gameLoop(t));
            return;
        }

        const elapsed = timestamp - this.lastTime;
        if (elapsed > this.gameSpeed) {
            this.lastTime = timestamp;
            this.move();
        }

        requestAnimationFrame((t) => this.gameLoop(t));
    }

    move() {
        this.direction = this.nextDirection;
        const head = { x: this.snake[0].x + this.direction.x, y: this.snake[0].y + this.direction.y };

        // Wall Collision
        if (head.x < 0 || head.x >= this.boardSize || head.y < 0 || head.y >= this.boardSize) {
            this.gameOver();
            return;
        }

        // Self Collision
        if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            this.gameOver();
            return;
        }

        this.snake.unshift(head);

        // Food Collision
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.scoreEl.textContent = this.score.toString().padStart(3, '0');
            if (this.score > this.highScore) {
                this.highScore = this.score;
                this.highScoreEl.textContent = this.highScore.toString().padStart(3, '0');
                localStorage.setItem('snake-3d-highscore', this.highScore);
            }
            this.gameSpeed = Math.max(70, 150 - Math.floor(this.score / 50) * 10);
            this.spawnFood();
            this.createParticles(head.x, head.y);
            this.playEatSound();
            
            // Pop effect on eating
            this.boardEl.style.animation = 'none';
            this.boardEl.offsetHeight; // Trigger reflow
            this.boardEl.style.animation = 'pop 0.2s ease-out';
        } else {
            this.snake.pop();
        }

        this.updateSnakeDisplay();
    }

    createParticles(x, y) {
        const particleCount = 10;
        const colors = ['#ff6bad', '#4ade80', '#fb7185', '#ffd700'];
        
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = `${x * (100 / this.boardSize)}%`;
            particle.style.top = `${y * (100 / this.boardSize)}%`;
            particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            
            const angle = Math.random() * Math.PI * 2;
            const velocity = 2 + Math.random() * 3;
            const vx = Math.cos(angle) * velocity;
            const vy = Math.sin(angle) * velocity;
            
            this.foodContainer.appendChild(particle);
            
            let pos = { x: 0, y: 0 };
            const startTime = Date.now();
            
            const animate = () => {
                const elapsed = Date.now() - startTime;
                if (elapsed > 1000) {
                    particle.remove();
                    return;
                }
                
                pos.x += vx;
                pos.y += vy;
                particle.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 20px) scale(${1 - elapsed/1000})`;
                particle.style.opacity = 1 - elapsed/1000;
                
                requestAnimationFrame(animate);
            };
            requestAnimationFrame(animate);
        }
    }

    gameOver() {
        this.isRunning = false;
        this.playGameOverSound();
        this.finalScoreEl.textContent = this.score;
        this.finalLengthEl.textContent = this.snake.length;
        this.gameOverScreen.classList.add('active');
        
        // Shake animation on game over
        document.getElementById('app').classList.add('shake');
        setTimeout(() => document.getElementById('app').classList.remove('shake'), 500);
    }

    initAudio() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playEatSound() {
        this.initAudio();
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, this.audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.1);
    }

    playGameOverSound() {
        this.initAudio();
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, this.audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, this.audioCtx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.5);
    }
}

// Global pop animation for feedback
const style = document.createElement('style');
style.textContent = `
    @keyframes pop {
        0% { transform: scale(1) rotateX(var(--board-rotate-x)); }
        50% { transform: scale(1.02) rotateX(var(--board-rotate-x)); }
        100% { transform: scale(1) rotateX(var(--board-rotate-x)); }
    }
    .shake {
        animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
    }
    @keyframes shake {
        10%, 90% { transform: translate3d(-1px, 0, 0); }
        20%, 80% { transform: translate3d(2px, 0, 0); }
        30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
        40%, 60% { transform: translate3d(4px, 0, 0); }
    }
`;
document.head.appendChild(style);

// Initialize game
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});
