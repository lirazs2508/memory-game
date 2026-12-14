// לוגיקת המשחק בלבד, בלי DOM ובלי Firebase, כדי שאפשר יהיה לבדוק אותה עם node --test.

export const EMOJIS = ['🐶', '🐱', '🦊', '🐼', '🐸', '🦁', '🐵', '🐙'];
export const PAIRS = EMOJIS.length;
export const MISMATCH_DELAY_MS = 800;

// כינוי: 2 עד 15 תווים, אותיות עברית או אנגלית, ספרות, רווח, מקף וקו תחתון,
// בלי רווח בהתחלה או בסוף. אותו ביטוי בדיוק נמצא ב-firestore.rules.
export const NICKNAME_PATTERN = /^[א-תa-zA-Z0-9_-][א-תa-zA-Z0-9 _-]{0,13}[א-תa-zA-Z0-9_-]$/;

export function isValidNickname(nickname) {
  return typeof nickname === 'string' && NICKNAME_PATTERN.test(nickname);
}

// נוסחת הניקוד. חייבת להיות זהה לפונקציה validScore ב-firestore.rules.
export function calcScore(moves, seconds) {
  return Math.max(0, 1000 - 10 * moves - 2 * seconds);
}

// שניות שלמות לשמירה: לפחות 1, כי כללי האבטחה דורשים seconds >= 1.
export function elapsedSeconds(ms) {
  return Math.max(1, Math.floor(ms / 1000));
}

export function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ערבוב Fisher–Yates. מחזיר מערך חדש.
export function shuffle(items, rng = Math.random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createDeck(emojis = EMOJIS, rng = Math.random) {
  const doubled = emojis.flatMap((emoji) => [emoji, emoji]);
  return shuffle(doubled, rng).map((emoji, index) => ({ index, emoji }));
}

// מצב משחק אחד. הממשק קורא ל-flip ומקבל תוצאה שמתארת מה קרה.
export class MemoryGame {
  constructor(rng = Math.random) {
    this.deck = createDeck(EMOJIS, rng);
    this.open = [];          // אינדקסים של קלפים גלויים שעוד לא נמצא להם זוג (0 עד 2)
    this.matched = new Set();
    this.moves = 0;
    this.locked = false;     // true בזמן ששני קלפים שאינם זוג מוצגים
  }

  get pairsFound() {
    return this.matched.size / 2;
  }

  get isWon() {
    return this.matched.size === this.deck.length;
  }

  isFaceUp(index) {
    return this.matched.has(index) || this.open.includes(index);
  }

  // תוצאות אפשריות: 'ignored', 'first', 'match', 'mismatch'.
  // אחרי 'mismatch' צריך לקרוא ל-hideMismatch כדי להפוך את הקלפים בחזרה.
  flip(index) {
    if (this.locked || this.isWon) return 'ignored';
    if (index < 0 || index >= this.deck.length) return 'ignored';
    if (this.isFaceUp(index)) return 'ignored';

    this.open.push(index);
    if (this.open.length === 1) return 'first';

    this.moves += 1;
    const [a, b] = this.open;
    if (this.deck[a].emoji === this.deck[b].emoji) {
      this.matched.add(a);
      this.matched.add(b);
      this.open = [];
      return 'match';
    }
    this.locked = true;
    return 'mismatch';
  }

  hideMismatch() {
    const hidden = this.open;
    this.open = [];
    this.locked = false;
    return hidden;
  }
}
