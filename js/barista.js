/**
 * ЭКРАН СОТРУДНИКОВ «КОНДИТОРИЯ»
 * ------------------------------------------------------------
 * • вход по PIN (sessionStorage), выход из смены
 * • заказы в реальном времени: «Новые» → «Приняты в работу» → «Архив»
 * • звуковой сигнал через Web Audio API (js/audio.js)
 * • подсветка крупных заказов (свыше 1 500 ₽) и кнопка «Позвонить»
 * • локальный режим без Firebase: localStorage + BroadcastChannel
 */

import { BARISTA_PIN } from "../firebase-config.js";
import {
  clearDemoOrders,
  createOrder,
  isDemoMode,
  subscribeToOrders,
  updateOrderStatus,
} from "./order-service.js";
import { playBell, unlockAudio } from "./audio.js";

const UNLOCK_KEY = "konditoriya_barista_unlocked_v1";
const SOUND_KEY = "konditoriya_barista_sound_v1";
const BASE_TITLE = "Экран сотрудников — Кондитория";
const LARGE_ORDER_TOTAL = 1500;
const LARGE_ORDER_TEXT = "Крупный заказ — рекомендуется позвонить перед сборкой";
const localMode = isDemoMode();

/* ───────────────────────── Иконки ────────────────────────── */

const ICONS = {
  bell: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 8.5a6 6 0 0 0-12 0c0 6-2.3 7.2-2.3 7.2h16.6S18 14.5 18 8.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 19.2a2.2 2.2 0 0 0 4 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4.2 3.3 19.3h17.4L12 4.2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10v4.2m0 2.4v.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12.6 4.4 4.4L19 7.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.6 3.5h2.7l1.3 3.6-1.8 1.5a12.7 12.7 0 0 0 6.1 6.1l1.5-1.8 3.6 1.3v2.7a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  card: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.2" y="5.5" width="17.6" height="13" rx="2.6" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 10h17M7 14.6h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  cash: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6.5" width="18" height="11" rx="2.4" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="2.6" stroke="currentColor" stroke-width="1.7"/><path d="M6.4 9.4v5.2M17.6 9.4v5.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.6" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5m0-8.1v.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  warning: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4.2 3.3 19.3h17.4L12 4.2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10v4.2m0 2.4v.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  bag: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.8 8.4h12.4l-1 11.2H6.8L5.8 8.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8.4V7a3 3 0 0 1 6 0v1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
};

/* ───────────────────────── DOM ───────────────────────────── */

const $ = (id) => document.getElementById(id);

const loginScreen = $("loginScreen");
const loginCard = $("loginCard");
const loginForm = $("loginForm");
const pinInput = $("pinInput");
const loginError = $("loginError");

const baristaApp = $("baristaApp");
const serviceBar = $("demoBanner");
const testCreateOrderBtn = $("demoCreateOrder");
const testClearOrdersBtn = $("demoClearOrders");

const connectionStatus = $("connectionStatus");
const connectionText = $("connectionText");
const baristaClock = $("baristaClock");
const soundToggle = $("soundToggle");
const soundToggleText = $("soundToggleText");
const logoutBtn = $("logoutBtn");
const boardDate = $("boardDate");

const statNew = $("statNew");
const statInProgress = $("statInProgress");
const statDone = $("statDone");
const statActiveSum = $("statActiveSum");
const connectionError = $("connectionError");

const newOrdersEl = $("newOrders");
const newEmptyEl = $("newEmpty");
const newCountEl = $("newCount");
const progressOrdersEl = $("progressOrders");
const progressEmptyEl = $("progressEmpty");
const progressCountEl = $("progressCount");

const archiveToggle = $("archiveToggle");
const archiveBody = $("archiveBody");
const archiveOrdersEl = $("archiveOrders");
const archiveEmptyEl = $("archiveEmpty");
const archiveCountEl = $("archiveCount");

const toastsEl = $("baristaToasts");

/* ───────────────────────── Состояние ─────────────────────── */

