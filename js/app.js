/**
 * ГЛАВНАЯ СТРАНИЦА КАФЕ-КОНДИТЕРСКОЙ «КОНДИТОРИЯ»
 * (г. Ачинск, 3-й микрорайон, 9)
 * ------------------------------------------------------------
 * • меню встроено в этот файл: категории, поиск, карточки с SVG-иллюстрациями
 * • корзина с сохранением в localStorage
 * • модальное окно предзаказа + маска телефона + время готовности
 * • отправка в Firestore (или локальное сохранение без ключей)
 * • Honeypot + Cloudflare Turnstile (подключается только при реальном ключе)
 */

import {
  TURNSTILE_SITE_KEY,
  isTurnstileConfigured,
} from "../firebase-config.js";
import { createOrder } from "./order-service.js";

/* ───────────────────────── Меню ──────────────────────────── */

const MENU_CATEGORIES = [
  { id: "all", label: "Все" },
  { id: "dessert", label: "Десерты" },
  { id: "coffee", label: "Кофе" },
  { id: "drinks", label: "Авторские напитки" },
  { id: "tea", label: "К чаю и перекус" },
];

const MENU_ITEMS = [
  // ── ДЕСЕРТЫ ─────────────────────────────────────────────────
  {
    id: "kartoshka",
    name: "Картошка",
    volume: "60 г",
    price: 149,
    category: "dessert",
    art: "potato",
    tone: "cocoa",
    badge: "Хит",
    description:
      "Молочный шоколад со сливками, шоколадный бисквит, глазированная в белом шоколаде и какао.",
    keywords: ["десерт", "шоколад", "бисквит", "какао", "сладкое"],
  },
  {
    id: "macaron",
    name: "Макаронс",
    volume: "35 г",
    price: 199,
    category: "dessert",
    art: "macaron",
    tone: "rose",
    badge: "Французская классика",
    description:
      "Французский десерт из миндальной муки и меренги, начинка из нежного взбитого ганаша.",
    keywords: ["десерт", "макаронс", "миндаль", "ганаш", "сладкое"],
  },
  {
    id: "syrkok",
    name: "Сырок глазированный",
    volume: "90 г",
    price: 149,
    category: "dessert",
    art: "syrkok",
    tone: "cream",
    badge: "С детства",
    description:
      "Кисломолочный продукт на основе творога, глазируется хрустящим молочным шоколадом.",
    keywords: ["десерт", "творог", "сырок", "шоколад", "сладкое"],
  },
  {
    id: "cheesecake",
    name: "Чизкейк Нью-Йорк",
    volume: "120 г",
    price: 249,
    category: "dessert",
    art: "cheesecake",
    tone: "cream",
    badge: "Хит",
    description: "Нежный сливочный сыр на песочной основе с ванилью.",
    keywords: ["десерт", "чизкейк", "сыр", "ваниль", "сладкое"],
  },
  {
    id: "eclair",
    name: "Эклер ванильно-карамельный",
    volume: "85 г",
    price: 189,
    category: "dessert",
    art: "eclair",
    tone: "caramel",
    badge: "Авторский",
    description:
      "Заварное тесто с заварным кремом и солёной карамелью.",
    keywords: ["десерт", "эклер", "заварной", "карамель", "сладкое"],
  },

  // ── КОФЕ ────────────────────────────────────────────────────
  {
    id: "cappuccino",
    name: "Капучино",
    volume: "300 мл",
    price: 170,
    category: "coffee",
    art: "cappuccino",
    tone: "caramel",
    badge: "Хит",
    description:
      "Классический баланс эспрессо и бархатной молочной пенки.",
    keywords: ["кофе", "капучино", "эспрессо", "молоко", "горячий"],
  },
  {
    id: "latte",
    name: "Латте",
    volume: "300 мл",
    price: 180,
    category: "coffee",
    art: "latte",
    tone: "cream",
    description: "Нежный молочный кофе с мягким сливочным вкусом.",
    keywords: ["кофе", "латте", "молоко", "сливочный", "горячий"],
  },
  {
    id: "raf",
    name: "Раф цитрусовый / ванильный",
    volume: "300 мл",
    price: 210,
    category: "coffee",
    art: "raf",
    tone: "amber",
    badge: "Авторский",
    description: "Взбитый со сливками кофе с натуральным сиропом.",
    keywords: ["кофе", "раф", "цитрус", "ваниль", "сливки", "горячий"],
  },
  {
    id: "americano",
    name: "Американо",
    volume: "250 мл",
    price: 140,
    category: "coffee",
    art: "americano",
    tone: "cocoa",
    description: "Насыщенный чёрный кофе из свежей обжарки.",
    keywords: ["кофе", "американо", "эспрессо", "черный", "горячий"],
  },

  // ── АВТОРСКИЕ НАПИТКИ ───────────────────────────────────────
  {
    id: "matcha",
    name: "Матча-латте",
    volume: "300 мл",
    price: 220,
    category: "drinks",
    art: "matcha",
    tone: "matcha",
    badge: "Хит",
    description: "Японский зелёный чай матча с тёплым молоком.",
    keywords: ["напиток", "матча", "зеленый чай", "молоко"],
  },
  {
    id: "cocoa",
    name: "Какао на молочном шоколаде",
    volume: "300 мл",
    price: 190,
    category: "drinks",
    art: "cocoa",
    tone: "cocoa",
    badge: "Согревает",
    description: "Густой согревающий какао с маршмеллоу.",
    keywords: ["напиток", "какао", "шоколад", "маршмеллоу", "горячий"],
  },
  {
    id: "seabuckthorn",
    name: "Облепиховый чай с мёдом и апельсином",
    volume: "400 мл",
    price: 190,
    category: "drinks",
    art: "seabuckthorn",
    tone: "amber",
    badge: "Витаминный",
    description: "Витаминный согревающий напиток.",
    keywords: ["напиток", "чай", "облепиха", "мед", "апельсин"],
  },

  // ── К ЧАЮ И ПЕРЕКУС ─────────────────────────────────────────
  {
    id: "tea-assam",
    name: "Чай «Ассам» с бергамотом",
    volume: "400 мл",
    price: 150,
    category: "tea",
    art: "tea",
    tone: "amber",
    badge: "К чаю",
    description:
      "Листовой чёрный чай с тонким ароматом бергамота — идеален к десертам.",
    keywords: ["чай", "ассам", "бергамот", "черный", "горячий"],
  },
  {
    id: "croissant",
    name: "Круассан классический",
    volume: "80 г",
    price: 149,
    category: "tea",
    art: "croissant",
    tone: "butter",
    badge: "К кофе",
    description:
      "Воздушный слоёный круассан на сливочном масле — хрустящий снаружи и мягкий внутри.",
    keywords: ["перекус", "круассан", "выпечка", "завтрак"],
  },
  {
    id: "puff",
    name: "Слойка с вишнёвым конфитюром",
    volume: "95 г",
    price: 159,
    category: "tea",
    art: "puff",
    tone: "berry",
    badge: "Из печи",
    description:
      "Румяная слоёная выпечка с сочной вишней и лёгкой сахарной глазурью.",
    keywords: ["перекус", "слойка", "вишня", "выпечка", "к чаю"],
  },
  {
    id: "quiche",
    name: "Киш с сыром и шпинатом",
    volume: "130 г",
    price: 199,
    category: "tea",
    art: "quiche",
    tone: "sage",
    badge: "Сытный перекус",
    description:
      "Открытый пирог на песочном тесте с яйцом, сыром и свежим шпинатом.",
    keywords: ["перекус", "киш", "сыр", "шпинат", "пирог"],
  },
];

/* ─────────────── Векторные иллюстрации к позициям ─────────── */

