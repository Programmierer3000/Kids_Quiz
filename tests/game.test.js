const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGame, loadQuestions } = require('../game');
const config = require('../config');

const questions = loadQuestions(config.QUESTIONS_PATH);

test('Das Quiz hat genau die zwei kurzen Kategorien Bibel und Tiere', () => {
  assert.deepEqual(questions.map((category) => category.name), ['Bibel', 'Tiere']);
  for (const category of questions) {
    assert.equal(category.questions.length, 5);
    for (const question of category.questions) {
      assert.equal(question.type, 'text');
      assert.ok(question.question.length <= 110);
      assert.ok(question.answer.length <= 30);
      assert.equal(question.series, undefined);
    }
  }
});

test('Die Moderation sieht die Lösung vorab, der Hauptscreen erst nach dem Aufdecken', () => {
  const game = createGame(questions);
  assert.equal(game.dispatch('tile', { categoryIndex: 0, levelIndex: 2 }).ok, true);

  assert.equal(game.snapshot('mod').question.question, 'Wie hieß das Baby, das in Bethlehem in einer Krippe lag?');
  assert.equal(game.snapshot('mod').question.answer, 'Jesus');
  assert.equal(game.snapshot('screen').question.answer, null);

  assert.equal(game.dispatch('reveal').ok, true);
  assert.equal(game.snapshot('screen').question.answer, 'Jesus');
  assert.equal(game.snapshot('screen').board['0-2'], 'played');
  assert.deepEqual(game.snapshot('screen').tileEffect, { id: 1, categoryIndex: 0, levelIndex: 2 });
});

test('Zurück zum Spielfeld behält aufgedeckte Fragen als gespielt', () => {
  const game = createGame(questions);
  game.dispatch('tile', { categoryIndex: 1, levelIndex: 0 });
  game.dispatch('reveal');
  assert.equal(game.dispatch('board').ok, true);
  assert.equal(game.snapshot('screen').currentTile, null);
  assert.equal(game.snapshot('screen').board['1-0'], 'played');
});

test('Ein alter Spielstand aus dem Weihnachtsquiz startet auf dem neuen Spielfeld leer', () => {
  const game = createGame(questions, {
    categoryOrder: ['Battle Royale', 'Bible Trivia', 'Emoji Quiz', 'Song reversed', 'Real oder AI'],
    board: { '0-0': 'played', '1-0': 'active', '4-3': 'played' },
    seriesProgress: { '1-0': { index: 4, revealed: true } },
    currentTile: { categoryIndex: 1, levelIndex: 0 },
    answerRevealed: true,
    tileEffect: { id: 3, categoryIndex: 4, levelIndex: 3 },
    audio: { command: 'reverse', media: '/old-song.wav' }
  });

  const state = game.snapshot('screen');
  assert.deepEqual(state.categories, ['Bibel', 'Tiere']);
  assert.deepEqual(state.board, {});
  assert.equal(state.currentTile, null);
  assert.equal(state.answerRevealed, false);
  assert.equal(state.audio, null);
  assert.deepEqual(state.series, null);
});

test('Nur Hauptbildschirm und geschützte Moderation sind als Seiten vorgesehen', () => {
  const publicDir = path.join(__dirname, '..', 'public');
  assert.equal(fs.existsSync(path.join(publicDir, 'index.html')), false);
  const screen = fs.readFileSync(path.join(publicDir, 'screen.html'), 'utf8');
  const moderator = fs.readFileSync(path.join(__dirname, '..', 'views', 'mod.html'), 'utf8');
  assert.match(screen, /Kids Quiz/);
  assert.match(moderator, /Antwort zeigen/);
  assert.doesNotMatch(moderator, /Buzzer|Mitspielen|Spielername|Beitreten/);
});
