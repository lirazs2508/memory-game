// ממשק המשחק: מעבר בין מסכים, ציור הלוח, טיימר ולוח מובילים.
import {
  MemoryGame,
  PAIRS,
  MISMATCH_DELAY_MS,
  calcScore,
  elapsedSeconds,
  formatTime,
  isValidNickname,
} from './game.js';

const NICKNAME_KEY = 'memory-game-nickname';

// Firebase נטען רק כשצריך אותו, כדי שתקלה ברשת לא תשבור את מסך הפתיחה.
let firebasePromise = null;
function loadFirebase() {
  if (!firebasePromise) {
    firebasePromise = import('./firebase.js').catch((err) => {
      firebasePromise = null; // לאפשר ניסיון נוסף
      throw err;
    });
  }
  return firebasePromise;
}

const $ = (id) => document.getElementById(id);
const board = $('board');

const screens = {
  welcome: $('screen-welcome'),
  login: $('screen-login'),
  game: $('screen-game'),
  end: $('screen-end'),
};

const state = {
  nickname: '',
  game: null,
  startTime: 0,
  timerId: null,
  mismatchTimeout: null,
  cardButtons: [],
};

function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) {
    el.hidden = key !== name;
  }
  window.scrollTo(0, 0);
  const heading = screens[name].querySelector('h1, h2');
  if (heading) {
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
}

/* ---------- מסך פתיחה ---------- */

$('btn-start').addEventListener('click', () => {
  const saved = localStorage.getItem(NICKNAME_KEY) || '';
  $('nickname').value = saved;
  $('nickname-error').textContent = '';
  showScreen('login');
  loadFirebase().catch(() => {}); // טעינה מוקדמת ברקע
});

/* ---------- מסך כניסה ---------- */

$('btn-back').addEventListener('click', () => showScreen('welcome'));

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = $('nickname');
  const errorEl = $('nickname-error');
  const button = $('btn-login');
  const nickname = input.value.trim().replace(/\s+/g, ' ');
  input.value = nickname;

  if (!isValidNickname(nickname)) {
    errorEl.textContent = 'הכינוי צריך להיות באורך 2 עד 15 תווים, ולהכיל רק אותיות, ספרות, רווח, מקף או קו תחתון.';
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  input.removeAttribute('aria-invalid');
  errorEl.textContent = '';
  button.disabled = true;
  button.textContent = 'מתחבר/ת...';

  try {
    const fb = await loadFirebase();
    await fb.signIn();
    state.nickname = nickname;
    localStorage.setItem(NICKNAME_KEY, nickname);
    $('player-name').textContent = nickname;
    startNewGame();
    showScreen('game');
  } catch (err) {
    console.error('Sign-in failed', err);
    errorEl.textContent = 'לא הצלחנו להתחבר. כדאי לבדוק את החיבור לאינטרנט ולנסות שוב.';
  } finally {
    button.disabled = false;
    button.textContent = 'כניסה למשחק';
  }
});

/* ---------- מסך משחק ---------- */

function stopTimer() {
  clearInterval(state.timerId);
  state.timerId = null;
}

function currentElapsedMs() {
  return state.startTime ? Date.now() - state.startTime : 0;
}

function updateHud() {
  const { game } = state;
  $('hud-time').textContent = formatTime(Math.floor(currentElapsedMs() / 1000));
  $('hud-moves').textContent = String(game.moves);
  $('hud-pairs').textContent = `${game.pairsFound}/${PAIRS}`;
}

function startTimer() {
  state.startTime = Date.now();
  state.timerId = setInterval(updateHud, 250);
}

function renderCard(index) {
  const { game } = state;
  const button = state.cardButtons[index];
  const faceUp = game.isFaceUp(index);
  const matched = game.matched.has(index);
  button.classList.toggle('is-flipped', faceUp);
  button.classList.toggle('is-matched', matched);
  button.setAttribute(
    'aria-label',
    faceUp
      ? `קלף ${index + 1}: ${game.deck[index].emoji}${matched ? ' (נמצא זוג)' : ''}`
      : `קלף ${index + 1}, הפוך`,
  );
  button.setAttribute('aria-disabled', String(matched));
}