const state = {
  orders: [],
  hasSnapshot: false,
  knownIds: new Set(),
  busyIds: new Set(),
  freshIds: new Set(),
  soundEnabled: readSession(SOUND_KEY) === "1",
  unread: 0,
  flashOn: false,
  archiveOpen: false,
  unsubscribe: null,
  subscribeToken: 0,
};

let titleTimer = null;
let unreadClearTimer = null;
let clockTimer = null;
let testCreateBusy = false;
let testSampleIndex = 0;

/* ───────────────────────── Утилиты ───────────────────────── */

function readSession(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    /* приватный режим — просто игнорируем */
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[char];
  });
}

function formatPrice(value) {
  return `${new Intl.NumberFormat("ru-RU").format(Number(value) || 0)} ₽`;
}

function plural(count, forms) {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatTime(ms) {
  const date = new Date(Number(ms));
  if (Number.isNaN(date.getTime())) return "";
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function formatCreatedLabel(ms) {
  const date = new Date(Number(ms));
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return `сегодня в ${formatTime(ms)}`;
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)} в ${formatTime(ms)}`;
}

function getOrderNumber(id) {
  const clean = String(id || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `#${clean.slice(-4) || "0000"}`;
}

/** Безопасная ссылка tel: только цифры и ведущий «+». */
function sanitizeTel(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 11 && digits.startsWith("8")) digits = `7${digits.slice(1)}`;
  if (digits.length === 10) digits = `7${digits}`;
  if (digits.length === 11 && digits.startsWith("7")) return `+${digits}`;
  if (digits.length >= 10) return `+${digits}`;
  return "";
}

function formatPhoneDisplay(order) {
  const raw = String(order.phone || "").trim();
  if (raw) return raw;
  const tel = sanitizeTel(order.phoneTel);
  if (!tel) return "Телефон не указан";
  const digits = tel.slice(1);
  if (digits.length === 11) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  }
  return tel;
}

function getOrderTotals(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const computed = items.reduce(
    (acc, item) => {
      const qty = Math.max(1, Number(item.qty) || 1);
      const price = Math.max(0, Number(item.price) || 0);
      acc.total += qty * price;
      acc.totalItems += qty;
      return acc;
    },
    { total: 0, totalItems: 0 }
  );
  return {
    items,
    total: Number(order.total) || computed.total,
    totalItems: Number(order.totalItems) || computed.totalItems,
  };
}

/** Крупный заказ — сумма свыше 1 500 ₽. */
function isLargeOrder(order) {
  const { total } = getOrderTotals(order);
  return total > LARGE_ORDER_TOTAL;
}

/* ───────────────────────── Уведомления ───────────────────── */

function showToast(message, type = "info", icon = ICONS.info, duration = 4200) {
  if (!toastsEl) return;
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  toast.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
  toastsEl.append(toast);
  while (toastsEl.children.length > 4) {
    toastsEl.firstElementChild?.remove();
  }
  window.setTimeout(() => {
    toast.classList.add("is-hiding");
    window.setTimeout(() => toast.remove(), 240);
  }, duration);
}

/* ───────────────────────── Звук и заголовок ──────────────── */

function syncSoundUI() {
  const on = state.soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(on));
  soundToggleText.textContent = on ? "Звук уведомлений включён" : "Включить звук уведомлений";
  if (on) soundToggle.classList.remove("is-alert");
}

async function handleSoundToggle() {
  if (state.soundEnabled) {
    state.soundEnabled = false;
    writeSession(SOUND_KEY, "0");
    syncSoundUI();
    showToast("Звук уведомлений выключен.", "info", ICONS.bell);
    return;
  }

  soundToggle.disabled = true;
  try {
    await unlockAudio();
    state.soundEnabled = true;
    writeSession(SOUND_KEY, "1");
    syncSoundUI();
    await playBell({ repeat: 1 });
    showToast("Звук включён — проверили сигнал.", "success", ICONS.check);
  } catch (error) {
    console.error("Не удалось включить звук:", error);
    state.soundEnabled = false;
    writeSession(SOUND_KEY, "0");
    syncSoundUI();
    showToast(
      "Не удалось включить звук: браузер заблокировал звук или не поддерживает Web Audio.",
      "error",
      ICONS.alert,
      5600
    );
  } finally {
    soundToggle.disabled = false;
  }
}