const ITEM_ART = {
  potato: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="77" rx="29" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <path d="M18 57c0-19 13-34 30-34s30 15 30 34c0 13-13 20-30 20S18 70 18 57Z" fill="#5A3A2E"/>
      <path d="M29 49c3-10 10-17 19-17 6 0 11 3 13 8-7 1-12 5-16 10-5-3-11-3-16-1Z" fill="#7B5443" opacity=".8"/>
      <path d="M25 53c10 5 15 12 35 10 6-1 11-3 15-7" stroke="#FFF1E3" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M31 66c9 4 26 4 34-1" stroke="#E2B68C" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>
      <circle cx="40" cy="42" r="2" fill="#E9C4A2" opacity=".8"/>
      <circle cx="55" cy="37" r="1.6" fill="#E9C4A2" opacity=".7"/>
      <circle cx="62" cy="47" r="1.5" fill="#E9C4A2" opacity=".6"/>
      <path d="M73 25l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#C98A5B"/>
    </svg>`,
  macaron: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="81" rx="31" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <g transform="rotate(-8 48 48)">
        <path d="M15 48c0-10 8-18 18-18h30c10 0 18 8 18 18v3c0 4-3 7-7 7H22c-4 0-7-3-7-7v-3Z" fill="#F0AFA3"/>
        <rect x="20" y="48" width="56" height="16" rx="6" fill="#FFF4E6"/>
        <path d="M16 62c1 12 10 17 20 17h24c10 0 19-5 20-17-4 5-11 8-20 8H36c-9 0-16-3-20-8Z" fill="#E8A598"/>
        <path d="M27 45c2-5 6-8 11-8h20" stroke="#FBD3CB" stroke-width="4" stroke-linecap="round"/>
        <path d="M24 59c2 3 6 5 11 5h26c5 0 9-2 11-5" stroke="#E8A598" stroke-width="2" stroke-linecap="round" opacity=".65"/>
      </g>
      <circle cx="78" cy="23" r="5" fill="#FFF6EC" stroke="#E8A598" stroke-width="2"/>
    </svg>`,
  syrkok: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="80" rx="28" ry="5" fill="#2D1E1B" opacity=".12"/>
      <g transform="rotate(-12 48 48)">
        <rect x="20" y="24" width="56" height="40" rx="20" fill="#6B4536"/>
        <path d="M28 39c5-8 15-11 26-10" stroke="#A8765E" stroke-width="6" stroke-linecap="round" opacity=".65"/>
        <path d="M23 59c8 5 40 5 50 0v7c0 5-5 9-11 9H34c-6 0-11-4-11-9v-7Z" fill="#FFF8F0"/>
        <path d="M33 62h30" stroke="#EAD6C6" stroke-width="2" stroke-linecap="round"/>
        <path d="M33 68c8 2 22 2 30 0" stroke="#D9BFA9" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 5"/>
      </g>
      <path d="M77 22c2 6 4 8 10 10-6 2-8 4-10 10-2-6-4-8-10-10 6-2 8-4 10-10Z" fill="#C98A5B" opacity=".9"/>
    </svg>`,
  cheesecake: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="49" cy="86" rx="34" ry="5" fill="#2D1E1B" opacity=".12"/>
      <path d="M19 55 64 26l20 21-46 27-19-19Z" fill="#FFF5E6"/>
      <path d="M19 55l19 19v11L19 67V55Z" fill="#F0D7BF"/>
      <path d="M38 74l46-27v15L38 86V74Z" fill="#E9C9AA"/>
      <path d="M19 63l19 19 46-27v8L38 86 19 71v-8Z" fill="#C58F5F"/>
      <path d="M51 48c5-3 12-2 16 2 4 4 3 9-2 12-5 3-12 2-16-2-3-4-2-9 2-12Z" fill="#E8A598" opacity=".85"/>
      <path d="M56 43c6-5 15-3 16 5-5 5-12 6-17 2-2-2-1-5 1-7Z" fill="#C9504B"/>
      <path d="M58 43c2-4 6-5 9-6" stroke="#6F8A5B" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  eclair: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="78" rx="34" ry="5" fill="#2D1E1B" opacity=".12"/>
      <g transform="rotate(-16 48 48)">
        <rect x="10" y="38" width="76" height="27" rx="13.5" fill="#E0AD74"/>
        <path d="M15 44c8-6 20-8 33-8s25 2 33 8c-2 7-8 10-15 10H30c-7 0-13-3-15-10Z" fill="#E8A598"/>
        <path d="M31 52c2 5 5 8 9 9M50 52c0 6 0 9 1 11M68 52c-1 5-3 8-7 9" stroke="#E8A598" stroke-width="5" stroke-linecap="round"/>
        <path d="M25 68c13 4 33 4 46 0" stroke="#F7D9B8" stroke-width="4" stroke-linecap="round" opacity=".85"/>
        <path d="M26 44c11-3 33-4 44-1" stroke="#FBD7CF" stroke-width="3" stroke-linecap="round" opacity=".85"/>
      </g>
    </svg>`,
  cappuccino: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="82" rx="35" ry="6" fill="#2D1E1B" opacity=".12"/>
      <ellipse cx="45" cy="77" rx="32" ry="7" fill="#FFFDF9"/>
      <path d="M24 43h42l-4 21c-2 8-8 12-17 12s-15-4-17-12l-4-21Z" fill="#FFFDF9"/>
      <path d="M27 55h36l-2.5 10c-1.5 5-6 7-15.5 7S31 70 29.5 65L27 55Z" fill="#F4D8D1"/>
      <path d="M66 49h4c8 0 10 12 1 15-3 1-6 0-8-2" stroke="#FFFDF9" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="45" cy="43" rx="21" ry="6.5" fill="#C98A5B"/>
      <ellipse cx="45" cy="42" rx="16" ry="4.5" fill="#F6E3CF"/>
      <path d="M45 46c-5-3-9-6-8-9 1-2 4-2 8 2 4-4 7-4 8-2 1 3-3 6-8 9Z" fill="#C98A5B"/>
      <path d="M35 31c-4-4 4-7 0-11M52 30c-4-4 4-7 0-11" stroke="#C98A5B" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
    </svg>`,
  latte: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="83" rx="28" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <path d="M29 24h38l-4 47c-.6 7-6 10-15 10s-14.4-3-15-10l-4-47Z" fill="#FFFDF9"/>
      <path d="M32 40h32l-3.2 31c-.5 5-5 7.5-12.8 7.5S35.7 76 35.2 71L32 40Z" fill="#D8A377"/>
      <path d="M32 40h32l-.8 8H32.8L32 40Z" fill="#F7E8D8"/>
      <ellipse cx="48" cy="25" rx="19" ry="4.8" fill="#FFFDF9"/>
      <ellipse cx="48" cy="25" rx="14.5" ry="3.2" fill="#F7E8D8"/>
      <path d="M48 27c-3.5-2-6-4-5.5-5.5.7-1.5 3-1.2 5.5 1 2.5-2.2 4.8-2.5 5.5-1 .5 1.5-2 3.5-5.5 5.5Z" fill="#D8A377"/>
      <path d="M37 54c7 3 15 3 22 0" stroke="#F3D6B8" stroke-width="2.5" stroke-linecap="round" opacity=".75"/>
      <path d="M39 18c-3-4 3-6 0-10M55 18c-3-4 3-6 0-10" stroke="#C98A5B" stroke-width="2.3" stroke-linecap="round" opacity=".45"/>
    </svg>`,
  raf: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="82" rx="35" ry="6" fill="#2D1E1B" opacity=".12"/>
      <ellipse cx="44" cy="77" rx="31" ry="7" fill="#FFFDF9"/>
      <path d="M24 44h40v18c0 9-7 15-20 15S24 71 24 62V44Z" fill="#F6D8C9"/>
      <path d="M24 52h40v10c0 9-7 15-20 15S24 71 24 62V52Z" fill="#E8A598"/>
      <path d="M64 50h5c8 0 9 12 0 15-3 1-6 0-7-2" stroke="#F6D8C9" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="44" cy="44" rx="20" ry="6" fill="#FFF7EF"/>
      <path d="M31 43c0-9 6-15 13-15s13 6 13 15c-3 4-23 4-26 0Z" fill="#FFFDF9"/>
      <path d="M37 34c3 3 11 3 14 0M34 41c5 3 15 3 20 0" stroke="#EAD7C8" stroke-width="2" stroke-linecap="round"/>
      <circle cx="62" cy="29" r="10" fill="#F2B45F"/>
      <circle cx="62" cy="29" r="7" fill="#FBD58F"/>
      <path d="M62 22v14M55 29h14M57 24l10 10M67 24 57 34" stroke="#F2B45F" stroke-width="1.6"/>
    </svg>`,
  americano: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="82" rx="35" ry="6" fill="#2D1E1B" opacity=".12"/>
      <ellipse cx="45" cy="77" rx="32" ry="7" fill="#FFFDF9"/>
      <path d="M24 42h42l-4 22c-2 8-8 12-17 12s-15-4-17-12l-4-22Z" fill="#4A2F28"/>
      <path d="M65 48h5c8 0 10 12 1 15-3 1-6 0-8-2" stroke="#4A2F28" stroke-width="6" stroke-linecap="round"/>
      <path d="M28 54c11 4 23 4 34 0" stroke="#C98A5B" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="45" cy="42" rx="21" ry="6.5" fill="#2D1E1B"/>
      <path d="M31 40c5-2 23-2 28 0" stroke="#8C5C45" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M35 30c-4-4 4-7 0-11M52 29c-4-4 4-7 0-11" stroke="#C98A5B" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
      <path d="M74 25l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#C98A5B"/>
    </svg>`,
  matcha: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="83" rx="28" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <path d="M29 24h38l-4 47c-.6 7-6 10-15 10s-14.4-3-15-10l-4-47Z" fill="#FFFDF9"/>
      <path d="M32 38h32l-3.2 33c-.5 5-5 7.5-12.8 7.5S35.7 76 35.2 71L32 38Z" fill="#B7C998"/>
      <path d="M33 54h30l-2 17c-.5 5-5 7.5-13 7.5s-12.5-2.5-13-7.5l-2-17Z" fill="#95AE79"/>
      <path d="M32 38h32l-.6 7H32.6l-.6-7Z" fill="#E7EFD9"/>
      <ellipse cx="48" cy="25" rx="19" ry="4.8" fill="#FFFDF9"/>
      <ellipse cx="48" cy="25" rx="14.5" ry="3.2" fill="#DDE8CA"/>
      <path d="M41 26c2-4 6-5 9-2 3-2 6-1 7 2" stroke="#8EA678" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M39 18c-3-4 3-6 0-10M55 18c-3-4 3-6 0-10" stroke="#8EA678" stroke-width="2.3" stroke-linecap="round" opacity=".55"/>
      <path d="M75 27c1.5 4 3 5.5 7 7-4 1.5-5.5 3-7 7-1.5-4-3-5.5-7-7 4-1.5 5.5-3 7-7Z" fill="#8EA678"/>
    </svg>`,
  cocoa: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="82" rx="32" ry="6" fill="#2D1E1B" opacity=".12"/>
      <ellipse cx="44" cy="78" rx="31" ry="6.5" fill="#E8A598" opacity=".35"/>
      <path d="M22 43h44l-3 22c-2 8-9 12-19 12s-17-4-19-12l-3-22Z" fill="#E8A598"/>
      <path d="M26 55h36l-2 10c-1.5 6-6 8-16 8s-14.5-2-16-8l-2-10Z" fill="#D48376"/>
      <path d="M66 48h4c9 0 11 13 1 16-3 1-6 0-8-2" stroke="#E8A598" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="44" cy="43" rx="22" ry="6.5" fill="#5A382D"/>
      <rect x="33" y="35" width="10" height="9" rx="3" fill="#FFF8F0"/>
      <rect x="45" y="36" width="10" height="9" rx="3" fill="#F8D7CF"/>
      <rect x="40" y="31" width="10" height="8" rx="3" fill="#FFF8F0"/>
      <path d="M35 29c-4-4 4-7 0-11M53 28c-4-4 4-7 0-11" stroke="#C98A5B" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
    </svg>`,
  seabuckthorn: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="82" rx="28" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <path d="M67 46h4c9 0 10 13 1 16-3 1-6 0-8-2" stroke="#FFFDF9" stroke-width="6" stroke-linecap="round"/>
      <path d="M24 28h42l-4 40c-.8 8-7 13-17 13s-16.2-5-17-13l-4-40Z" fill="#FFFDF9" opacity=".93"/>
      <path d="M27 40h36l-3.4 28c-.6 6-6 10-14.6 10s-14-4-14.6-10L27 40Z" fill="#EFA94B"/>
      <path d="M28 52h34l-2.5 17c-.6 6-5.5 9-14.5 9s-13.9-3-14.5-9L28 52Z" fill="#E08D38"/>
      <ellipse cx="45" cy="29" rx="21" ry="5" fill="#FFFDF9"/>
      <ellipse cx="45" cy="29" rx="17" ry="3.5" fill="#F5B75F"/>
      <circle cx="38" cy="28" r="3.2" fill="#E08D38"/><circle cx="46" cy="30" r="3" fill="#D97C35"/><circle cx="53" cy="27" r="2.8" fill="#E08D38"/>
      <path d="M62 34a12 12 0 1 1 .1 0Z" fill="#F3B04D" stroke="#FFFDF9" stroke-width="3"/>
      <path d="M62 34v12M54 39l16-10M54 44l16-18" stroke="#FFF3DD" stroke-width="1.8"/>
      <path d="M37 20c-3-4 3-6 0-10M51 19c-3-4 3-6 0-10" stroke="#E2A15A" stroke-width="2.3" stroke-linecap="round" opacity=".55"/>
    </svg>`,
  tea: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="82" rx="35" ry="6" fill="#2D1E1B" opacity=".12"/>
      <ellipse cx="45" cy="77" rx="32" ry="7" fill="#FFFDF9"/>
      <path d="M24 42h42l-4 21c-2 8-8 12-17 12s-15-4-17-12l-4-21Z" fill="#FFFDF9"/>
      <path d="M27 54h36l-2.5 10c-1.5 5-6 7-15.5 7S31 69 29.5 64L27 54Z" fill="#F3DCC4"/>
      <path d="M65 48h5c8 0 10 12 1 15-3 1-6 0-8-2" stroke="#FFFDF9" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="45" cy="42" rx="21" ry="6.5" fill="#D79B52"/>
      <path d="M27 42c5 3 31 3 36 0" stroke="#C98A5B" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="58" cy="42" r="7" fill="#F6D58A" stroke="#E3B65E" stroke-width="2"/>
      <path d="M58 37v10M53 42h10" stroke="#E3B65E" stroke-width="1.5"/>
      <path d="M36 31c-4-4 4-7 0-11M51 30c-4-4 4-7 0-11" stroke="#C98A5B" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
    </svg>`,
  croissant: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="79" rx="34" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <path d="M13 62C15 42 31 28 50 28c17 0 30 12 33 30-9-6-17-7-25-4-5-7-12-10-20-10-9 0-17 7-25 18Z" fill="#D99655"/>
      <path d="M22 56c6-8 14-13 24-13 11 0 21 6 28 18" stroke="#F2C48D" stroke-width="5" stroke-linecap="round" opacity=".75"/>
      <path d="M31 42c3-5 6-8 10-10M45 34c3-3 7-4 11-3M59 42c3 5 6 9 7 14" stroke="#B8733B" stroke-width="2.6" stroke-linecap="round" opacity=".65"/>
      <path d="M16 61c8-3 16-4 23-1M58 61c8-2 17 0 25 4" stroke="#B8733B" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
      <path d="M75 24l1.8 4.5 4.5 1.8-4.5 1.8L75 36.6l-1.8-4.5-4.5-1.8 4.5-1.8L75 24Z" fill="#C98A5B"/>
    </svg>`,
  puff: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="79" rx="33" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <path d="M18 52 48 28l30 24-14 22H32L18 52Z" fill="#E3B077"/>
      <path d="M18 52 48 28l8 6-30 24-8-6ZM48 28l30 24-8 6-30-24 8-6Z" fill="#F2CB9D"/>
      <path d="M31 43c5 0 9 2 12 6 4-5 9-7 15-7 3 0 6 1 9 3l-8 12-8-1-4 14-7-1-3-13-9-1 3-12Z" fill="#C95252"/>
      <path d="M36 48c3-2 6-2 9 1M51 48c4-2 8-2 11 0" stroke="#F4A6A6" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      <path d="M25 62c7-10 15-16 25-16 8 0 16 4 22 12" stroke="#FFF8EF" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="3 7" opacity=".9"/>
      <path d="M32 72h32" stroke="#C58F5F" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    </svg>`,
  quiche: `
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="80" rx="34" ry="5.5" fill="#2D1E1B" opacity=".12"/>
      <path d="M14 58 48 30l34 28-12 16c-2 3-5 4-9 4H35c-4 0-7-1-9-4L14 58Z" fill="#D9A467"/>
      <path d="M20 57 48 34l28 23-8 10c-1.5 2-4 3-7 3H35c-3 0-5.5-1-7-3l-8-10Z" fill="#F5D98D"/>
      <path d="M31 56c2-4 7-5 10-2 2-4 8-4 10 0 3 3 2 8-2 11H35c-4-2-6-6-4-9Z" fill="#FFF3C4"/>
      <path d="M40 58c3-4 8-4 11-1" stroke="#6F8A5B" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="59" cy="61" r="3" fill="#6F8A5B"/><circle cx="30" cy="51" r="2.5" fill="#6F8A5B"/>
      <path d="M30 68c12 3 25 3 36 0" stroke="#B97D45" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
      <path d="M70 27c1.5 4 3 5.5 7 7-4 1.5-5.5 3-7 7-1.5-4-3-5.5-7-7 4-1.5 5.5-3 7-7Z" fill="#C98A5B"/>
    </svg>`,
};

