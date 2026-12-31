/**
 * СЕРВИС ЗАКАЗОВ «КОНДИТОРИИ»: FIREBASE FIRESTORE + ЛОКАЛЬНЫЙ РЕЖИМ
 * ------------------------------------------------------------
 * Один и тот же интерфейс для index.html и barista.html:
 *   createOrder(payload)                 — создать заказ в коллекции orders
 *   subscribeToOrders({onData,onError})  — подписка в реальном времени
 *   updateOrderStatus(id, status)        — сменить статус заказа
 *
 * Если ключи Firebase ещё не вставлены, сервис работает в локальном режиме:
 * заказы хранятся в localStorage, а вкладки общаются через BroadcastChannel.
 */

import {
  firebaseConfig,
  isFirebaseConfigured,
} from "../firebase-config.js";

const FIREBASE_VERSION = "10.12.5";
const APP_SDK_URL = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`;
const FIRESTORE_SDK_URL = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`;

const ORDERS_COLLECTION = "orders";
const LOCAL_STORAGE_KEY = "konditoriya_orders_v1";
const LOCAL_CHANNEL_NAME = "konditoriya_orders";
const LOCAL_MAX_ORDERS = 80;
const FIRESTORE_QUERY_LIMIT = 100;

let firebasePromise = null;
let localChannel = null;
// Подписчики этой же вкладки: BroadcastChannel и событие storage
// не срабатывают в том окне, которое само записало данные.
const localListeners = new Set();

function notifyLocalListeners() {
  localListeners.forEach((listener) => {
    try {
      listener();
    } catch (error) {
      console.error("Ошибка обработчика локальных заказов:", error);
    }
  });
}

/** Включён ли локальный режим (ключи Firebase не заполнены). */
export function isDemoMode() {
  return !isFirebaseConfigured(firebaseConfig);
}

/** Проверка допустимого статуса заказа. */
export function isValidStatus(status) {
  return ["new", "in_progress", "done"].includes(status);
}

/* ───────────────────────── FIREBASE ───────────────────────── */

/** Ленивая загрузка SDK: происходит один раз и только при настроенном Firebase. */
function getFirebase() {
  if (!firebasePromise) {
    firebasePromise = (async () => {
      const [appSdk, firestoreSdk] = await Promise.all([
        import(APP_SDK_URL),
        import(FIRESTORE_SDK_URL),
      ]);
      const app = appSdk.initializeApp(firebaseConfig);
      const db = firestoreSdk.getFirestore(app);
      return { db, fs: firestoreSdk };
    })().catch((error) => {
      firebasePromise = null;
      throw error;
    });
  }
  return firebasePromise;
}

/* ───────────────────────── ЛОКАЛЬНЫЙ РЕЖИМ ────────────────── */

function getLocalChannel() {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!localChannel) localChannel = new BroadcastChannel(LOCAL_CHANNEL_NAME);
  return localChannel;
}

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Не удалось прочитать локальные заказы:", error);
    return [];
  }
}

function writeLocalOrders(orders) {
  const trimmed = orders
    .slice()
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
    .slice(0, LOCAL_MAX_ORDERS);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(trimmed));
  getLocalChannel()?.postMessage({ type: "orders:changed" });
  notifyLocalListeners();
}

/** Удалить все локальные заказы (кнопка на экране сотрудников в локальном режиме). */
export function clearDemoOrders() {
  if (!isDemoMode()) return;
  localStorage.removeItem(LOCAL_STORAGE_KEY);
  getLocalChannel()?.postMessage({ type: "orders:changed" });
  notifyLocalListeners();
}

/* ───────────────────────── ОБЩИЕ ХЕЛПЕРЫ ──────────────────── */

/** Приводит Firestore Timestamp / ISO-строку / число к миллисекундам. */
function toMillis(value) {
  if (!value) return null;
  if (typeof value === "number") return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.toDate === "function") return value.toDate().getTime();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

/** Единый формат заказа для интерфейса (независимо от источника). */
function normalizeOrder(id, data) {
  const createdAtMs =
    toMillis(data.createdAt) ?? toMillis(data.createdAtMs) ?? Date.now();
  const readyAtMs =
    toMillis(data.readyAt) ?? toMillis(data.readyAtMs) ?? createdAtMs;

  return {
    ...data,
    id,
    status: data.status || "new",
    items: Array.isArray(data.items) ? data.items : [],
    total: Number(data.total) || 0,
    totalItems: Number(data.totalItems) || 0,
    pickupOption: String(data.pickupOption || ""),
    pickupLabel: String(data.pickupLabel || ""),
    createdAtMs,
    readyAtMs,
    acceptedAtMs: toMillis(data.acceptedAt) ?? toMillis(data.acceptedAtMs),
    completedAtMs: toMillis(data.completedAt) ?? toMillis(data.completedAtMs),
  };
}

function cleanItems(items) {
  return (Array.isArray(items) ? items : []).map((item) => ({
    id: String(item.id || ""),
    name: String(item.name || ""),
    volume: String(item.volume || ""),
    price: Number(item.price) || 0,
    qty: Math.max(1, Number(item.qty) || 1),
  }));
}

