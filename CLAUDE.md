# הנחיות לסוכן: משחק זיכרון

משחק זיכרון בעברית, עם כניסה אנונימית ולוח מובילים ב-Firebase. האפיון המלא נמצא ב-`PRD.md`. כדאי לקרוא אותו לפני כל שינוי בהתנהגות.

## חוקים קבועים
- **בלי build ובלי npm באתר.** רק HTML, CSS ו-JavaScript (ES modules) בתיקייה `public/`. ה-Firebase SDK נטען מ-`https://www.gstatic.com/firebasejs/<גרסה>/...`.
- **גרסת ה-SDK מקובעת** (כרגע 13.5.0) בשלושת הייבואים ב-`public/js/firebase.js`. אם מעדכנים, מעדכנים את שלושתם יחד.
- **ממשק בעברית ו-RTL**, mobile-first. כל טקסט שמוצג למשתמש כתוב בעברית.
- **פרטיות:** לא אוספים שום מידע אישי מעבר לכינוי. בלי אימייל, בלי שם אמיתי, בלי analytics ובלי עוגיות מעקב.
- **אבטחה:** קלט של משתמשים (כינויים) מוצג רק דרך `textContent`. אסור להשתמש ב-`innerHTML` עם נתונים.
- **הנוסחה והכינוי מוגדרים בשני מקומות**, `public/js/game.js` (`calcScore`, `NICKNAME_PATTERN`) ו-`firestore.rules` (`isValidScore`, `isValidNickname`). חובה לשנות את שניהם יחד, וגם לעדכן את `PRD.md` ואת ההוראות ב-`public/index.html`.
- **`firestore.rules` לא מתפרסם אוטומטית.** אחרי שינוי בו צריך להזכיר למשתמשת להעתיק אותו לקונסול (הקישור נמצא ב-README).
- `public/js/firebase-config.js` מכיל הגדרות Web ציבוריות. מותר שיהיו במאגר. **אסור** להכניס למאגר מפתחות של חשבון שירות או סודות אחרים.

## מבנה הקוד
- `public/js/game.js`: לוגיקה טהורה, בלי DOM ובלי Firebase (חפיסה, ניקוד, מצב משחק).
- `public/js/app.js`: ממשק (מסכים, לוח, טיימר, לוח מובילים). טוען את `firebase.js` רק כשצריך (dynamic import).
- `public/js/firebase.js`: כניסה אנונימית, `saveScore` ו-`getTopScores`.
- `public/css/style.css`: כל העיצוב.

## בדיקות
- לוגיקה: `node --test tests/*.test.mjs`. בכל שינוי ב-`game.js` מוסיפים או מעדכנים בדיקה.
- ממשק: מגישים את `public/` עם `python3 -m http.server`, ובודקים עם Playwright כש-`js/firebase.js` מוחלף ב-stub (`page.route`). לא כותבים ל-Firestore האמיתי מתוך בדיקות. בודקים גם במסך נייד (למשל 360x640) שהלוח נכנס בלי גלילה.

## עבודה עם Git ופרסום
- עובדים על ענף ופותחים Pull Request ל-`main`. לא דוחפים ישירות ל-`main`.
- מיזוג ל-`main` מפעיל את `.github/workflows/firebase-hosting.yml`, שמפרסם ל-`https://memory-game-89579.web.app`.
- המשתמשת עובדת רק בענן, בלי התקנות מקומיות. הוראות בשבילה צריכות להיות דרך הדפדפן (קונסול Firebase, Google Cloud או GitHub), צעד אחר צעד.