function updateTitle() {
  if (state.unread > 0) {
    document.title = state.flashOn
      ? `Новый заказ! (${state.unread}) — Кондитория`
      : `(${state.unread}) ${BASE_TITLE}`;
  } else {
    document.title = BASE_TITLE;
  }
}

function startTitleFlash() {
  if (!titleTimer) {
    titleTimer = window.setInterval(() => {
      state.flashOn = !state.flashOn;
      updateTitle();
    }, 1000);
  }
  updateTitle();
}

function clearUnread() {
  window.clearTimeout(unreadClearTimer);
  unreadClearTimer = null;
  if (state.unread === 0 && !titleTimer) return;
  state.unread = 0;
  state.flashOn = false;
  window.clearInterval(titleTimer);
  titleTimer = null;
  updateTitle();
}

function scheduleUnreadClear() {
  window.clearTimeout(unreadClearTimer);
  unreadClearTimer = window.setTimeout(() => {
    if (!document.hidden) clearUnread();
  }, 9000);
}

function notifyNewOrders(newOnes) {
  newOnes.forEach((order) => state.freshIds.add(String(order.id)));
  state.unread += newOnes.length;
  startTitleFlash();
  scheduleUnreadClear();

  const first = newOnes[0];
  const { total } = getOrderTotals(first);
  const number = getOrderNumber(first.id);
  const name = String(first.customerName || "").trim();
  const who = name ? ` (${name})` : "";

  if (newOnes.length === 1) {
    showToast(
      `Новый заказ ${number}${who} на ${formatPrice(total)}!`,
      "new",
      ICONS.bell,
      6000
    );
  } else {
    showToast(
      `Новые заказы: ${newOnes.length} шт. — ${newOnes.map((o) => getOrderNumber(o.id)).join(", ")}`,
      "new",
      ICONS.bell,
      6000
    );
  }

  if (state.soundEnabled) {
    playBell({ repeat: 2, volume: 0.5 }).catch((error) => {
      console.error("Не удалось проиграть звук:", error);
    });
  } else {
    soundToggle.classList.add("is-alert");
    showToast(
      "Звук выключен — нажмите «Включить звук уведомлений», чтобы слышать новые заказы.",
      "info",
      ICONS.bell,
      6000
    );
  }
}

/* ───────────────────────── Карточки заказов ──────────────── */

function sortActive(orders) {
  return orders.slice().sort((a, b) => {
    const readyA = a.readyAtMs || a.createdAtMs || 0;
    const readyB = b.readyAtMs || b.createdAtMs || 0;
    if (readyA !== readyB) return readyA - readyB;
    return (a.createdAtMs || 0) - (b.createdAtMs || 0);
  });
}

function statusLabel(status) {
  if (status === "in_progress") return "Принят в работу";
  if (status === "done") return "Собран / выдан";
  return "Новый заказ";
}

function renderItemsHtml(items) {
  if (items.length === 0) {
    return `<li class="order-item"><span class="order-item__name">Состав заказа не указан</span></li>`;
  }

  return items
    .map((item) => {
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      const price = Math.max(0, Number(item.price) || 0);
      const metaParts = [];
      if (item.volume) metaParts.push(escapeHtml(item.volume));
      metaParts.push(`${formatPrice(price)}/шт.`);
      return `
        <li class="order-item">
          <span class="order-item__qty">${qty}×</span>
          <span class="order-item__name">${escapeHtml(item.name || "Позиция")}<small>${metaParts.join(" · ")}</small></span>
          <span class="order-item__sum">${formatPrice(price * qty)}</span>
        </li>
      `;
    })
    .join("");
}