/** Готовит документ заказа для записи. */
function buildOrderData(payload) {
  const readyAt =
    payload.readyAt instanceof Date
      ? payload.readyAt
      : new Date(payload.readyAt || Date.now());

  return {
    status: "new",
    customerName: String(payload.customerName || "").trim().slice(0, 80),
    phone: String(payload.phone || "").trim().slice(0, 30),
    phoneTel: String(payload.phoneTel || "").trim().slice(0, 20),
    items: cleanItems(payload.items),
    total: Math.max(0, Math.round(Number(payload.total) || 0)),
    totalItems: Math.max(0, Math.round(Number(payload.totalItems) || 0)),
    pickupMinutes: Math.max(1, Math.round(Number(payload.pickupMinutes) || 15)),
    pickupOption: String(payload.pickupOption || "").slice(0, 20),
    pickupLabel: String(payload.pickupLabel || "").slice(0, 80),
    readyAt,
    readyAtLabel: String(payload.readyAtLabel || ""),
    paymentMethod: payload.paymentMethod === "cash" ? "cash" : "card",
    paymentLabel: String(payload.paymentLabel || ""),
    comment: String(payload.comment || "").trim().slice(0, 400),
    source: String(payload.source || "website"),
  };
}

/* ───────────────────────── ПУБЛИЧНОЕ API ──────────────────── */

/**
 * Создаёт заказ.
 * @param {object} payload — данные заказа (см. buildOrderData)
 * @returns {Promise<{id: string, local: boolean}>}
 */
export async function createOrder(payload) {
  const order = buildOrderData(payload);

  if (isDemoMode()) {
    // Небольшая задержка имитирует сетевой запрос.
    await new Promise((resolve) => setTimeout(resolve, 320));
    const now = Date.now();
    const id = `kt-${now.toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const record = {
      ...order,
      id,
      readyAt: undefined, // в локальном режиме храним готовые миллисекунды
      createdAtMs: now,
      readyAtMs: order.readyAt.getTime(),
      acceptedAtMs: null,
      completedAtMs: null,
    };
    writeLocalOrders([record, ...readLocalOrders()]);
    return { id, local: true };
  }

  const { db, fs } = await getFirebase();
  const docData = {
    ...order,
    readyAt: fs.Timestamp.fromDate(order.readyAt),
    createdAt: fs.serverTimestamp(),
  };
  if (payload.turnstileToken) {
    docData.turnstileToken = String(payload.turnstileToken).slice(0, 4096);
  }

  const ref = await fs.addDoc(fs.collection(db, ORDERS_COLLECTION), docData);
  return { id: ref.id, local: false };
}

/**
 * Подписка на заказы в реальном времени.
 * @param {{onData: (orders: object[]) => void, onError?: (error: Error) => void}} handlers
 * @returns {() => void} функция отписки
 */
export function subscribeToOrders({ onData, onError }) {
  if (isDemoMode()) {
    // Одно и то же изменение в других вкладках приходит сразу по двум каналам
    // (BroadcastChannel и storage). Сравниваем снимок с прошлым, чтобы не
    // перерисовывать экран дважды и не терять подсветку нового заказа.
    let lastSnapshot = null;

    const emit = (force = false) => {
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY) || "";
        if (!force && raw === lastSnapshot) return;
        lastSnapshot = raw;
        const orders = readLocalOrders()
          .map((order) => normalizeOrder(order.id, order))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        onData(orders);
      } catch (error) {
        onError?.(error);
      }
    };

    const onStorage = (event) => {
      if (event.key === LOCAL_STORAGE_KEY || event.key === null) emit();
    };

    const channel = getLocalChannel();
    const onMessage = (event) => {
      if (event.data?.type === "orders:changed") emit();
    };

    window.addEventListener("storage", onStorage);
    channel?.addEventListener("message", onMessage);
    localListeners.add(emit);
    emit(true);

    return () => {
      window.removeEventListener("storage", onStorage);
      channel?.removeEventListener("message", onMessage);
      localListeners.delete(emit);
    };
  }

  let cancelled = false;
  let unsubscribe = () => {};

  getFirebase()
    .then(({ db, fs }) => {
      if (cancelled) return;
      const ordersQuery = fs.query(
        fs.collection(db, ORDERS_COLLECTION),
        fs.orderBy("createdAt", "desc"),
        fs.limit(FIRESTORE_QUERY_LIMIT)
      );
      unsubscribe = fs.onSnapshot(
        ordersQuery,
        (snapshot) => {
          const orders = snapshot.docs.map((docSnap) =>
            normalizeOrder(docSnap.id, docSnap.data())
          );
          onData(orders);
        },
        (error) => {
          onError?.(error);
        }
      );
    })
    .catch((error) => {
      onError?.(error);
    });

  return () => {
    cancelled = true;
    unsubscribe();
  };
}

/**
 * Меняет статус заказа: new → in_progress → done.
 * @param {string} orderId
 * @param {"new"|"in_progress"|"done"} status
 */
export async function updateOrderStatus(orderId, status) {
  if (!orderId) throw new Error("Не указан номер заказа.");
  if (!isValidStatus(status)) throw new Error(`Недопустимый статус: ${status}`);

  if (isDemoMode()) {
    const orders = readLocalOrders();
    const index = orders.findIndex((order) => order.id === orderId);
    if (index === -1) throw new Error("Заказ не найден.");
    const now = Date.now();
    const updated = { ...orders[index], status };
    if (status === "in_progress") updated.acceptedAtMs = now;
    if (status === "done") {
      updated.acceptedAtMs = updated.acceptedAtMs || now;
      updated.completedAtMs = now;
    }
    orders[index] = updated;
    writeLocalOrders(orders);
    return;
  }

  const { db, fs } = await getFirebase();
  const update = { status };
  if (status === "in_progress") update.acceptedAt = fs.serverTimestamp();
  if (status === "done") update.completedAt = fs.serverTimestamp();
  await fs.updateDoc(fs.doc(db, ORDERS_COLLECTION, orderId), update);
}
