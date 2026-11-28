/**
 * BOT TELEGRAM GACHA NOKOS (SINGLE FILE VERSION)
 * Jalankan: BOT_TOKEN="9208676690:AAE68Etb0l3qmsZ9y01oXwB6hIUZ-Zy4jcY" ADMIN_ID="8113075474" node bot.js
 */

const TelegramBot = require("node-telegram-bot-api");
const fs = require("fs");

// ================= KONFIGURASI =================
const TOKEN = process.env.BOT_TOKEN || "9208676690:AAE68Etb0l3qmsZ9y01oXwB6hIUZ-Zy4jcY";
const ADMIN_ID = Number(process.env.ADMIN_ID || 8113075474);
// ===============================================

// /* DATA_STOK_START */
let STOK_NOKOS = [
  {
    "id": "NK-001",
    "nomor": "+6281234567890",
    "provider": "Telkomsel",
    "rarity": "Common",
    "weight": 60,
    "claimed": false
  },
  {
    "id": "NK-002",
    "nomor": "+6285712345678",
    "provider": "Indosat",
    "rarity": "Rare",
    "weight": 25,
    "claimed": false
  },
  {
    "id": "NK-003",
    "nomor": "+6281987654321",
    "provider": "XL",
    "rarity": "Epic",
    "weight": 12,
    "claimed": false
  },
  {
    "id": "NK-004",
    "nomor": "+6289611223344",
    "provider": "Tri",
    "rarity": "SSR",
    "weight": 3,
    "claimed": false
  }
];
// /* DATA_STOK_END */

if (!TOKEN || TOKEN === "ISI_TOKEN_BOT_TELEGRAM_KAMU") {
  console.error("Error: BOT_TOKEN belum diisi!");
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

// Fungsi menyimpan perubahan stok langsung ke dalam file ini sendiri
function saveStokSelf() {
  try {
    const currentCode = fs.readFileSync(__filename, "utf8");
    const startMarker = "// /* DATA_STOK_START */";
    const endMarker = "// /* DATA_STOK_END */";

    const startIndex = currentCode.indexOf(startMarker);
    const endIndex = currentCode.indexOf(endMarker);

    if (startIndex === -1 || endIndex === -1) return;

    const updatedBlock =
      `${startMarker}\n` +
      `let STOK_NOKOS = ${JSON.stringify(STOK_NOKOS, null, 2)};\n` +
      `${endMarker}`;

    const newCode =
      currentCode.slice(0, startIndex) +
      updatedBlock +
      currentCode.slice(endIndex + endMarker.length);

    fs.writeFileSync(__filename, newCode, "utf8");
  } catch (err) {
    console.error("Gagal menyimpan stok ke file:", err.message);
  }
}

// Fungsi acak berbobot (Gacha)
function weightedRandom(items) {
  const totalWeight = items.reduce((sum, item) => sum + (item.weight || 1), 0);
  let rand = Math.random() * totalWeight;
  for (const item of items) {
    rand -= item.weight || 1;
    if (rand <= 0) return item;
  }
  return items[items.length - 1];
}

// Command: /start
bot.onText(/\/start/, (msg) => {
  const text =
    `🎰 *Bot Gacha Nokos*\n\n` +
    `Daftar perintah:\n` +
    `• /stok — Cek jumlah nokos tersedia\n` +
    `• /gacha — Gacha 1 nokos acak\n` +
    `• /tambah \`nomor|provider|rarity|weight\` — (Admin) Tambah stok`;
  bot.sendMessage(msg.chat.id, text, { parse_mode: "Markdown" });
});

// Command: /stok
bot.onText(/\/stok/, (msg) => {
  const tersedia = STOK_NOKOS.filter((item) => !item.claimed);

  if (tersedia.length === 0) {
    return bot.sendMessage(msg.chat.id, "❌ Stok nokos sedang habis.");
  }

  const ringkasan = tersedia.reduce((acc, item) => {
    acc[item.rarity] = (acc[item.rarity] || 0) + 1;
    return acc;
  }, {});

  const detail = Object.entries(ringkasan)
    .map(([rarity, jumlah]) => `• *${rarity}*: ${jumlah} nomor`)
    .join("\n");

  bot.sendMessage(
    msg.chat.id,
    `📦 *Total Tersedia:* ${tersedia.length} nomor\n\n${detail}`,
    { parse_mode: "Markdown" }
  );
});

// Command: /gacha
bot.onText(/\/gacha/, (msg) => {
  const tersedia = STOK_NOKOS.filter((item) => !item.claimed);

  if (tersedia.length === 0) {
    return bot.sendMessage(msg.chat.id, "❌ Semua stok nokos sudah habis!");
  }

  const dapat = weightedRandom(tersedia);
  dapat.claimed = true;
  dapat.claimedBy = msg.from.id;
  dapat.claimedAt = new Date().toISOString();

  saveStokSelf();

  const pesan =
    `🎉 *SELAMAT! KAMU DAPAT NOKOS*\n\n` +
    `• *ID:* \`${dapat.id}\`\n` +
    `• *Nomor:* \`${dapat.nomor}\`\n` +
    `• *Provider:* ${dapat.provider}\n` +
    `• *Rarity:* *${dapat.rarity}*`;

  bot.sendMessage(msg.chat.id, pesan, { parse_mode: "Markdown" });
});

// Command: /tambah (Khusus Admin)
bot.onText(/\/tambah (.+)/, (msg, match) => {
  if (msg.from.id !== ADMIN_ID) {
    return bot.sendMessage(msg.chat.id, "⛔ Hanya admin yang bisa menambah stok.");
  }

  const parts = match[1].split("|").map((s) => s.trim());
  if (parts.length < 2) {
    return bot.sendMessage(
      msg.chat.id,
      "Format salah. Contoh:\n`/tambah +628123456789|Telkomsel|Rare|20`",
      { parse_mode: "Markdown" }
    );
  }

  const [nomor, provider = "Unknown", rarity = "Common", weightRaw = "10"] = parts;
  const itemBaru = {
    id: `NK-${String(STOK_NOKOS.length + 1).padStart(3, "0")}`,
    nomor,
    provider,
    rarity,
    weight: Number(weightRaw) || 10,
    claimed: false
  };

  STOK_NOKOS.push(itemBaru);
  saveStokSelf();

  bot.sendMessage(
    msg.chat.id,
    `✅ Stok berhasil ditambah:\n\`${itemBaru.nomor}\` (${itemBaru.provider} - ${itemBaru.rarity})`,
    { parse_mode: "Markdown" }
  );
});

console.log("Bot Gacha Nokos aktif...");
