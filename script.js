class PuzzleDragonGame {
    constructor() {
        this.board = [];
        this.rows = 5;
        this.cols = 6;
        this.dropTypes = ['fire', 'water', 'wood', 'light', 'dark', 'heart'];
        this.dropSymbols = {
            'fire': '🔥',
            'water': '💧',
            'wood': '🌿',
            'light': '⭐',
            'dark': '🌙',
            'heart': '💖'
        };
        this.score = 0;
        this.moves = 30;
        this.selectedDrop = null;
        this.gameBoard = document.getElementById('gameBoard');
        this.scoreElement = document.getElementById('score');
        this.movesElement = document.getElementById('moves');
        this.gameOver = document.getElementById('gameOver');
        this.finalScore = document.getElementById('finalScore');
        this.isGameActive = true;
        this.isDragging = false;
        this.draggedDrop = null;
        this.comboCount = 0;
        this.audioContext = null;

        this.initializeGame();
        this.bindEvents();
        this.initializeAudio();
    }

    initializeGame() {
        this.createBoard();
        this.renderBoard();
        this.updateUI();
    }

    initializeAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    playMatchSound(comboLevel = 1) {
        if (!this.audioContext) return;

        // 基本周波数（コンボレベルに応じて上昇）
        const baseFreq = 200 + (comboLevel * 100);
        const duration = 0.3 + (comboLevel * 0.1);

        // オシレーターを作成
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        // 連鎖レベルに応じて音色を変化
        if (comboLevel === 1) {
            oscillator.type = 'sine';
        } else if (comboLevel <= 3) {
            oscillator.type = 'square';
        } else if (comboLevel <= 5) {
            oscillator.type = 'sawtooth';
        } else {
            oscillator.type = 'triangle';
        }

        // 周波数設定（上昇音階効果）
        oscillator.frequency.setValueAtTime(baseFreq, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, this.audioContext.currentTime + duration * 0.3);
        oscillator.frequency.exponentialRampToValueAtTime(baseFreq * 2, this.audioContext.currentTime + duration * 0.6);

        // 音量設定（フェードイン・フェードアウト）
        const volume = Math.min(0.1 + (comboLevel * 0.05), 0.3);
        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(volume, this.audioContext.currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        // 接続
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // 再生
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);

        // 高コンボ時の追加効果音
        if (comboLevel >= 3) {
            setTimeout(() => this.playBonusSound(comboLevel), 100);
        }
    }

    playBonusSound(comboLevel) {
        if (!this.audioContext || comboLevel < 3) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        // 高音のキラキラ音
        oscillator.type = 'sine';
        const freq = 800 + (comboLevel * 200);
        oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(freq * 2, this.audioContext.currentTime + 0.2);

        const volume = Math.min(0.05 + (comboLevel * 0.02), 0.15);
        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(volume, this.audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.3);

        // 超高コンボ時のドラムロール効果
        if (comboLevel >= 5) {
            this.playDrumRoll(comboLevel);
        }
    }

    playDrumRoll(comboLevel) {
        if (!this.audioContext || comboLevel < 5) return;

        const numBeats = Math.min(comboLevel, 8);
        for (let i = 0; i < numBeats; i++) {
            setTimeout(() => {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();

                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(60 + (i * 10), this.audioContext.currentTime);

                gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.05);

                oscillator.connect(gainNode);
                gainNode.connect(this.audioContext.destination);

                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.05);
            }, i * 50);
        }
    }

    createBoard() {
        this.board = [];
        for (let row = 0; row < this.rows; row++) {
            this.board[row] = [];
            for (let col = 0; col < this.cols; col++) {
                this.board[row][col] = this.getRandomDropType();
            }
        }
        // 初期状態でマッチがある場合は再生成
        while (this.findMatches().length > 0) {
            this.createBoard();
        }
    }

    getRandomDropType() {
        return this.dropTypes[Math.floor(Math.random() * this.dropTypes.length)];
    }

    renderBoard() {
        this.gameBoard.innerHTML = '';
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const dropElement = document.createElement('div');
                dropElement.classList.add('drop', this.board[row][col]);
                dropElement.textContent = this.dropSymbols[this.board[row][col]];
                dropElement.dataset.row = row;
                dropElement.dataset.col = col;
                this.gameBoard.appendChild(dropElement);
            }
        }
    }

    bindEvents() {
        // マウスダウンイベント（ドラッグ開始）
        this.gameBoard.addEventListener('mousedown', (e) => {
            if (!this.isGameActive) return;

            const dropElement = e.target.closest('.drop');
            if (!dropElement) return;

            this.startDrag(dropElement, e);
            e.preventDefault();
        });

        // マウスムーブイベント（ドラッグ中）
        document.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                this.updateDrag(e);
            }
        });

        // マウスアップイベント（ドロップ）
        document.addEventListener('mouseup', (e) => {
            if (this.isDragging) {
                this.endDrag(e);
            }
        });

        // タッチイベントのサポート
        this.gameBoard.addEventListener('touchstart', (e) => {
            if (!this.isGameActive) return;

            const dropElement = e.target.closest('.drop');
            if (!dropElement) return;

            this.startDrag(dropElement, e.touches[0]);
            e.preventDefault();
        });

        document.addEventListener('touchmove', (e) => {
            if (this.isDragging) {
                this.updateDrag(e.touches[0]);
                e.preventDefault();
            }
        });

        document.addEventListener('touchend', (e) => {
            if (this.isDragging) {
                this.endDrag(e.changedTouches[0]);
            }
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.resetGame();
        });

        document.getElementById('restartBtn').addEventListener('click', () => {
            this.resetGame();
        });
    }

    selectDrop(dropElement, row, col) {
        // 前の選択を解除
        const previousSelected = document.querySelector('.drop.selected');
        if (previousSelected) {
            previousSelected.classList.remove('selected');
        }

        dropElement.classList.add('selected');
        this.selectedDrop = { row, col, element: dropElement };
    }

    startDrag(dropElement, event) {
        this.isDragging = true;
        this.draggedDrop = {
            element: dropElement,
            row: parseInt(dropElement.dataset.row),
            col: parseInt(dropElement.dataset.col),
            originalX: event.clientX,
            originalY: event.clientY,
            offsetX: 0,
            offsetY: 0
        };

        dropElement.classList.add('dragging');
        dropElement.style.position = 'relative';
        dropElement.style.zIndex = '1000';
        dropElement.style.pointerEvents = 'none';
    }

    updateDrag(event) {
        if (!this.draggedDrop) return;

        const deltaX = event.clientX - this.draggedDrop.originalX;
        const deltaY = event.clientY - this.draggedDrop.originalY;

        this.draggedDrop.element.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
    }

    endDrag(event) {
        if (!this.draggedDrop) return;

        const targetElement = document.elementFromPoint(event.clientX, event.clientY);
        const targetDrop = targetElement ? targetElement.closest('.drop') : null;

        if (targetDrop && targetDrop !== this.draggedDrop.element) {
            const targetRow = parseInt(targetDrop.dataset.row);
            const targetCol = parseInt(targetDrop.dataset.col);

            this.moveDropToPosition(this.draggedDrop.row, this.draggedDrop.col, targetRow, targetCol);
        }

        // ドラッグ状態をリセット
        this.draggedDrop.element.classList.remove('dragging');
        this.draggedDrop.element.style.position = '';
        this.draggedDrop.element.style.transform = '';
        this.draggedDrop.element.style.zIndex = '';
        this.draggedDrop.element.style.pointerEvents = '';

        this.isDragging = false;
        this.draggedDrop = null;
    }

    moveDropToPosition(sourceRow, sourceCol, targetRow, targetCol) {
        // スワップ実行
        const temp = this.board[sourceRow][sourceCol];
        this.board[sourceRow][sourceCol] = this.board[targetRow][targetCol];
        this.board[targetRow][targetCol] = temp;

        // 移動後のマッチチェック
        const matches = this.findMatches();
        if (matches.length > 0) {
            this.moves--;
            this.comboCount = 0; // 新しいターンなのでコンボカウントリセット
            this.renderBoard();
            this.updateUI();
            this.processMatches();
            this.checkGameOver();
        } else {
            // マッチしない場合は元に戻す
            this.board[targetRow][targetCol] = this.board[sourceRow][sourceCol];
            this.board[sourceRow][sourceCol] = temp;
            this.renderBoard();
        }
    }

    findMatches() {
        const matches = [];

        // 横方向のマッチをチェック
        for (let row = 0; row < this.rows; row++) {
            let count = 1;
            let currentType = this.board[row][0];

            for (let col = 1; col < this.cols; col++) {
                if (this.board[row][col] === currentType) {
                    count++;
                } else {
                    if (count >= 3) {
                        for (let i = col - count; i < col; i++) {
                            matches.push({ row, col: i });
                        }
                    }
                    count = 1;
                    currentType = this.board[row][col];
                }
            }

            if (count >= 3) {
                for (let i = this.cols - count; i < this.cols; i++) {
                    matches.push({ row, col: i });
                }
            }
        }

        // 縦方向のマッチをチェック
        for (let col = 0; col < this.cols; col++) {
            let count = 1;
            let currentType = this.board[0][col];

            for (let row = 1; row < this.rows; row++) {
                if (this.board[row][col] === currentType) {
                    count++;
                } else {
                    if (count >= 3) {
                        for (let i = row - count; i < row; i++) {
                            matches.push({ row: i, col });
                        }
                    }
                    count = 1;
                    currentType = this.board[row][col];
                }
            }

            if (count >= 3) {
                for (let i = this.rows - count; i < this.rows; i++) {
                    matches.push({ row: i, col });
                }
            }
        }

        // 重複を除去
        const uniqueMatches = [];
        matches.forEach(match => {
            if (!uniqueMatches.some(m => m.row === match.row && m.col === match.col)) {
                uniqueMatches.push(match);
            }
        });

        return uniqueMatches;
    }

    processMatches() {
        const matches = this.findMatches();

        if (matches.length > 0) {
            // コンボカウント増加
            this.comboCount++;

            // 効果音再生
            this.playMatchSound(this.comboCount);

            // スコア加算（コンボボーナス付き）
            const baseScore = matches.length * 100;
            const comboBonus = this.comboCount * 50;
            this.score += baseScore + comboBonus;

            // マッチしたドロップにアニメーション
            matches.forEach(match => {
                const dropElement = document.querySelector(`[data-row="${match.row}"][data-col="${match.col}"]`);
                if (dropElement) {
                    dropElement.classList.add('drop-match');
                }
            });

            // アニメーション後にドロップを削除
            setTimeout(() => {
                matches.forEach(match => {
                    this.board[match.row][match.col] = null;
                });

                const movedDropPositions = this.applyGravity();
                const newDropPositions = this.fillEmptySpaces();
                this.renderBoardWithFallAnimation(newDropPositions, movedDropPositions);

                // 連鎖チェック
                setTimeout(() => {
                    this.processMatches();
                }, 300);

            }, 300);
        } else {
            // マッチがない場合はコンボカウントをリセット
            this.comboCount = 0;
        }
    }

    applyGravity() {
        const movedDropPositions = [];

        for (let col = 0; col < this.cols; col++) {
            let writeIndex = this.rows - 1;

            for (let row = this.rows - 1; row >= 0; row--) {
                if (this.board[row][col] !== null) {
                    if (writeIndex !== row) {
                        this.board[writeIndex][col] = this.board[row][col];
                        this.board[row][col] = null;
                        // 移動したドロップの位置を記録
                        movedDropPositions.push({
                            from: { row, col },
                            to: { row: writeIndex, col }
                        });
                    }
                    writeIndex--;
                }
            }
        }

        return movedDropPositions;
    }

    fillEmptySpaces() {
        const newDropPositions = [];

        for (let col = 0; col < this.cols; col++) {
            for (let row = 0; row < this.rows; row++) {
                if (this.board[row][col] === null) {
                    this.board[row][col] = this.getRandomDropType();
                    newDropPositions.push({ row, col });
                }
            }
        }

        return newDropPositions;
    }

    renderBoardWithFallAnimation(newDropPositions = [], movedDropPositions = []) {
        this.gameBoard.innerHTML = '';
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const dropElement = document.createElement('div');
                dropElement.classList.add('drop', this.board[row][col]);
                dropElement.textContent = this.dropSymbols[this.board[row][col]];
                dropElement.dataset.row = row;
                dropElement.dataset.col = col;

                // 新しく補充されたドロップに落下アニメーションを適用
                const isNewDrop = newDropPositions.some(pos => pos.row === row && pos.col === col);

                // 重力で移動したドロップにも落下アニメーションを適用
                const isMovedDrop = movedDropPositions.some(move => move.to.row === row && move.to.col === col);

                if (isNewDrop || isMovedDrop) {
                    dropElement.classList.add('drop-fall');
                }

                this.gameBoard.appendChild(dropElement);
            }
        }
    }

    updateUI() {
        this.scoreElement.textContent = this.score;
        this.movesElement.textContent = this.moves;
    }

    checkGameOver() {
        if (this.moves <= 0) {
            this.endGame();
        }
    }

    endGame() {
        this.isGameActive = false;
        this.finalScore.textContent = this.score;
        this.gameOver.style.display = 'block';
    }

    resetGame() {
        this.score = 0;
        this.moves = 30;
        this.selectedDrop = null;
        this.comboCount = 0;
        this.isGameActive = true;
        this.gameOver.style.display = 'none';
        this.createBoard();
        this.renderBoard();
        this.updateUI();
    }
}

// ゲーム開始
document.addEventListener('DOMContentLoaded', () => {
    new PuzzleDragonGame();
});