function buildBoard() {
  board.replaceChildren();
  state.cardButtons = state.game.deck.map((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.dataset.index = String(index);

    const inner = document.createElement('span');
    inner.className = 'card-inner';
    const back = document.createElement('span');
    back.className = 'card-face card-back';
    back.setAttribute('aria-hidden', 'true');
    back.textContent = '?';
    const front = document.createElement('span');
    front.className = 'card-face card-front';
    front.setAttribute('aria-hidden', 'true');
    front.textContent = card.emoji;

    inner.append(back, front);
    button.append(inner);
    board.append(button);
    return button;
  });
  state.cardButtons.forEach((_, i) => renderCard(i));
}

function startNewGame() {
  stopTimer();
  clearTimeout(state.mismatchTimeout);
  state.mismatchTimeout = null;
  state.startTime = 0;
  state.game = new MemoryGame();
  buildBoard();
  updateHud();
}

board.addEventListener('click', (event) => {
  const button = event.target.closest('.card');
  if (!button) return;
  const index = Number(button.dataset.index);
  const { game } = state;

  const result = game.flip(index);
  if (result === 'ignored') return;
  if (!state.timerId && !game.isWon) startTimer();

  renderCard(index);
  updateHud();

  if (result === 'mismatch') {
    board.classList.add('is-locked');
    state.mismatchTimeout = setTimeout(() => {
      game.hideMismatch().forEach(renderCard);
      board.classList.remove('is-locked');
      state.mismatchTimeout = null;
    }, MISMATCH_DELAY_MS);
  } else if (result === 'match') {
    game.matched.forEach((i) => renderCard(i));
    if (game.isWon) finishGame();
  }
});

$('btn-restart').addEventListener('click', () => startNewGame());

/* ---------- מסך סיום ---------- */

async function finishGame() {
  const elapsed = currentElapsedMs();
  stopTimer();
  const { moves } = state.game;
  const seconds = elapsedSeconds(elapsed);
  const score = calcScore(moves, seconds);

  // משאירים רגע לראות את הזוג האחרון לפני המעבר.
  await new Promise((resolve) => setTimeout(resolve, 600));

  $('end-score').textContent = String(score);
  $('end-moves').textContent = String(moves);
  $('end-time').textContent = formatTime(seconds);
  $('save-status').textContent = 'שומרים את התוצאה...';
  $('leaderboard-status').textContent = 'טוען את לוח המובילים...';
  $('leaderboard').hidden = true;
  showScreen('end');

  let savedId = null;
  let fb = null;
  try {
    fb = await loadFirebase();
    savedId = await fb.saveScore({ nickname: state.nickname, score, moves, seconds });
    $('save-status').textContent = 'התוצאה נשמרה ✓';
  } catch (err) {
    console.error('Saving score failed', err);
    $('save-status').textContent = 'לא הצלחנו לשמור את התוצאה הפעם. אפשר לשחק שוב.';
  }

  try {
    fb = fb || (await loadFirebase());
    const top = await fb.getTopScores();
    renderLeaderboard(top, savedId);
  } catch (err) {
    console.error('Loading leaderboard failed', err);
    $('leaderboard-status').textContent = 'לא הצלחנו לטעון את לוח המובילים.';
  }
}

function renderLeaderboard(rows, highlightId) {
  const body = $('leaderboard-body');
  body.replaceChildren();
  if (rows.length === 0) {
    $('leaderboard-status').textContent = 'עדיין אין תוצאות. את/ה הראשון/ה!';
    $('leaderboard').hidden = true;
    return;
  }
  let inTop = false;
  rows.forEach((row, i) => {
    const tr = document.createElement('tr');
    if (row.id === highlightId) {
      tr.className = 'is-me';
      inTop = true;
    }
    const cells = [
      String(i + 1),
      row.nickname,
      String(row.score),
      String(row.moves),
      formatTime(row.seconds),
    ];
    for (const text of cells) {
      const td = document.createElement('td');
      td.textContent = text; // textContent בלבד: כינויים הם קלט של משתמשים
      tr.append(td);
    }
    body.append(tr);
  });
  $('leaderboard').hidden = false;
  $('leaderboard-status').textContent = inTop ? 'נכנסת לטבלה! השורה שלך מודגשת.' : '';
}

$('btn-play-again').addEventListener('click', () => {
  startNewGame();
  showScreen('game');
});