function artSvg(name) {
  return ITEM_ART[name] || ITEM_ART.macaron;
}

/* ───────────────────────── Константы ─────────────────────── */

const CART_STORAGE_KEY = "konditoriya_cart_v1";
const MAX_QTY = 20;
const PHONE_DISPLAY = "+7 (908) 208-01-82";
const PHONE_TEL = "+79082080182";
const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TURNSTILE_DEFAULT_HINT = "Подтвердите, что вы не робот";
const PAYMENT_LABELS = {
  card: "Картой на кассе",
  cash: "Наличными",
};
const PICKUP_OPTIONS = {
  "15": { label: "Через 15 минут", successLabel: "Через 15 минут", minutes: 15 },
  "30": { label: "Через 30 минут", successLabel: "Через 30 минут", minutes: 30 },
  "45": { label: "Через 45 минут", successLabel: "Через 45 минут", minutes: 45 },
  "18:00": {
    label: "К 18:00 (до закрытия)",
    successLabel: "Сегодня к 18:00",
    minutes: 180,
  },
};
const FIXED_PICKUP_TIME = { hours: 18, minutes: 0 };
const MIN_FIXED_PICKUP_LEAD_MIN = 15;
const REDUCED_MOTION =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const itemsById = new Map(MENU_ITEMS.map((item) => [item.id, item]));
const turnstileEnabled = isTurnstileConfigured(TURNSTILE_SITE_KEY);