function renderActionButton(order, column) {
  const id = escapeHtml(order.id);
  const busy = state.busyIds.has(String(order.id));
  const disabled = busy ? ' disabled aria-busy="true"' : "";

  if (column === "new") {
    return `
      <button type="button" class="order-btn order-btn--accept${busy ? " is-loading" : ""}" data-order-action="in_progress" data-order-id="${id}"${disabled}>
        <span class="order-btn__spinner" aria-hidden="true"></span>
        <span class="order-btn__label">${busy ? "Принимаем…" : "Принят в работу"}</span>
      </button>
    `;
  }
  if (column === "progress") {
    return `
      <button type="button" class="order-btn order-btn--done${busy ? " is-loading" : ""}" data-order-action="done" data-order-id="${id}"${disabled}>
        <span class="order-btn__spinner" aria-hidden="true"></span>
        <span class="order-btn__label">${busy ? "Сохраняем…" : "Собран / Выдан"}</span>
      </button>
    `;
  }
  return "";
}

function renderOrderCard(order, column = "new") {
  const { items, total, totalItems } = getOrderTotals(order);
  const id = String(order.id || "");
  const status = order.status || "new";
  const fresh = state.freshIds.has(id);
  const large = isLargeOrder(order);
  const customerName = String(order.customerName || "").trim() || "Гость";
  const displayPhone = formatPhoneDisplay(order);
  const tel = sanitizeTel(order.phoneTel) || sanitizeTel(order.phone);

  const readyRaw = String(order.readyAtLabel || "").trim() || formatTime(order.readyAtMs);
  const readyText = readyRaw ? `к ${readyRaw}` : "—";
  const readyAtMs = Number(order.readyAtMs) || 0;

  const createdLabel = formatCreatedLabel(order.createdAtMs);
  const acceptedLabel =
    status === "in_progress" && order.acceptedAtMs
      ? `Принят в ${formatTime(order.acceptedAtMs)} · `
      : "";
  const timeLine =
    column === "archive"
      ? `Создан ${createdLabel}`
      : `${acceptedLabel}Создан ${createdLabel}`;

  const paymentMethod = order.paymentMethod === "cash" ? "cash" : "card";
  const paymentLabel =
    String(order.paymentLabel || "").trim() ||
    (paymentMethod === "cash" ? "Наличными" : "Картой на кассе");
  const paymentIcon = paymentMethod === "cash" ? ICONS.cash : ICONS.card;

  const phoneLine = tel
    ? `<a class="order-customer__phone" href="tel:${escapeHtml(tel)}">${escapeHtml(displayPhone)}</a>`
    : `<span class="order-customer__phone">${escapeHtml(displayPhone)}</span>`;

  const callBlock = tel
    ? `<a href="tel:${escapeHtml(tel)}" class="order-call" aria-label="Позвонить: ${escapeHtml(customerName)}, ${escapeHtml(displayPhone)}">${ICONS.phone}<span>Позвонить</span><small>${escapeHtml(displayPhone)}</small></a>`
    : `<span class="order-call is-disabled">${ICONS.phone}<span>Позвонить</span></span>`;

  const comment = String(order.comment || "").trim();
  const commentHtml = comment
    ? `<p class="order-comment"><strong>Комментарий</strong>${escapeHtml(comment)}</p>`
    : "";

  const warningHtml = large
    ? `<div class="order-warning" role="note">${ICONS.warning}<span>${LARGE_ORDER_TEXT}</span></div>`
    : "";

  const totalWord = plural(totalItems, ["позиция", "позиции", "позиций"]);
  const doneNote =
    column === "archive"
      ? `<span class="order-done-time">${
          order.completedAtMs ? `Выдан в ${formatTime(order.completedAtMs)}` : "Выдан"
        }</span>`
      : "";

  const actionBtn = renderActionButton(order, column);
  const foot =
    column === "archive"
      ? `
        <footer class="order-card__foot order-card__foot--done">
          <div class="order-total">
            <span class="order-total__label">${totalItems} ${totalWord} · итого</span>
            <strong class="order-total__sum">${formatPrice(total)}</strong>
          </div>
          ${doneNote}
        </footer>
      `
      : `
        <footer class="order-card__foot">
          <div class="order-total">
            <span class="order-total__label">${totalItems} ${totalWord} · итого</span>
            <strong class="order-total__sum">${formatPrice(total)}</strong>
          </div>
          ${actionBtn}
        </footer>
      `;

  return `
    <article class="order-card order-card--${escapeHtml(status)}${fresh ? " order-card--fresh" : ""}${large ? " order-card--large" : ""}" data-order-id="${escapeHtml(id)}" data-status="${escapeHtml(status)}">
      <header class="order-card__head">
        <div class="order-card__id">
          <span class="order-number">${escapeHtml(getOrderNumber(id))}</span>
          <span class="order-status order-status--${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</span>
          <span class="order-time">${escapeHtml(timeLine)}</span>
        </div>
        <div class="order-ready"${column === "archive" ? "" : ` data-ready-at="${readyAtMs}"`}>
          <span class="order-ready__label">Готовность</span>
          <strong class="order-ready__time">${escapeHtml(readyText)}</strong>
        </div>
      </header>
      ${warningHtml}
      <div class="order-customer">
        <div class="order-customer__info">
          <span class="order-customer__name">${escapeHtml(customerName)}</span>
          ${phoneLine}
        </div>
        <span class="pay-pill pay-pill--${paymentMethod}">${paymentIcon}<span>${escapeHtml(paymentLabel)}</span></span>
      </div>
      <ul class="order-items">${renderItemsHtml(items)}</ul>
      ${commentHtml}
      ${callBlock}
      ${foot}
    </article>
  `;
}

