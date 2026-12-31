(() => {
  const socket = io();
  const byId = (id) => document.getElementById(id);
  const tileEffectDuration = 1800;
  const starFlightDuration = 600;
  let latestState = null;
  let lastCelebration = 0;
  let lastTileEffectId = null;
  let activeTileEffect = null;
  let tileEffectTimers = [];
  let hasInitialState = false;

  socket.on('state', render);

  function render(state) {
    latestState = state;
    let launchStar = false;

    if (!hasInitialState) {
      hasInitialState = true;
      lastTileEffectId = state.tileEffect?.id ?? null;
      if (isCurrentTilePlayed(state)) {
        const { categoryIndex, levelIndex } = state.currentTile;
        activeTileEffect = {
          id: state.tileEffect?.id ?? `restored-${categoryIndex}-${levelIndex}`,
          categoryIndex,
          levelIndex,
          phase: 'settled'
        };
        scheduleTileEffectEnd(activeTileEffect.id, tileEffectDuration);
      }
    } else if (state.tileEffect?.id != null && state.tileEffect.id !== lastTileEffectId) {
      lastTileEffectId = state.tileEffect.id;
      clearTileEffectTimers();
      byId('celebration-layer').replaceChildren();
      activeTileEffect = { ...state.tileEffect, phase: 'flight' };
      launchStar = true;
    }

    if (state.snow < lastCelebration) lastCelebration = 0;
    if (state.snow > lastCelebration) makeConfetti(state.snow - lastCelebration);
    lastCelebration = state.snow;

    const showBoard = !state.currentTile || Boolean(activeTileEffect);
    byId('board').hidden = !showBoard;
    byId('question-view').hidden = showBoard;
    if (showBoard) renderBoard(state, activeTileEffect);
    else renderQuestion(state);
    if (launchStar) animateStar(activeTileEffect);
  }

  function renderQuestion(state) {
    if (!state.currentTile) return;
    const { categoryIndex, levelIndex } = state.currentTile;
    byId('question-category').textContent =
      `${state.categories[categoryIndex]} · ${'★'.repeat(levelIndex + 1)}`;
    byId('question-prompt').textContent = state.question?.question || '';
    QuizUI.renderIllustration(
      state.question?.image,
      byId('question-image'),
      byId('question-image-credit'),
      byId('question-image-source'),
      byId('question-image-license')
    );
    byId('question-answer').hidden = !state.answerRevealed;
    byId('question-answer').textContent = state.answerRevealed
      ? state.question?.answer || ''
      : '';
  }

  function isCurrentTilePlayed(state) {
    if (!state.currentTile || !state.answerRevealed) return false;
    const { categoryIndex, levelIndex } = state.currentTile;
    return state.board[`${categoryIndex}-${levelIndex}`] === 'played';
  }

  function clearTileEffectTimers() {
    for (const timer of tileEffectTimers) window.clearTimeout(timer);
    tileEffectTimers = [];
  }

  function scheduleTileEffectEnd(effectId, delay) {
    tileEffectTimers.push(window.setTimeout(() => {
      if (activeTileEffect?.id !== effectId) return;
      activeTileEffect = null;
      if (latestState) render(latestState);
    }, delay));
  }

  function animateStar(effect) {
    const key = `${effect.categoryIndex}-${effect.levelIndex}`;
    const target = byId('board').querySelector(`[data-tile-key="${key}"]`);
    if (!target) {
      activeTileEffect.phase = 'impact';
      renderBoard(latestState, activeTileEffect);
      scheduleTileEffectEnd(effect.id, tileEffectDuration);
      return;
    }

    const targetRect = target.getBoundingClientRect();
    const stageRect = byId('stage').getBoundingClientRect();
    const sourceX = stageRect.left + stageRect.width / 2;
    const sourceY = stageRect.top + stageRect.height * .15;
    const targetX = targetRect.left + targetRect.width / 2;
    const targetY = targetRect.top + targetRect.height / 2;
    const star = document.createElement('span');
    star.className = 'star-projectile';
    star.textContent = '★';
    star.style.left = `${sourceX}px`;
    star.style.top = `${sourceY}px`;
    star.style.setProperty('--travel-x', `${targetX - sourceX}px`);
    star.style.setProperty('--travel-y', `${targetY - sourceY}px`);
    byId('celebration-layer').append(star);
    window.setTimeout(() => star.remove(), starFlightDuration + 80);

    tileEffectTimers.push(window.setTimeout(() => {
      if (activeTileEffect?.id !== effect.id) return;
      activeTileEffect.phase = 'impact';
      render(latestState);
      makeCelebrationBurst(targetX, targetY);
    }, starFlightDuration));
    scheduleTileEffectEnd(effect.id, tileEffectDuration);
  }

  function renderBoard(state, effect = null) {
    const board = byId('board');
    const targetKey = effect ? `${effect.categoryIndex}-${effect.levelIndex}` : null;
    board.innerHTML = state.categories.map((category, column) => {
      const tiles = Array.from({ length: 5 }, (_, row) => {
        const key = `${column}-${row}`;
        const isPlayed = state.board[key] === 'played' &&
          !(key === targetKey && effect?.phase === 'flight');
        const impacted = key === targetKey && effect?.phase === 'impact';
        const stars = '★'.repeat(row + 1);
        const label = `${QuizUI.escapeHtml(category)}, Stufe ${row + 1}`;
        return `<div class="tile ${isPlayed ? 'played' : ''}${impacted ? ' tile-impact' : ''}" aria-label="${label}" data-tile-key="${key}">${isPlayed ? '' : stars}</div>`;
      }).join('');
      return `<section class="category"><h2>${QuizUI.escapeHtml(category)}</h2>${tiles}</section>`;
    }).join('');
  }

  function makeCelebrationBurst(x, y) {
    const layer = byId('celebration-layer');
    const pieces = 10;
    const symbols = ['★', '✦', '●', '◆', '▲'];
    const colors = ['#ffd34e', '#54dbf2', '#ff6a8a', '#45d6a0', '#a69cff'];
    for (let index = 0; index < pieces; index += 1) {
      const angle = (Math.PI * 2 * index) / pieces;
      const distance = 28 + Math.random() * 32;
      const piece = document.createElement('span');
      piece.className = 'celebration-piece';
      piece.textContent = symbols[index % symbols.length];
      piece.style.color = colors[index % colors.length];
      piece.style.left = `${x}px`;
      piece.style.top = `${y}px`;
      piece.style.setProperty('--burst-x', `${Math.cos(angle) * distance}px`);
      piece.style.setProperty('--burst-y', `${Math.sin(angle) * distance}px`);
      layer.append(piece);
      window.setTimeout(() => piece.remove(), 750);
    }
  }

  function makeConfetti(count) {
    const layer = byId('confetti-layer');
    const amount = Math.min(count * 18, 60);
    const symbols = ['★', '✦', '●', '◆'];
    const colors = ['#ffd34e', '#54dbf2', '#ff6a8a', '#45d6a0', '#a69cff'];
    for (let index = 0; index < amount; index += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-bit';
      piece.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      piece.style.color = colors[Math.floor(Math.random() * colors.length)];
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.fontSize = `${8 + Math.random() * 15}px`;
      piece.style.setProperty('--drift', `${Math.random() * 140 - 70}px`);
      piece.style.animationDuration = `${2.5 + Math.random() * 2.5}s`;
      layer.append(piece);
      window.setTimeout(() => piece.remove(), 5200);
    }
  }
})();