/* ───────────────────────── DOM-элементы ──────────────────── */

const header = document.getElementById("siteHeader");
const navToggle = document.getElementById("navToggle");
const mobileMenu = document.getElementById("mobileMenu");

const tabsEl = document.getElementById("menuTabs");
const gridEl = document.getElementById("menuGrid");
const emptyEl = document.getElementById("menuEmpty");
const countEl = document.getElementById("menuCount");
const searchInput = document.getElementById("menuSearch");
const searchClear = document.getElementById("searchClear");
const resetFiltersBtn = document.getElementById("resetFilters");

const cartBar = document.getElementById("cartBar");
const cartBadge = document.getElementById("cartBadge");
const cartBarTitle = document.getElementById("cartBarTitle");
const cartBarHint = document.getElementById("cartBarHint");
const cartBarAction = document.getElementById("cartBarAction");
const cartBarActionLabel = cartBarAction.querySelector("span");

const modal = document.getElementById("cartModal");
const modalPanel = modal.querySelector(".modal__panel");
const modalClose = document.getElementById("modalClose");
const modalScroll = document.getElementById("modalScroll");
const modalEyebrow = document.getElementById("modalEyebrow");
const modalTitle = document.getElementById("cartModalTitle");
const modalEmpty = document.getElementById("modalEmpty");
const modalMain = document.getElementById("modalMain");
const modalItems = document.getElementById("modalItems");
const modalTotal = document.getElementById("modalTotal");
const modalTotalCount = document.getElementById("modalTotalCount");
const emptyGoMenu = document.getElementById("emptyGoMenu");

const orderForm = document.getElementById("orderForm");
const nameInput = document.getElementById("customerName");
const nameError = document.getElementById("nameError");
const phoneInput = document.getElementById("customerPhone");
const phoneError = document.getElementById("phoneError");
const commentInput = document.getElementById("orderComment");
const readyHint = document.getElementById("readyHint");
const pickupNotice = document.getElementById("pickupNotice");
const formAlert = document.getElementById("formAlert");
const submitBtn = document.getElementById("submitOrder");
const submitLabel = submitBtn.querySelector(".btn__label");
const orderSuccess = document.getElementById("orderSuccess");
const successClose = document.getElementById("successClose");
const successNumber = document.getElementById("successNumber");
const successReady = document.getElementById("successReady");
const successPayment = document.getElementById("successPayment");
const successTotal = document.getElementById("successTotal");
const successText = document.getElementById("successText");
const dateNoteEls = document.querySelectorAll("[data-today-label]");

const toastRegion = document.getElementById("toastRegion");

// Блок Turnstile создаётся в форме только при реальном site key.
let turnstileField = null;
let turnstileWidget = null;
let turnstileHint = null;

/* ───────────────────────── Состояние ─────────────────────── */

const state = {
  category: "all",
  query: "",
  cart: loadCart(),
  modalOpen: false,
  view: "cart", // cart | empty | success
  submitting: false,
  lastFocused: null,
  turnstileWidgetId: null,
  turnstileToken: "",
  turnstileError: false,
  mobileMenuOpen: false,
};

let turnstileScriptPromise = null;
let turnstilePromise = null;
let bumpTimer = null;
let cardBumpTimer = null;
let appStarted = false;

/* ───────────────────────── Утилиты ───────────────────────── */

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

function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ")
    .trim();
}

