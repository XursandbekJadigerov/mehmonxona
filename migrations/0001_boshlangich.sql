-- YAKUNIY SXEMA: Mehmonxona boshqaruvi (Cloudflare D1 / SQLite)
-- Yangi bazani noldan qurish uchun:
--   npx wrangler d1 execute mehmonxona-db --remote --file=schema.sql
-- Fayl qayta ishga tushirilsa ham xavfsiz: mavjud jadval va xonalarga tegmaydi.
-- Eslatma: eski migratsiya fayllari (v3...v8.sql) faqat tarix uchun, yangi bazada ularni ishga tushirmang.

-- Xonalar. mehmon = '' bo'lsa xona bo'sh.
-- egasi: bronni qilgan Telegram ID; kalit: ism+familiya (kichik harf, tartiblangan), 2 xona limiti uchun
CREATE TABLE IF NOT EXISTS xonalar (
  raqam INTEGER PRIMARY KEY,
  narx INTEGER NOT NULL,
  mehmon TEXT NOT NULL DEFAULT '',   -- bo'sh qator = xona bo'sh
  egasi TEXT NOT NULL DEFAULT '',
  tolandi INTEGER NOT NULL DEFAULT 0,
  tolov_vaqti INTEGER NOT NULL DEFAULT 0,
  band_vaqti INTEGER NOT NULL DEFAULT 0,
  kalit TEXT NOT NULL DEFAULT ''
);

-- Xona band qilinganda (mehmon '' dan ismga o'zgarsa) band_vaqti avtomatik yoziladi.
-- 24 soatdan keyin avtomatik bo'shatish shu vaqtga tayanadi.
CREATE TRIGGER IF NOT EXISTS band_vaqti_qoy AFTER UPDATE OF mehmon ON xonalar
WHEN OLD.mehmon = '' AND NEW.mehmon <> ''
BEGIN
  UPDATE xonalar SET band_vaqti = unixepoch() WHERE raqam = NEW.raqam;
END;

-- Mehmonlarning band qilish so'rovlari (holat: kutilmoqda / qabul qilindi / rad etildi / bekor qilindi)
CREATE TABLE IF NOT EXISTS sorovlar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tg_id TEXT NOT NULL,
  ism TEXT NOT NULL,
  familiya TEXT NOT NULL,
  raqam INTEGER NOT NULL,
  holat TEXT NOT NULL DEFAULT 'kutilmoqda',
  kalit TEXT NOT NULL DEFAULT ''
);

-- Admin ko'radigan tarix yozuvlari
CREATE TABLE IF NOT EXISTS tarix (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vaqt TEXT NOT NULL DEFAULT (datetime('now', '+5 hours')),
  matn TEXT NOT NULL
);

-- Daromad daftari: to'lov (+) va qaytarilgan pul (-), vaqt unix soniyada
CREATE TABLE IF NOT EXISTS tolovlar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vaqt INTEGER NOT NULL DEFAULT (unixepoch()),
  raqam INTEGER NOT NULL,
  summa INTEGER NOT NULL
);

-- "Xona bo'shaganda xabar bering" obunalari
CREATE TABLE IF NOT EXISTS kutish (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tg_id TEXT NOT NULL,
  raqam INTEGER NOT NULL,
  UNIQUE (tg_id, raqam)
);

-- Ilova uchun login-parol hisoblari (parol xeshlanadi; versiya o'zgarsa eski kirishlar bekor bo'ladi)
CREATE TABLE IF NOT EXISTS hisoblar (
  tg_id TEXT PRIMARY KEY,
  login TEXT NOT NULL UNIQUE,
  tuz TEXT NOT NULL,
  hash TEXT NOT NULL,
  versiya INTEGER NOT NULL DEFAULT 1,
  xatolar INTEGER NOT NULL DEFAULT 0,
  blok INTEGER NOT NULL DEFAULT 0
);

-- 8 ta xona: 101-104 (200 000 so'm), 105-108 (350 000 so'm)
INSERT OR IGNORE INTO xonalar (raqam, narx) VALUES
  (101, 200000), (102, 200000), (103, 200000), (104, 200000),
  (105, 350000), (106, 350000), (107, 350000), (108, 350000);