function renderAll() {
  const active = state.orders.filter((o) => o.status === "new" || o.status === "in_progress");
  const newOrders = sortActive(active.filter((o) => o.status === "new"));
  const progressOrders = sortActive(active.filter((o) => o.status === "in_progress"));
  const doneOrders = state.orders
    .filter((o) => o.status === "done")
    .sort(
      (a, b) =>
        (b.completedAtMs || b.createdAtMs || 0) - (a.completedAtMs || a.createdAtMs || 0)
    );

  newOrdersEl.innerHTML = newOrders.map((o) => renderOrderCard(o, "new")).join("");
  newOrdersEl.hidden = newOrders.length === 0;
  newEmptyEl.hidden = newOrders.length > 0;
  newCountEl.textContent = String(newOrders.length);

  progressOrdersEl.innerHTML = progressOrders
    .map((o) => renderOrderCard(o, "progress"))
    .join("");
  progressOrdersEl.hidden = progressOrders.length === 0;
  progressEmptyEl.hidden = progressOrders.length > 0;
  progressCountEl.textContent = String(progressOrders.length);

  archiveOrdersEl.innerHTML = doneOrders
    .map((o) => renderOrderCard(o, "archive"))
    .join("");
  archiveEmptyEl.hidden = doneOrders.length > 0;
  archiveCountEl.textContent = String(doneOrders.length);

  archiveToggle.setAttribute("aria-expanded", String(state.archiveOpen));
  archiveBody.hidden = !state.archiveOpen;

  const activeSum = active.reduce((sum, o) => sum + getOrderTotals(o).total, 0);
  statNew.textContent = String(newOrders.length);
  statInProgress.textContent = String(progressOrders.length);
  statDone.textContent = String(doneOrders.length);
  statActiveSum.textContent = formatPrice(activeSum);

  // Подсветка «свежих» карточек действует только на один рендер.
  state.freshIds.clear();
  updateOverdueFlags();
}

function updateOverdueFlags() {
  const now = Date.now();
  document.querySelectorAll(".order-ready[data-ready-at]").forEach((el) => {
    const readyAt = Number(el.dataset.readyAt);
    el.classList.toggle(
      "is-overdue",
      Number.isFinite(readyAt) && readyAt > 0 && readyAt < now - 30000
    );
  });
}

/* ───────────────────────── Подписка ──────────────────────── */

function setConnection(stateName, text) {
  connectionStatus.dataset.state = stateName;
  connectionText.textContent = text;
}

function hideConnectionError() {
  connectionError.hidden = true;
  connectionError.innerHTML = "";
}

