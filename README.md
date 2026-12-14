# 🧠 משחק זיכרון

משחק זיכרון לדפדפן, בעברית, למחשב ולנייד. הופכים קלפים, מוצאים 8 זוגות של אימוג'ים ונכנסים ללוח המובילים המשותף.

**כתובת המשחק:** https://memory-game-89579.web.app

- כניסה עם כינוי בלבד (Firebase Anonymous Authentication).
- ניקוד: `max(0, 1000 − 10 × מהלכים − 2 × שניות)`.
- התוצאות נשמרות ב-Cloud Firestore, ומוצגים 10 המובילים.
- האתר כולו קבצים סטטיים בתיקייה `public/`, בלי build. הפרסום אוטומטי דרך GitHub Actions.

האפיון המלא נמצא ב-[PRD.md](PRD.md).

## פרטיות
לא נאסף שום מידע אישי. נשמרים רק הכינוי שבחרת, הניקוד, מספר המהלכים, הזמן ומזהה אנונימי שנוצר אוטומטית. הכינוי נשמר גם בדפדפן שלך (localStorage), רק כדי למלא אותו מראש בפעם הבאה.

## מבנה המאגר
```
public/                     האתר עצמו
  index.html                ארבעת המסכים: פתיחה, כניסה, משחק, סיום
  css/style.css             עיצוב (RTL, מותאם לנייד)
  js/app.js                 ממשק המשחק
  js/game.js                לוגיקת המשחק והניקוד
  js/firebase.js            כניסה אנונימית ולוח מובילים
  js/firebase-config.js     הגדרות הפרויקט ב-Firebase (ציבוריות)
firestore.rules             כללי האבטחה של Firestore
firebase.json               הגדרות Firebase Hosting
.github/workflows/          הפרסום האוטומטי
tests/                      בדיקות ללוגיקת המשחק
PRD.md                      אפיון
CLAUDE.md                   הנחיות קבועות לסוכן
```

---

## הגדרה חד-פעמית

כבר בוצע: אפליקציית Web רשומה, ספק הכניסה Anonymous מופעל, ו-Firestore נוצר (מצב production, מיקום me-west1).

נשארו ארבעה שלבים. כולם נעשים בדפדפן.

### שלב 1: פרסום כללי האבטחה של Firestore
בלי השלב הזה, המשחק לא יוכל לשמור או להציג תוצאות. במצב production הכול חסום כברירת מחדל.

1. פותחים את הקובץ [`firestore.rules`](firestore.rules) כאן ב-GitHub, לוחצים על כפתור ההעתקה (Copy raw file) שמעל הקובץ.
2. נכנסים ללשונית הכללים בקונסול:
   https://console.firebase.google.com/project/memory-game-89579/firestore/rules
3. מוחקים את כל מה שכתוב בעורך ומדביקים את מה שהעתקתם.
4. לוחצים **Publish**.

> בכל פעם שמשנים את `firestore.rules` במאגר, חוזרים על השלב הזה. הכללים לא מתפרסמים אוטומטית.

### שלב 2: יצירת חשבון שירות (Service Account) בשביל GitHub
חשבון שירות הוא "משתמש רובוט" שמאפשר ל-GitHub לפרסם את האתר בשמך.

1. נכנסים לדף יצירת חשבון שירות:
   https://console.cloud.google.com/iam-admin/serviceaccounts/create?project=memory-game-89579
   (אם מופיעה בקשה לבחור פרויקט, בוחרים `memory-game-89579`.)
2. **Service account name**: כותבים `github-deploy`. לוחצים **Create and continue**.
3. **Grant this service account access to project**: לוחצים על תיבת **Select a role**, מקלידים את שם התפקיד בשדה החיפוש ובוחרים אותו. אחרי כל תפקיד לוחצים **+ Add another role** ומוסיפים את הבא, עד שיש ארבעה:
   - `Firebase Hosting Admin`
   - `Firebase Authentication Admin`
   - `API Keys Viewer`
   - `Cloud Run Viewer`
4. לוחצים **Continue**, ואז **Done**.

