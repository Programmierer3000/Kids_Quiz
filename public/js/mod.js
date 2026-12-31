(() => {
  const key = new URLSearchParams(location.search).get('key');
  const socket = io({ auth: { key } });
  const byId = (id) => document.getElementById(id);
  let state = null;

  socket.on('connect', () => { byId('mod-connection').textContent = 'Verbunden'; });
  socket.on('disconnect', () => { byId('mod-connection').textContent = 'Verbindung unterbrochen'; });
  socket.on('state', (nextState) => { state = nextState; render(); });
  socket.on('action-error', (error) => { window.alert(error); });

  function action(name, payload = {}) {
    socket.emit('moderator-action', { action: name, payload });
  }

  byId('reveal').addEventListener('click', () => action('reveal'));
  byId('show-board').addEventListener('click', () => {
    if (state?.currentTile && !state.answerRevealed &&
        !window.confirm('Zurück zum Spielfeld? Die Frage wird übersprungen.')) return;
    action('board');
  });
  byId('new-game').addEventListener('click', () => {
    if (window.confirm('Neues Quiz starten? Alle markierten Fragen werden zurückgesetzt.')) {
      action('newgame', { confirmed: true });
    }
  });

  function render() {
    if (!state) return;
    byId('show-board').disabled = !state.currentTile;
    byId('reveal').hidden = !state.currentTile || state.answerRevealed;

    const board = byId('mod-board');
    board.innerHTML = state.categories.map((category, categoryIndex) => {
      const tiles = Array.from({ length: 5 }, (_, levelIndex) => {
        const key = `${categoryIndex}-${levelIndex}`;
        const status = state.board[key] || '';
        const active = state.currentTile?.categoryIndex === categoryIndex &&
          state.currentTile?.levelIndex === levelIndex;
        const stars = '★'.repeat(levelIndex + 1);
        const disabled = status === 'played' || status === 'active';
        return `<button class="mod-tile ${status === 'played' ? 'played' : ''}${active ? ' active' : ''}" aria-label="${QuizUI.escapeHtml(category)}: Stufe ${levelIndex + 1}" ${disabled ? 'disabled' : ''} data-tile="${categoryIndex}-${levelIndex}">${status === 'played' ? '✓' : stars}</button>`;
      }).join('');
      return `<div class="mod-category"><strong>${QuizUI.escapeHtml(category)}</strong>${tiles}</div>`;
    }).join('');

    board.querySelectorAll('[data-tile]').forEach((button) => {
      button.addEventListener('click', () => {
        const [categoryIndex, levelIndex] = button.dataset.tile.split('-').map(Number);
        action('tile', { categoryIndex, levelIndex });
      });
    });

    if (state.currentTile && state.question) {
      const { categoryIndex, levelIndex } = state.currentTile;
      byId('mod-category').textContent = state.categories[categoryIndex];
      byId('mod-value').textContent = '★'.repeat(levelIndex + 1);
      byId('mod-prompt').textContent = state.question.question;
      QuizUI.renderIllustration(
        state.question.image,
        byId('mod-image'),
        byId('mod-image-credit'),
        byId('mod-image-source'),
        byId('mod-image-license')
      );
      byId('mod-answer').textContent = `Lösung: ${state.question.answer}`;
      byId('mod-answer').hidden = false;
    } else {
      byId('mod-category').textContent = 'Noch keine Frage gewählt';
      byId('mod-value').textContent = '';
      byId('mod-prompt').textContent = 'Wähle ein Feld auf dem Spielfeld.';
      QuizUI.renderIllustration(
        null,
        byId('mod-image'),
        byId('mod-image-credit'),
        byId('mod-image-source'),
        byId('mod-image-license')
      );
      byId('mod-answer').textContent = '';
      byId('mod-answer').hidden = true;
    }
  }
})();