function describeSubscribeError(error) {
  const code = String(error?.code || error?.message || "");
  if (code.includes("permission-denied")) {
    return "Нет доступа к заказам. Обратитесь к администратору.";
  }
  if (code.includes("unavailable") || code.includes("network") || code.includes("offline")) {
    return "Нет связи с сервисом заказов. Проверьте интернет-соединение.";
  }
  return "Не удалось подключиться к сервису заказов. Попробуйте переподключиться.";
}

function handleSubscribeError(error) {
  console.error("Ошибка подписки на заказы:", error);
  setConnection("offline", "Нет соединения");
  connectionError.innerHTML = `
    <span>${escapeHtml(describeSubscribeError(error))}</span>
    <button type="button" id="retryConnection">Переподключиться</button>
  `;
  connectionError.hidden = false;
}

function stopSubscription() {
  state.subscribeToken += 1;
  if (state.unsubscribe) {
    try {
      state.unsubscribe();
    } catch (error) {
      console.warn("Ошибка отписки:", error);
    }
    state.unsubscribe = null;
  }
}

function startSubscription() {
  stopSubscription();
  const token = state.subscribeToken;
  state.hasSnapshot = false;
  state.knownIds = new Set();
  hideConnectionError();

  if (localMode) setConnection("local", "Синхронизация");
  else setConnection("connecting", "Подключение…");

  try {
    state.unsubscribe = subscribeToOrders({
      onData: (orders) => {
        if (token !== state.subscribeToken) return;
        handleOrders(orders);
      },
      onError: (error) => {
        if (token !== state.subscribeToken) return;
        handleSubscribeError(error);
      },
    });
  } catch (error) {
    handleSubscribeError(error);
  }
}

function handleOrders(rawOrders) {
  const orders = Array.isArray(rawOrders) ? rawOrders : [];
  state.orders = orders;
  const incomingIds = new Set(orders.map((o) => String(o.id)));

  hideConnectionError();
  if (localMode) setConnection("local", "Синхронизация");
  else setConnection("online", "Онлайн");

  if (!state.hasSnapshot) {
    // Первый снимок: запоминаем существующие заказы без звука.
    state.hasSnapshot = true;
    state.knownIds = incomingIds;
  } else {
    const newOnes = orders.filter(
      (o) => o.status === "new" && !state.knownIds.has(String(o.id))
    );
    state.knownIds = incomingIds;
    if (newOnes.length > 0) notifyNewOrders(newOnes);
  }

  renderAll();
}

/* ───────────────────────── Действия с заказами ───────────── */

function statusErrorText(error) {
  const code = String(error?.code || error?.message || "");
  if (code.includes("permission-denied")) {
    return "Нет прав на изменение заказа. Обратитесь к администратору.";
  }
  if (code.includes("unavailable") || code.includes("network")) {
    return "Нет связи с сервисом заказов. Статус не сохранён — попробуйте ещё раз.";
  }
  if (code.includes("not-found")) {
    return "Заказ не найден — возможно, его уже удалили.";
  }
  return "Не удалось изменить статус заказа. Попробуйте ещё раз.";
}

function handleOrderAction(event) {
  const button = event.target.closest("[data-order-action]");
  if (!button) return;

  const id = button.dataset.orderId;
  const next = button.dataset.orderAction;
  if (!id || !["in_progress", "done"].includes(next)) return;
  if (state.busyIds.has(id)) return;

  const order = state.orders.find((o) => String(o.id) === String(id));
  if (!order) return;
  if (next === "in_progress" && order.status !== "new") return;
  if (next === "done" && order.status !== "in_progress") return;

  state.busyIds.add(id);
  renderAll();

  updateOrderStatus(id, next)
    .then(() => {
      // Оптимистично обновляем локальную копию, не дожидаясь снимка.
      const local = state.orders.find((o) => String(o.id) === String(id));
      if (!local) return;
      local.status = next;
      if (next === "in_progress") {
        local.acceptedAtMs = local.acceptedAtMs || Date.now();
      }
      if (next === "done") {
        local.acceptedAtMs = local.acceptedAtMs || Date.now();
        local.completedAtMs = local.completedAtMs || Date.now();
      }
    })
    .catch((error) => {
      console.error("Не удалось обновить статус заказа:", error);
      showToast(statusErrorText(error), "error", ICONS.alert, 5600);
    })
    .finally(() => {
      state.busyIds.delete(id);
      renderAll();
    });
}

