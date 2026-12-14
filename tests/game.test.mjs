// בדיקות ללוגיקת המשחק. הרצה: node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMOJIS,
  PAIRS,
  MemoryGame,
  calcScore,
  createDeck,
  elapsedSeconds,
  formatTime,
  isValidNickname,
  shuffle,
} from '../public/js/game.js';

test('החפיסה כוללת 16 קלפים, ובדיוק 2 מכל אימוג\'י', () => {
  const deck = createDeck();
  assert.equal(deck.length, 16);
  assert.equal(PAIRS, 8);
  const counts = {};
  for (const card of deck) counts[card.emoji] = (counts[card.emoji] || 0) + 1;
  assert.deepEqual(Object.keys(counts).sort(), [...EMOJIS].sort());
  assert.ok(Object.values(counts).every((n) => n === 2));
  deck.forEach((card, i) => assert.equal(card.index, i));
});

test('shuffle שומר על כל האיברים ולא משנה את המקור', () => {
  const src = [1, 2, 3, 4, 5, 6];
  const out = shuffle(src);
  assert.deepEqual(src, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...out].sort(), src);
});

test('calcScore לפי הנוסחה, ולא יורד מתחת ל-0', () => {
  assert.equal(calcScore(12, 45), 790);
  assert.equal(calcScore(8, 1), 918);
  assert.equal(calcScore(100, 0), 0);
  assert.equal(calcScore(60, 300), 0);
});

test('elapsedSeconds תמיד לפחות 1 ומעוגל כלפי מטה', () => {
  assert.equal(elapsedSeconds(0), 1);
  assert.equal(elapsedSeconds(999), 1);
  assert.equal(elapsedSeconds(45_900), 45);
});

test('formatTime', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(75), '01:15');
});

test('isValidNickname', () => {
  for (const ok of ['רוני', 'Ab', 'דנה_123', 'מיכל כהן', 'a-b', 'abcdefghijklmno']) {
    assert.ok(isValidNickname(ok), ok);
  }
  for (const bad of ['', 'a', ' ab', 'ab ', 'abcdefghijklmnop', '<b>hi</b>', 'a@b', 'שלום!', 42, null]) {
    assert.ok(!isValidNickname(bad), String(bad));
  }
});

// משחק עם חפיסה ידועה, כדי שאפשר יהיה לבדוק תרחישים.
function fixedGame() {
  const game = new MemoryGame();
  game.deck = [...EMOJIS, ...EMOJIS].map((emoji, index) => ({ index, emoji }));
  return game; // הזוג של קלף i הוא קלף i+8
}

test('זוג נשאר גלוי ונספר כמהלך', () => {
  const g = fixedGame();
  assert.equal(g.flip(0), 'first');
  assert.equal(g.flip(8), 'match');
  assert.equal(g.moves, 1);
  assert.equal(g.pairsFound, 1);
  assert.ok(g.isFaceUp(0) && g.isFaceUp(8));
});

test('לא-זוג נועל את הלוח עד hideMismatch, ואז הקלפים מתהפכים', () => {
  const g = fixedGame();
  g.flip(0);
  assert.equal(g.flip(1), 'mismatch');
  assert.equal(g.moves, 1);
  assert.equal(g.flip(2), 'ignored');
  assert.deepEqual(g.hideMismatch(), [0, 1]);
  assert.ok(!g.isFaceUp(0) && !g.isFaceUp(1));
  assert.equal(g.flip(2), 'first');
});

test('לחיצה על קלף גלוי או על קלף שנמצא לו זוג לא עושה כלום', () => {
  const g = fixedGame();
  g.flip(0);
  assert.equal(g.flip(0), 'ignored');
  g.flip(8);
  assert.equal(g.flip(0), 'ignored');
  assert.equal(g.flip(8), 'ignored');
  assert.equal(g.moves, 1);
  assert.equal(g.flip(99), 'ignored');
});

test('המשחק נגמר כשכל 8 הזוגות נמצאו, במינימום 8 מהלכים', () => {
  const g = fixedGame();
  for (let i = 0; i < 8; i++) {
    g.flip(i);
    g.flip(i + 8);
  }
  assert.ok(g.isWon);
  assert.equal(g.moves, 8);
  assert.equal(g.flip(0), 'ignored');
});