### שלב 3: יצירת מפתח JSON לחשבון השירות
1. נכנסים לרשימת חשבונות השירות:
   https://console.cloud.google.com/iam-admin/serviceaccounts?project=memory-game-89579
2. לוחצים על כתובת המייל של החשבון `github-deploy@memory-game-89579.iam.gserviceaccount.com`.
3. עוברים ללשונית **Keys** (למעלה).
4. לוחצים **Add key**, ואז **Create new key**.
5. בוחרים **JSON** ולוחצים **Create**. קובץ JSON יורד למחשב.

> ⚠️ הקובץ הזה הוא סיסמה לכל דבר. לא מעלים אותו למאגר ולא שולחים אותו לאף אחד.
>
> אם מופיעה שגיאה שיצירת מפתחות חסומה ("Service account key creation is disabled"), זו מדיניות ארגונית בחשבון Google. בחשבון Gmail פרטי זה בדרך כלל לא קורה.

### שלב 4: שמירת המפתח כסוד ב-GitHub
1. נכנסים לדף יצירת סוד חדש במאגר:
   https://github.com/lirazs2508/memory-game/settings/secrets/actions/new
2. **Name**: מעתיקים בדיוק את השם הזה:
   ```
   FIREBASE_SERVICE_ACCOUNT_MEMORY_GAME_89579
   ```
3. **Secret**: פותחים את קובץ ה-JSON שהורד בעורך טקסט (Notepad, TextEdit), מעתיקים את **כל** התוכן שלו, כולל הסוגריים המסולסלים בהתחלה ובסוף, ומדביקים.
4. לוחצים **Add secret**.
5. מוחקים את קובץ ה-JSON מהמחשב, ומרוקנים גם את סל המחזור.

### שלב 5: פרסום
1. ממזגים את ה-Pull Request ל-`main` (כפתור **Merge pull request**).
2. נכנסים ללשונית Actions כדי לעקוב אחרי הפרסום:
   https://github.com/lirazs2508/memory-game/actions
   הפרסום לוקח בערך דקה, ובסיום מופיע ✓ ירוק.
3. פותחים את https://memory-game-89579.web.app ומשחקים.

אם הריצה נכשלה, לוחצים עליה וקוראים את השגיאה. הסיבות הנפוצות הן שם סוד לא מדויק (שלב 4) או תפקיד חסר לחשבון השירות (שלב 2). אפשר להריץ שוב מאותו דף: **Run workflow** (בתוך "Deploy to Firebase Hosting"), או **Re-run jobs**.

---

## בדיקת כללי האבטחה
הכללים נבדקו לפני הפרסום ב-Firestore Emulator. נבדק שתוצאה תקינה מתקבלת, ושנדחים: כתיבה בלי כניסה, `uid` של מישהו אחר, ניקוד שלא תואם לנוסחה, פחות מ-8 מהלכים, 0 שניות, כינוי לא תקין, שדות מיותרים, שינוי ומחיקה, ושאילתה של יותר מ-10 תוצאות.

אחרי שלב 1 אפשר לוודא בעצמך שהכללים פעילים:
1. בדף הכללים בקונסול לוחצים **Rules Playground**.
2. **Simulation type**: `create`. **Location**: `scores/test1`. משאירים את **Authenticated** כבוי.
3. לוחצים **Run**. התוצאה צריכה להיות ❌ **Denied**, כי אורח לא מחובר לא יכול לכתוב.
4. משנים את **Simulation type** ל-`get` ולוחצים **Run**. התוצאה צריכה להיות ✅ **Allowed**, כי כל אחד יכול לקרוא.

הבדיקה המלאה: לשחק משחק אחד באתר ולראות שמופיע "התוצאה נשמרה ✓" ושהתוצאה מופיעה בלוח המובילים.

## פיתוח
- כל שינוי נעשה בענף נפרד ומתמזג ל-`main` דרך Pull Request. המיזוג מפרסם את האתר אוטומטית.
- בדיקות הלוגיקה רצות עם Node:
  ```bash
  node --test tests/*.test.mjs
  ```