/* ───────────────────────── Тестовые заказы ───────────────── */

const TEST_ORDER_SAMPLES = [
  {
    customerName: "Анна",
    phone: "+7 (913) 555-12-34",
    phoneTel: "+79135551234",
    pickupMinutes: 15,
    paymentMethod: "card",
    paymentLabel: "Картой на кассе",
    comment: "Упаковать в подарочную коробку, пожалуйста. Без корицы.",
    items: [
      { id: "cheesecake", name: "Чизкейк Нью-Йорк", volume: "120 г", price: 249, qty: 1 },
      { id: "cappuccino", name: "Капучино", volume: "300 мл", price: 170, qty: 1 },
    ],
  },
  {
    customerName: "Дмитрий",
    phone: "+7 (902) 555-77-01",
    phoneTel: "+79025557701",
    pickupMinutes: 30,
    paymentMethod: "cash",
    paymentLabel: "Наличными",
    comment: "Приду с собакой. Пожалуйста, положите салфетки.",
    items: [
      { id: "raf", name: "Раф цитрусовый / ванильный", volume: "300 мл", price: 210, qty: 2 },
      { id: "eclair", name: "Эклер ванильно-карамельный", volume: "85 г", price: 189, qty: 1 },
      { id: "macaron", name: "Макаронс", volume: "35 г", price: 199, qty: 2 },
    ],
  },
  {
    customerName: "Мария",
    phone: "+7 (923) 555-40-08",
    phoneTel: "+79235554008",
    pickupMinutes: 45,
    paymentMethod: "card",
    paymentLabel: "Картой на кассе",
    comment: "Большой заказ в офис: упакуйте, пожалуйста, в две коробки.",
    items: [
      { id: "cheesecake", name: "Чизкейк Нью-Йорк", volume: "120 г", price: 249, qty: 3 },
      { id: "macaron", name: "Макаронс", volume: "35 г", price: 199, qty: 4 },
      { id: "latte", name: "Латте", volume: "300 мл", price: 180, qty: 2 },
    ],
  },
];