function formatTime(date) {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatOrderNumber(id) {
  const clean = String(id || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `#${clean.slice(-4) || "0000"}`;
}

function formatPhone(value) {
  let digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return "";
  // Если в поле уже стоял префикс «+7», а вставили номер с «8» или «+7»,
  // убираем задвоенную первую цифру, чтобы не потерять последние цифры.
  if (digits.length > 11 && digits.startsWith("78")) {
    digits = `7${digits.slice(2)}`;
  } else if (digits.length > 11 && digits.startsWith("77")) {
    digits = digits.slice(1);
  }
  if (digits.startsWith("8")) digits = `7${digits.slice(1)}`;
  if (!digits.startsWith("7")) digits = `7${digits}`;
  digits = digits.slice(0, 11);

  let result = "+7";
  if (digits.length > 1) result += ` (${digits.slice(1, 4)}`;
  if (digits.length >= 5) result += `) ${digits.slice(4, 7)}`;
  if (digits.length >= 8) result += `-${digits.slice(7, 9)}`;
  if (digits.length >= 10) result += `-${digits.slice(9, 11)}`;
  return result;
}

function phoneDigits(value) {
  return String(value ?? "").replace(/\D/g, "");
}

function isValidPhone(value) {
  const digits = phoneDigits(value);
  return digits.length === 11 && digits.startsWith("7");
}

function prefersReducedMotion() {
  return REDUCED_MOTION;
}

function scrollToMenu() {
  document.getElementById("menu")?.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

/* ───────────────────────── Корзина ───────────────────────── */

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    const clean = {};
    Object.entries(parsed).forEach(([id, qty]) => {
      const item = itemsById.get(id);
      const count = Math.floor(Number(qty));
      if (item && Number.isFinite(count) && count > 0) {
        clean[id] = Math.min(count, MAX_QTY);
      }
    });
    return clean;
  } catch (error) {
    console.warn("Не удалось прочитать корзину из localStorage:", error);
    return {};
  }
}

function saveCart() {
  try {
    if (Object.keys(state.cart).length === 0) {
      localStorage.removeItem(CART_STORAGE_KEY);
    } else {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    }
  } catch (error) {
    console.warn("Не удалось сохранить корзину:", error);
  }
}

/** Позиции корзины в порядке меню: [{ item, qty }] */
function getCartEntries() {
  return MENU_ITEMS.filter((item) => (state.cart[item.id] || 0) > 0).map((item) => ({
    item,
    qty: state.cart[item.id],
  }));
}

function getCartStats(entries = getCartEntries()) {
  return entries.reduce(
    (acc, { item, qty }) => {
      acc.total += item.price * qty;
      acc.totalItems += qty;
      return acc;
    },
    { total: 0, totalItems: 0 }
  );
}

function updateQty(id, delta, { bump = false } = {}) {
  const item = itemsById.get(id);
  if (!item) return;

  const current = state.cart[id] || 0;
  const next = Math.max(0, Math.min(MAX_QTY, current + delta));
  if (next === current) {
    if (delta > 0) {
      showToast(`Можно добавить не более ${MAX_QTY} порций одной позиции.`);
    }
    return;
  }

  if (next === 0) delete state.cart[id];
  else state.cart[id] = next;

  saveCart();
  syncCartUI({ bump: bump || delta > 0, bumpId: delta > 0 ? id : null });
}

function syncCartUI({ bump = false, bumpId = null } = {}) {
  const entries = getCartEntries();
  const { total, totalItems } = getCartStats(entries);
  const isEmpty = totalItems === 0;
  const positionsWord = plural(totalItems, ["позиция", "позиции", "позиций"]);
  const title = `Корзина: ${totalItems} ${positionsWord} • ${formatPrice(total)}`;

  cartBarTitle.textContent = title;
  cartBadge.hidden = isEmpty;
  cartBadge.textContent = totalItems > 99 ? "99+" : String(totalItems);
  cartBar.classList.toggle("is-empty", isEmpty);
  cartBarHint.textContent = isEmpty
    ? "Выберите десерт или напиток в меню"
    : "Нажмите, чтобы оформить предзаказ";
  cartBarActionLabel.textContent = isEmpty ? "В меню" : "Оформить";
  cartBar.setAttribute(
    "aria-label",
    isEmpty ? `${title}. Перейти к меню` : `${title}. Открыть оформление заказа`
  );

  syncMenuQuantities(bumpId);

  if (state.modalOpen && state.view !== "success") {
    renderModalCart();
  }

  if (bump) bumpCartBar();
}

function bumpCartBar() {
  cartBar.classList.remove("is-bump");
  // Перезапуск CSS-анимации
  void cartBar.offsetWidth;
  cartBar.classList.add("is-bump");
  window.clearTimeout(bumpTimer);
  bumpTimer = window.setTimeout(() => cartBar.classList.remove("is-bump"), 500);
}

function pulseMenuCard(id) {
  const card = gridEl.querySelector(`[data-menu-item="${id}"]`);
  if (!card) return;
  card.classList.remove("is-bumped");
  void card.offsetWidth;
  card.classList.add("is-bumped");
  window.clearTimeout(cardBumpTimer);
  cardBumpTimer = window.setTimeout(() => {
    gridEl.querySelectorAll(".is-bumped").forEach((el) => el.classList.remove("is-bumped"));
  }, 420);
}

/* ───────────────────────── Шаблоны ───────────────────────── */

function qtyControlHTML(item, qty, context = "menu") {
  const id = escapeHtml(item.id);
  const name = escapeHtml(item.name);
  const small = context === "modal" ? " qty--sm" : "";
  return `
    <div class="qty${small}" role="group" aria-label="Количество: ${name}">
      <button type="button" class="qty__btn" data-action="dec" data-id="${id}" aria-label="Уменьшить количество: ${name}">−</button>
      <span class="qty__value" aria-live="polite">${qty}</span>
      <button type="button" class="qty__btn" data-action="inc" data-id="${id}" aria-label="Увеличить количество: ${name}">+</button>
    </div>
  `;
}

function addButtonHTML(item) {
  const id = escapeHtml(item.id);
  const name = escapeHtml(item.name);
  return `
    <button type="button" class="add-btn" data-action="add" data-id="${id}" aria-label="Добавить в корзину: ${name}">
      <span class="add-btn__plus" aria-hidden="true">+</span>
      <span>В корзину</span>
    </button>
  `;
}

function createMenuCardHTML(item) {
  const qty = state.cart[item.id] || 0;
  const name = escapeHtml(item.name);
  const badge = item.badge
    ? `<span class="menu-card__badge">${escapeHtml(item.badge)}</span>`
    : "";

  return `
    <article class="menu-card${qty > 0 ? " is-in-cart" : ""}" data-menu-item="${escapeHtml(item.id)}">
      <div class="menu-card__art menu-card__art--${escapeHtml(item.tone || "cream")}" aria-hidden="true">
        ${artSvg(item.art)}
      </div>
      <div class="menu-card__main">
        <div class="menu-card__head">
          <h3 class="menu-card__title">${name}</h3>
          ${badge}
        </div>
        <span class="menu-card__volume">${escapeHtml(item.volume)}</span>
        <p class="menu-card__desc">${escapeHtml(item.description)}</p>
      </div>
      <div class="menu-card__side">
        <span class="menu-card__price">${formatPrice(item.price)}</span>
        <div class="menu-card__actions" data-menu-actions>
          ${qty > 0 ? qtyControlHTML(item, qty) : addButtonHTML(item)}
        </div>
      </div>
    </article>
  `;
}

function orderItemHTML({ item, qty }) {
  return `
    <div class="order-item" data-cart-id="${escapeHtml(item.id)}">
      <div class="order-item__thumb menu-card__art--${escapeHtml(item.tone || "cream")}" aria-hidden="true">
        ${artSvg(item.art)}
      </div>
      <div class="order-item__info">
        <span class="order-item__name">${escapeHtml(item.name)}</span>
        <span class="order-item__meta">${escapeHtml(item.volume)} · ${formatPrice(item.price)} / шт.</span>
      </div>
      <div class="order-item__side">
        <span class="order-item__price">${formatPrice(item.price * qty)}</span>
        ${qtyControlHTML(item, qty, "modal")}
      </div>
    </div>
  `;
}

/* ───────────────────────── Меню и фильтры ────────────────── */

function getCategoryCount(categoryId) {
  if (categoryId === "all") return MENU_ITEMS.length;
  return MENU_ITEMS.filter((item) => item.category === categoryId).length;
}

function renderTabs() {
  tabsEl.innerHTML = MENU_CATEGORIES.map((category) => {
    const active = category.id === state.category;
    return `
      <button type="button" class="tab" data-category="${escapeHtml(category.id)}" aria-pressed="${active}">
        <span>${escapeHtml(category.label)}</span>
        <span class="tab__count">${getCategoryCount(category.id)}</span>
      </button>
    `;
  }).join("");
}

function updateTabsState() {
  tabsEl.querySelectorAll(".tab").forEach((tab) => {
    tab.setAttribute("aria-pressed", String(tab.dataset.category === state.category));
  });
}

function scrollTabIntoView(tab) {
  if (!tab) return;
  const tabsRect = tabsEl.getBoundingClientRect();
  const tabRect = tab.getBoundingClientRect();
  const target =
    tabsEl.scrollLeft +
    (tabRect.left - tabsRect.left) -
    (tabsEl.clientWidth - tabRect.width) / 2;
  tabsEl.scrollTo({
    left: Math.max(0, target),
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

function getFilteredItems() {
  const tokens = normalizeText(state.query).split(" ").filter(Boolean);

  return MENU_ITEMS.filter((item) => {
    if (state.category !== "all" && item.category !== state.category) return false;
    if (tokens.length === 0) return true;

    // Поиск идёт только по названию десерта или напитка.
    const haystack = normalizeText(item.name);
    return tokens.every((token) => haystack.includes(token));
  });
}

function renderMenu() {
  const items = getFilteredItems();
  const hasQuery = normalizeText(state.query).length > 0;
  const countWord = plural(items.length, ["позиция", "позиции", "позиций"]);

  updateTabsState();
  countEl.textContent =
    hasQuery || state.category !== "all"
      ? `Найдено: ${items.length} ${countWord}`
      : `В меню ${items.length} ${countWord}`;

  gridEl.hidden = items.length === 0;
  emptyEl.hidden = items.length > 0;

  if (items.length === 0) {
    gridEl.innerHTML = "";
    return;
  }

  gridEl.innerHTML = items.map(createMenuCardHTML).join("");
}

function syncMenuQuantities(bumpId = null) {
  gridEl.querySelectorAll("[data-menu-item]").forEach((card) => {
    const id = card.dataset.menuItem;
    const item = itemsById.get(id);
    const actions = card.querySelector("[data-menu-actions]");
    if (!item || !actions) return;

    const qty = state.cart[id] || 0;
    card.classList.toggle("is-in-cart", qty > 0);
    actions.innerHTML = qty > 0 ? qtyControlHTML(item, qty) : addButtonHTML(item);
  });

  if (bumpId) pulseMenuCard(bumpId);
}

function resetFilters() {
  state.category = "all";
  state.query = "";
  searchInput.value = "";
  searchClear.hidden = true;
  renderMenu();
  scrollTabIntoView(tabsEl.querySelector('[data-category="all"]'));
}

/* ───────────────────────── Время готовности ──────────────── */

function getTodayFixedPickupDate(now = new Date()) {
  const date = new Date(now);
  date.setHours(FIXED_PICKUP_TIME.hours, FIXED_PICKUP_TIME.minutes, 0, 0);
  return date;
}

function isFixedPickupAvailable(now = new Date()) {
  const fixedDate = getTodayFixedPickupDate(now);
  return (
    now.getTime() + MIN_FIXED_PICKUP_LEAD_MIN * 60 * 1000 <= fixedDate.getTime()
  );
}

function getPickupSelection(now = new Date()) {
  const picked = orderForm.querySelector('input[name="pickup"]:checked')?.value;

  if (picked === "18:00" && isFixedPickupAvailable(now)) {
    const fixedDate = getTodayFixedPickupDate(now);
    return {
      option: "18:00",
      label: PICKUP_OPTIONS["18:00"].label,
      successLabel: PICKUP_OPTIONS["18:00"].successLabel,
      readyDate: fixedDate,
      // В заказе сохраняем код 180 для правила Firestore; точное время — в readyAt.
      pickupMinutes: PICKUP_OPTIONS["18:00"].minutes,
      fixed: true,
    };
  }

  const fallbackKey =
    picked && PICKUP_OPTIONS[picked] && picked !== "18:00"
      ? picked
      : picked === "18:00"
        ? "15"
        : "30";
  const meta = PICKUP_OPTIONS[fallbackKey];
  return {
    option: fallbackKey,
    label: meta.label,
    successLabel: meta.successLabel,
    readyDate: new Date(now.getTime() + meta.minutes * 60 * 1000),
    pickupMinutes: meta.minutes,
    fixed: false,
  };
}

function updatePickupAvailability() {
  const fixedInput = orderForm.querySelector('input[name="pickup"][value="18:00"]');
  if (!fixedInput) return;
  const available = isFixedPickupAvailable();

  fixedInput.disabled = !available;
  fixedInput.closest(".choice")?.classList.toggle("is-disabled", !available);

  if (available) {
    fixedInput.closest(".choice")?.removeAttribute("title");
    pickupNotice.hidden = true;
    pickupNotice.textContent = "";
    return;
  }

  const choice = fixedInput.closest(".choice");
  if (choice) choice.title = "Сегодня к 18:00 уже не успеть — выберите другое время";
  pickupNotice.hidden = false;
  pickupNotice.textContent =
    "Сегодня к 18:00 уже не успеть — выберите готовность через 15, 30 или 45 минут.";

  if (fixedInput.checked) {
    const fallback = orderForm.querySelector('input[name="pickup"][value="15"]');
    if (fallback) fallback.checked = true;
  }
}

function updateReadyPreview() {
  updatePickupAvailability();
  const selection = getPickupSelection();
  readyHint.textContent = selection.fixed
    ? "Приготовим к 18:00 — коробочка будет ждать вас до 19:00."
    : `Приготовим к ${formatTime(selection.readyDate)} — можно забирать сразу.`;
}

/* ───────────────────────── Модальное окно ────────────────── */

function setModalView(view) {
  state.view = view;
  modalEmpty.hidden = view !== "empty";
  modalMain.hidden = view !== "cart";
  orderSuccess.hidden = view !== "success";

  if (view === "success") {
    modalEyebrow.textContent = "Готово";
    modalTitle.textContent = "Заказ оформлен";
  } else if (view === "empty") {
    modalEyebrow.textContent = "Корзина";
    modalTitle.textContent = "Пока пусто";
  } else {
    modalEyebrow.textContent = "Предзаказ";
    modalTitle.textContent = "Ваш заказ";
  }
  modalScroll.scrollTop = 0;
}

function renderModalCart() {
  const entries = getCartEntries();
  if (entries.length === 0) {
    setModalView("empty");
    return;
  }

  setModalView("cart");
  const { total, totalItems } = getCartStats(entries);
  modalItems.innerHTML = entries.map(orderItemHTML).join("");
  const positionsWord = plural(totalItems, ["позиция", "позиции", "позиций"]);
  modalTotalCount.textContent = `· ${totalItems} ${positionsWord}`;
  modalTotal.textContent = formatPrice(total);
  updateReadyPreview();
}

function openModal() {
  if (state.modalOpen) return;

  setMobileMenuOpen(false);
  state.modalOpen = true;
  state.lastFocused = document.activeElement;
  modal.hidden = false;
  document.body.classList.add("modal-open");
  renderModalCart();
  ensureTurnstile();

  window.requestAnimationFrame(() => {
    modalPanel.focus({ preventScroll: true });
  });
}

function closeModal() {
  if (!state.modalOpen || state.submitting) return;

  const wasSuccess = state.view === "success";
  modal.hidden = true;
  state.modalOpen = false;
  document.body.classList.remove("modal-open");

  if (wasSuccess) {
    orderForm.reset();
    clearFieldError("name");
    clearFieldError("phone");
    clearFormAlert();
    resetTurnstile();
    updateReadyPreview();
    setModalView("cart");
  }

  const focusTarget =
    state.lastFocused &&
    state.lastFocused !== document.body &&
    typeof state.lastFocused.focus === "function"
      ? state.lastFocused
      : cartBar;
  focusTarget.focus({ preventScroll: true });
  state.lastFocused = null;
}

function trapFocus(event) {
  if (event.key !== "Tab") return;
  const focusable = Array.from(
    modalPanel.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null && !el.closest("[hidden]"));

  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;

  if (event.shiftKey && (active === first || active === modalPanel)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

/* ───────────────────────── Мобильное меню ────────────────── */

function setMobileMenuOpen(open) {
  if (!mobileMenu || !navToggle) return;
  const next = Boolean(open);
  if (state.mobileMenuOpen === next) return;
  state.mobileMenuOpen = next;
  mobileMenu.hidden = !next;
  navToggle.setAttribute("aria-expanded", String(next));
  navToggle.setAttribute("aria-label", next ? "Закрыть меню" : "Открыть меню");
  header.classList.toggle("is-menu-open", next);
}

/* ───────────────────────── Форма и ошибки ────────────────── */

function clearFormAlert() {
  formAlert.hidden = true;
  formAlert.textContent = "";
}

function showFormAlert(message) {
  formAlert.textContent = message;
  formAlert.hidden = false;
}

function setFieldError(field, message) {
  if (field === "name") {
    nameError.textContent = message;
    nameError.hidden = false;
    nameInput.setAttribute("aria-invalid", "true");
    nameInput.closest(".field")?.classList.add("is-invalid");
  } else if (field === "phone") {
    phoneError.textContent = message;
    phoneError.hidden = false;
    phoneInput.setAttribute("aria-invalid", "true");
    phoneInput.closest(".field")?.classList.add("is-invalid");
  }
}

function clearFieldError(field) {
  if (field === "name") {
    nameError.hidden = true;
    nameError.textContent = "";
    nameInput.removeAttribute("aria-invalid");
    nameInput.closest(".field")?.classList.remove("is-invalid");
  } else if (field === "phone") {
    phoneError.hidden = true;
    phoneError.textContent = "";
    phoneInput.removeAttribute("aria-invalid");
    phoneInput.closest(".field")?.classList.remove("is-invalid");
  }
}

function validateForm() {
  let firstInvalid = null;

  const name = nameInput.value.trim().replace(/\s+/g, " ");
  if (name.length < 2) {
    setFieldError("name", "Пожалуйста, укажите имя — минимум 2 буквы.");
    firstInvalid = firstInvalid || nameInput;
  } else {
    clearFieldError("name");
  }

  if (!isValidPhone(phoneInput.value)) {
    setFieldError(
      "phone",
      "Укажите телефон полностью в формате +7 (999) 000-00-00."
    );
    firstInvalid = firstInvalid || phoneInput;
  } else {
    clearFieldError("phone");
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return false;
  }
  return true;
}

function setSubmitting(isSubmitting) {
  state.submitting = isSubmitting;
  submitBtn.classList.toggle("is-loading", isSubmitting);
  submitBtn.disabled = isSubmitting;
  submitLabel.textContent = isSubmitting ? "Оформляем заказ…" : "Оформить заказ";
  modalClose.disabled = isSubmitting;
}

/* ───────────────────────── Cloudflare Turnstile ──────────── */

/** Загружает скрипт проверки только при реальном site key. */
function loadTurnstileScript(timeout = 12000) {
  if (window.turnstile && typeof window.turnstile.render === "function") {
    return Promise.resolve(window.turnstile);
  }
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise((resolve, reject) => {
    const startedAt = Date.now();
    let settled = false;

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      callback(value);
    };

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.dataset.turnstileScript = "true";
    script.addEventListener(
      "error",
      () => finish(reject, new Error("Turnstile не загрузился")),
      { once: true }
    );
    document.head.append(script);

    const checkReady = () => {
      if (settled) return;
      if (window.turnstile && typeof window.turnstile.render === "function") {
        finish(resolve, window.turnstile);
        return;
      }
      if (Date.now() - startedAt > timeout) {
        finish(reject, new Error("Turnstile не загрузился"));
        return;
      }
      window.setTimeout(checkReady, 120);
    };
    checkReady();
  }).catch((error) => {
    turnstileScriptPromise = null;
    throw error;
  });

  return turnstileScriptPromise;
}

/** Создаёт блок проверки в форме, только если в проекте указан реальный ключ. */
function ensureTurnstileElements() {
  if (!orderForm) return false;
  if (turnstileField && turnstileWidget && turnstileHint) return true;

  let field = document.getElementById("turnstileField");
  let widget = document.getElementById("turnstileWidget");
  let hint = document.getElementById("turnstileHint");

  if (!field || !widget || !hint) {
    field = document.createElement("div");
    field.className = "turnstile-field";
    field.id = "turnstileField";

    widget = document.createElement("div");
    widget.className = "cf-turnstile";
    widget.id = "turnstileWidget";

    hint = document.createElement("p");
    hint.className = "field__hint";
    hint.id = "turnstileHint";
    hint.textContent = TURNSTILE_DEFAULT_HINT;

    field.append(widget, hint);
    const alertEl = document.getElementById("formAlert");
    if (alertEl && alertEl.parentNode === orderForm) {
      orderForm.insertBefore(field, alertEl);
    } else {
      orderForm.append(field);
    }
  }

  turnstileField = field;
  turnstileWidget = widget;
  turnstileHint = hint;
  return true;
}

function ensureTurnstile() {
  if (!turnstileEnabled) {
    if (turnstileField) turnstileField.hidden = true;
    return Promise.resolve(null);
  }

  if (!ensureTurnstileElements()) {
    state.turnstileError = true;
    return Promise.resolve(null);
  }

  turnstileField.hidden = false;
  if (state.turnstileWidgetId !== null && window.turnstile) {
    return Promise.resolve(state.turnstileWidgetId);
  }
  if (turnstilePromise) return turnstilePromise;

  turnstilePromise = (async () => {
    try {
      const turnstile = await loadTurnstileScript();
      if (state.turnstileWidgetId !== null && window.turnstile) {
        return state.turnstileWidgetId;
      }
      turnstileWidget.dataset.sitekey = TURNSTILE_SITE_KEY;
      const widgetId = turnstile.render(turnstileWidget, {
        sitekey: TURNSTILE_SITE_KEY,
        language: "ru",
        theme: "light",
        callback: (token) => {
          state.turnstileToken = token;
          state.turnstileError = false;
          turnstileHint.textContent = "Проверка пройдена";
          clearFormAlert();
        },
        "expired-callback": () => {
          state.turnstileToken = "";
          turnstileHint.textContent = "Проверка устарела — подтвердите ещё раз";
        },
        "timeout-callback": () => {
          state.turnstileToken = "";
          turnstileHint.textContent = "Время проверки истекло — подтвердите ещё раз";
        },
        "error-callback": () => {
          state.turnstileToken = "";
          state.turnstileError = true;
          turnstileHint.textContent = "Не удалось загрузить проверку. Попробуйте ещё раз";
        },
      });
      state.turnstileWidgetId = widgetId;
      turnstileHint.textContent = TURNSTILE_DEFAULT_HINT;
      return widgetId;
    } catch (error) {
      state.turnstileError = true;
      turnstileHint.textContent =
        "Сервис проверки недоступен. Проверьте соединение и обновите страницу";
      return null;
    } finally {
      turnstilePromise = null;
    }
  })();

  return turnstilePromise;
}

function resetTurnstile() {
  state.turnstileToken = "";
  state.turnstileError = false;
  if (state.turnstileWidgetId !== null && window.turnstile?.reset) {
    try {
      window.turnstile.reset(state.turnstileWidgetId);
    } catch (error) {
      console.warn("Не удалось сбросить Turnstile:", error);
    }
  }
  if (turnstileEnabled && turnstileHint) {
    turnstileHint.textContent = TURNSTILE_DEFAULT_HINT;
  }
}

/* ───────────────────────── Отправка заказа ───────────────── */

function buildSuccessData({ orderId, readyDate, paymentLabel, total }) {
  const time = formatTime(readyDate);
  return {
    number: formatOrderNumber(orderId),
    readyLabel: `к ${time}`,
    readyTime: time,
    paymentLabel,
    total,
  };
}

function showSuccessView(data) {
  setModalView("success");
  successNumber.textContent = data.number;
  successReady.textContent = data.readyLabel;
  successPayment.textContent = data.paymentLabel;
  successTotal.textContent = formatPrice(data.total);
  successText.textContent =
    "Заказ принят! Мы начнём собирать его к вашему приходу и упакуем в коробочку.";
  window.requestAnimationFrame(() => successClose.focus({ preventScroll: true }));
}

/**
 * Honeypot: если скрытое поле заполнено ботом, имитируем успешную
 * отправку. В Firebase и localStorage заказ НЕ записывается.
 */
function handleHoneypot() {
  const selection = getPickupSelection();
  const pickedPayment =
    orderForm.querySelector('input[name="payment"]:checked')?.value === "cash"
      ? "cash"
      : "card";
  const { total } = getCartStats();
  const fakeId = `honeypot${Date.now()}`;

  state.cart = {};
  saveCart();
  syncCartUI();

  showSuccessView(
    buildSuccessData({
      orderId: fakeId,
      readyDate: selection.readyDate,
      paymentLabel: PAYMENT_LABELS[pickedPayment],
      total,
    })
  );
}

function describeOrderError(error) {
  const code = String(error?.code || error?.message || "");
  if (code.includes("unavailable") || code.includes("network")) {
    return "Нет соединения с интернетом. Проверьте подключение и попробуйте ещё раз.";
  }
  if (
    code.includes("permission-denied") ||
    code.includes("failed-precondition") ||
    code.includes("invalid-argument")
  ) {
    return `Сервис заказов временно недоступен. Попробуйте чуть позже или позвоните нам: ${PHONE_DISPLAY}.`;
  }
  return `Не удалось отправить заказ. Попробуйте ещё раз через минуту или позвоните нам: ${PHONE_DISPLAY}.`;
}

async function handleSubmit(event) {
  event.preventDefault();
  if (state.submitting) return;
  clearFormAlert();

  // 1. Honeypot проверяем раньше всего: бот получает «успех» без записи.
  const honeypot = orderForm.elements.company_site;
  if (honeypot && String(honeypot.value || "").trim() !== "") {
    handleHoneypot();
    return;
  }

  // 2. Корзина и поля формы.
  const entries = getCartEntries();
  if (entries.length === 0) {
    renderModalCart();
    return;
  }
  if (!validateForm()) return;

  // 3. Cloudflare Turnstile (если вставлен реальный site key).
  let turnstileToken = null;
  if (turnstileEnabled) {
    const widgetId = await ensureTurnstile();
    if (widgetId === null) {
      showFormAlert(
        "Не удалось загрузить проверку безопасности. Проверьте соединение и попробуйте ещё раз."
      );
      return;
    }
    turnstileToken =
      window.turnstile?.getResponse?.(widgetId) || state.turnstileToken || "";
    if (!turnstileToken) {
      showFormAlert(
        "Подтвердите, что вы не робот, — поставьте галочку в блоке проверки."
      );
      turnstileField?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
      return;
    }
  }

  // 4. Собираем заказ. Время готовности фиксируем в момент отправки.
  const now = new Date();
  updatePickupAvailability();
  const selection = getPickupSelection(now);
  const paymentMethod =
    orderForm.querySelector('input[name="payment"]:checked')?.value === "cash"
      ? "cash"
      : "card";
  const { total, totalItems } = getCartStats(entries);
  const customerName = nameInput.value.trim().replace(/\s+/g, " ");
  const phone = formatPhone(phoneInput.value);
  const digits = phoneDigits(phone);
  const paymentLabel = PAYMENT_LABELS[paymentMethod];

  const payload = {
    customerName,
    phone,
    phoneTel: `+${digits}`,
    items: entries.map(({ item, qty }) => ({
      id: item.id,
      name: item.name,
      volume: item.volume,
      price: item.price,
      qty,
    })),
    total,
    totalItems,
    pickupMinutes: selection.pickupMinutes,
    pickupOption: selection.option,
    pickupLabel: selection.label,
    readyAt: selection.readyDate,
    readyAtLabel: formatTime(selection.readyDate),
    paymentMethod,
    paymentLabel,
    comment: commentInput.value.trim(),
    source: "website",
  };
  if (turnstileToken) payload.turnstileToken = turnstileToken;

  setSubmitting(true);
  try {
    const result = await createOrder(payload);
    // Очищаем корзину и форму только после успешной записи.
    state.cart = {};
    saveCart();
    syncCartUI();

    orderForm.reset();
    clearFieldError("name");
    clearFieldError("phone");
    clearFormAlert();
    resetTurnstile();
    updateReadyPreview();

    showSuccessView(
      buildSuccessData({
        orderId: result.id,
        readyDate: selection.readyDate,
        paymentLabel,
        total,
      })
    );
  } catch (error) {
    console.error("Ошибка оформления заказа:", error);
    showFormAlert(describeOrderError(error));
    if (turnstileEnabled) resetTurnstile();
  } finally {
    setSubmitting(false);
  }
}

/* ───────────────────────── Уведомления ───────────────────── */

function showToast(message) {
  if (!toastRegion) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5m0-8.2v.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>
    <span>${escapeHtml(message)}</span>
  `;
  toastRegion.append(toast);
  window.setTimeout(() => {
    toast.classList.add("is-hiding");
    window.setTimeout(() => toast.remove(), 260);
  }, 3200);
}

/* ───────────────────────── События ───────────────────────── */

function bindEvents() {
  // Шапка
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Мобильное меню
  navToggle?.addEventListener("click", () => {
    setMobileMenuOpen(!state.mobileMenuOpen);
  });
  mobileMenu?.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) setMobileMenuOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (!state.mobileMenuOpen) return;
    if (!event.target.closest("#siteHeader")) setMobileMenuOpen(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1180 && state.mobileMenuOpen) setMobileMenuOpen(false);
  });

  // Меню: категории
  tabsEl.addEventListener("click", (event) => {
    const tab = event.target.closest(".tab");
    if (!tab) return;
    state.category = tab.dataset.category || "all";
    renderMenu();
    scrollTabIntoView(tab);
  });

  // Меню: поиск
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    searchClear.hidden = state.query.length === 0;
    renderMenu();
  });

  searchClear.addEventListener("click", () => {
    searchInput.value = "";
    state.query = "";
    searchClear.hidden = true;
    renderMenu();
    searchInput.focus();
  });

  resetFiltersBtn.addEventListener("click", resetFilters);

  // Меню: добавление и изменение количества
  gridEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const card = button.closest("[data-menu-item]");
    if (!card) return;

    const id = card.dataset.menuItem;
    const action = button.dataset.action;
    const delta = action === "add" || action === "inc" ? 1 : -1;
    updateQty(id, delta, { bump: delta > 0 });

    const qty = state.cart[id] || 0;
    const nextAction = delta > 0 ? "inc" : qty > 0 ? "dec" : "add";
    card.querySelector(`[data-action="${nextAction}"]`)?.focus({ preventScroll: true });
  });

  // Плавающая корзина
  cartBar.addEventListener("click", () => {
    if (getCartEntries().length === 0) scrollToMenu();
    else openModal();
  });

  // Модальное окно: закрытие
  modalClose.addEventListener("click", closeModal);
  modal.querySelector("[data-close-modal]")?.addEventListener("click", closeModal);
  successClose.addEventListener("click", closeModal);
  emptyGoMenu.addEventListener("click", () => {
    closeModal();
    window.setTimeout(scrollToMenu, 60);
  });

  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !state.submitting) {
      event.preventDefault();
      closeModal();
      return;
    }
    trapFocus(event);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.mobileMenuOpen) {
      setMobileMenuOpen(false);
      navToggle?.focus({ preventScroll: true });
    }
  });

  // Модальное окно: количество в составе заказа
  modalItems.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    const action = button.dataset.action;
    const delta = action === "inc" ? 1 : -1;
    const wrap = button.closest(".order-item");

    // Запоминаем позицию фокуса внутри списка до перерисовки.
    const allButtons = Array.from(modalItems.querySelectorAll('[data-action="dec"]'));
    const index = wrap ? allButtons.indexOf(wrap.querySelector('[data-action="dec"]')) : -1;

    updateQty(id, delta, { bump: delta > 0 });

    if (state.view === "empty") {
      emptyGoMenu.focus({ preventScroll: true });
      return;
    }

    const nextButton =
      modalItems.querySelector(`[data-id="${id}"][data-action="${action}"]`) ||
      modalItems.querySelectorAll('[data-action="dec"]')[
        Math.max(0, Math.min(index, modalItems.querySelectorAll('[data-action="dec"]').length - 1))
      ];
    nextButton?.focus({ preventScroll: true });
  });

  // Поля формы
  nameInput.addEventListener("input", () => clearFieldError("name"));
  phoneInput.addEventListener("focus", () => {
    if (!phoneInput.value) phoneInput.value = "+7";
  });
  phoneInput.addEventListener("input", () => {
    phoneInput.value = formatPhone(phoneInput.value);
    clearFieldError("phone");
  });
  phoneInput.addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text") || "";
    if (!text) return;
    event.preventDefault();
    phoneInput.value = formatPhone(text);
    clearFieldError("phone");
  });
  phoneInput.addEventListener("blur", () => {
    if (phoneDigits(phoneInput.value).length <= 1) phoneInput.value = "";
  });

  orderForm.addEventListener("change", (event) => {
    if (event.target.name === "pickup") updateReadyPreview();
  });
  orderForm.addEventListener("submit", handleSubmit);
}

/* ───────────────────────── Запуск ────────────────────────── */

function applyStartupState() {
  // Холодный старт всегда открывает полное меню: категория «Все», пустой поиск.
  state.category = "all";
  state.query = "";
  if (searchInput) searchInput.value = "";
  if (searchClear) searchClear.hidden = true;

  // Без реального ключа блок Turnstile в разметке отсутствует и не создаётся.
  if (turnstileEnabled && ensureTurnstileElements()) {
    turnstileField.hidden = false;
    turnstileWidget.dataset.sitekey = TURNSTILE_SITE_KEY;
  }
}

function startApp() {
  if (appStarted) return;
  appStarted = true;

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const todayLabel = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
  }).format(new Date());
  dateNoteEls.forEach((el) => {
    el.textContent = todayLabel;
  });

  applyStartupState();

  // Меню рисуем синхронно: без ожидания шрифтов, картинок и внешних скриптов.
  renderTabs();
  renderMenu();
  syncCartUI();
  updateReadyPreview();
  bindEvents();
}

function init() {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp, { once: true });
  } else {
    startApp();
  }
}

init();


