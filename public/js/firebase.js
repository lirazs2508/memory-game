// חיבור ל-Firebase: כניסה אנונימית ושמירה/קריאה של לוח המובילים.
// גרסת ה-SDK מקובעת בכוונה (13.5.0). כדי לעדכן, משנים את מספר הגרסה בשלושת הייבואים יחד.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {
  getAuth,
  signInAnonymously,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export const LEADERBOARD_SIZE = 10;

// מחזיר את ה-uid של המשתמש האנונימי. אם כבר יש כניסה פעילה, משתמשים בה.
export async function signIn() {
  if (auth.currentUser) return auth.currentUser.uid;
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

// שומר תוצאה ומחזיר את מזהה המסמך החדש.
export async function saveScore({ nickname, score, moves, seconds }) {
  const uid = await signIn();
  const ref = await addDoc(collection(db, 'scores'), {
    uid,
    nickname,
    score,
    moves,
    seconds,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getTopScores() {
  const q = query(
    collection(db, 'scores'),
    orderBy('score', 'desc'),
    limit(LEADERBOARD_SIZE),
  );
  const snap = await getDocs(q);
  return snap.docs.map((doc) => {
    const d = doc.data();
    return { id: doc.id, nickname: d.nickname, score: d.score, moves: d.moves, seconds: d.seconds };
  });
}