function formatTimeFromDate(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

async function handleTestCreateOrder() {
  if (testCreateBusy) return;
  testCreateBusy = true;
  testCreateOrderBtn.disabled = true;

  try {
    const sample = TEST_ORDER_SAMPLES[testSampleIndex % TEST_ORDER_SAMPLES.length];
    testSampleIndex += 1;

    const items = sample.items.map((item) => ({ ...item }));
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const totalItems = items.reduce((sum, item) => sum + item.qty, 0);
    const readyAt = new Date(Date.now() + sample.pickupMinutes * 60 * 1000);

    await createOrder({
      customerName: sample.customerName,
      phone: sample.phone,
      phoneTel: sample.phoneTel,
      items,
      total,
      totalItems,
      pickupMinutes: sample.pickupMinutes,
      pickupOption: String(sample.pickupMinutes),
      pickupLabel: `Через ${sample.pickupMinutes} минут`,
      readyAt,
      readyAtLabel: formatTimeFromDate(readyAt),
      paymentMethod: sample.paymentMethod,
      paymentLabel: sample.paymentLabel,
      comment: sample.comment,
      source: "test-order",
    });
  } catch (error) {
    console.error("Не удалось создать тестовый заказ:", error);
    showToast("Не удалось создать тестовый заказ. Попробуйте ещё раз.", "error", ICONS.alert);
  } finally {
    testCreateBusy = false;
    testCreateOrderBtn.disabled = false;
  }
}

function handleTestClearOrders() {
  if (!window.confirm("Очистить список заказов в этом браузере?")) return;
  clearDemoOrders();
  showToast("Список заказов очищен.", "info", ICONS.info);
}

/* ───────────────────────── Вход и часы ───────────────────── */

function showLoginError(message) {
  loginError.textContent = message;
  loginError.hidden = false;
  pinInput.setAttribute("aria-invalid", "true");
}

function clearLoginError() {
  loginError.hidden = true;
  loginError.textContent = "";
  pinInput.removeAttribute("aria-invalid");
}

function showLogin() {
  baristaApp.hidden = true;
  loginScreen.hidden = false;
  pinInput.value = "";
  clearLoginError();
  window.requestAnimationFrame(() => pinInput.focus({ preventScroll: true }));
}

function handleLoginSubmit(event) {
  event.preventDefault();
  const entered = pinInput.value.trim();

  if (!entered) {
    showLoginError("Введите PIN-код.");
    pinInput.focus();
    return;
  }

  if (entered !== String(BARISTA_PIN)) {
    showLoginError("Неверный PIN-код. Попробуйте ещё раз.");
    loginCard.classList.remove("is-shaking");
    void loginCard.offsetWidth;
    loginCard.classList.add("is-shaking");
    pinInput.select();
    return;
  }

  unlockApp();
}

function unlockApp() {
  writeSession(UNLOCK_KEY, "1");
  loginScreen.hidden = true;
  baristaApp.hidden = false;
  clearLoginError();
  document.title = BASE_TITLE;
  syncSoundUI();
  renderAll();
  startSubscription();
  armAudioUnlock();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function logout() {
  writeSession(UNLOCK_KEY, null);
  stopSubscription();
  clearUnread();
  state.orders = [];
  state.busyIds.clear();
  state.knownIds = new Set();
  state.hasSnapshot = false;
  renderAll();
  showLogin();
}

/** Разблокировка Web Audio при первом жесте (если звук был включён ранее). */
function armAudioUnlock() {
  const unlock = () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    if (state.soundEnabled) {
      unlockAudio().catch(() => {});
    }
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

function startClock() {
  const tick = () => {
    const now = new Date();
    baristaClock.textContent = now.toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const dateLabel = now.toLocaleDateString("ru-RU", {
      weekday: "short",
      day: "numeric",
      month: "long",
    });
    boardDate.textContent = `Смена · ${dateLabel}`;
    updateOverdueFlags();
  };
  tick();
  window.clearInterval(clockTimer);
  clockTimer = window.setInterval(tick, 1000);
}

/* ───────────────────────── События ───────────────────────── */

function bindEvents() {
  pinInput.addEventListener("input", clearLoginError);
  loginForm.addEventListener("submit", handleLoginSubmit);
  loginCard.addEventListener("animationend", () => loginCard.classList.remove("is-shaking"));

  logoutBtn.addEventListener("click", logout);
  soundToggle.addEventListener("click", handleSoundToggle);
  testCreateOrderBtn.addEventListener("click", handleTestCreateOrder);
  testClearOrdersBtn.addEventListener("click", handleTestClearOrders);

  baristaApp.addEventListener("click", handleOrderAction);

  archiveToggle.addEventListener("click", () => {
    state.archiveOpen = !state.archiveOpen;
    archiveToggle.setAttribute("aria-expanded", String(state.archiveOpen));
    archiveBody.hidden = !state.archiveOpen;
  });

  connectionError.addEventListener("click", (event) => {
    if (event.target.closest("#retryConnection")) {
      startSubscription();
    }
  });

  // Снимаем «непрочитанное» при возврате на вкладку.
  window.addEventListener("focus", () => {
    if (!document.hidden) clearUnread();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) clearUnread();
  });

  // Индикатор сети в реальном режиме Firestore.
  if (!localMode) {
    window.addEventListener("offline", () => {
      if (state.hasSnapshot) setConnection("offline", "Нет сети");
    });
    window.addEventListener("online", () => {
      if (state.hasSnapshot) setConnection("online", "Онлайн");
    });
  }
}

/* ───────────────────────── Запуск ────────────────────────── */

function init() {
  serviceBar.hidden = !localMode;
  syncSoundUI();
  bindEvents();
  startClock();

  if (readSession(UNLOCK_KEY) === "1") {
    unlockApp();
  } else {
    showLogin();
  }
}

init();
