/**
 * НАСТРОЙКИ ПРОЕКТА «КОНДИТОРИЯ» (г. Ачинск, 3-й микрорайон, 9)
 * ------------------------------------------------------------
 * 1. Замените значения в firebaseConfig на ключи своего проекта.
 * 2. Придумайте PIN для входа на экран сотрудников (barista.html).
 * 3. При желании укажите site key Cloudflare Turnstile.
 *
 * Пока Firebase не настроен, сайт работает в локальном режиме:
 * заказы сохраняются в localStorage браузера, а barista.html
 * показывает их в реальном времени через BroadcastChannel.
 * Как только вы вставите реальные ключи, оба экрана
 * автоматически переключатся на Firestore. В интерфейсе гостя
 * технические подсказки о режиме не показываются.
 */

// ── 1. FIREBASE ──────────────────────────────────────────────
// Где взять: console.firebase.google.com → ваш проект →
// шестерёнка «Project settings» → General → Your apps →
// Web app → «SDK setup and configuration» → Config.
// Не забудьте создать Cloud Firestore (Create database).
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
  // measurementId: "G-XXXXXXXXXX", // необязательно
};

// ── 2. ЭКРАН СОТРУДНИКОВ ────────────────────────────────────
// PIN для входа в barista.html. Смените на свой!
// Важно: это простая защита от случайных посетителей, а не
// полноценная авторизация (код виден в исходниках страницы).
export const BARISTA_PIN = "1234";

// ── 3. CLOUDFLARE TURNSTILE ──────────────────────────────────
// Где взять: dash.cloudflare.com → Turnstile → Add widget.
// Укажите домен сайта (для GitHub Pages / Vercel) и вставьте Site Key.
// Оставьте "YOUR_SITE_KEY", чтобы блок проверки не создавался
// и внешний скрипт не загружался.
// Secret Key НИКОГДА не храните на фронтенде: он нужен только
// для серверной проверки токена (Cloud Function / свой API).
export const TURNSTILE_SITE_KEY = "YOUR_SITE_KEY";

// ── СЛУЖЕБНЫЕ ПРОВЕРКИ (менять не нужно) ─────────────────────

/** Заглушка ли это (YOUR_..., пустая строка и т. п.). */
export function isPlaceholder(value) {
  if (typeof value !== "string") return true;
  const clean = value.trim();
  return !clean || /YOUR_|ВАШ_|PASTE_|XXXXXXXX/i.test(clean);
}

/** Настроен ли Firebase: достаточно apiKey, projectId и appId. */
export function isFirebaseConfigured(config = firebaseConfig) {
  return ["apiKey", "projectId", "appId"].every(
    (key) => !isPlaceholder(config[key])
  );
}

/** Настроен ли видимый виджет Turnstile. */
export function isTurnstileConfigured(key = TURNSTILE_SITE_KEY) {
  return !isPlaceholder(key);
}
