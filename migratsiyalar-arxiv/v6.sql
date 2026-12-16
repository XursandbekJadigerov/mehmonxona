-- Daromad daftari: to'lov (+) va qaytarilgan pul (-)
CREATE TABLE IF NOT EXISTS tolovlar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vaqt INTEGER NOT NULL DEFAULT (unixepoch()),
  raqam INTEGER NOT NULL,
  summa INTEGER NOT NULL
);
-- Hozir to'langan xonalarni daftarga ko'chirish (faqat daftar bo'sh bo'lsa)
INSERT INTO tolovlar (vaqt, raqam, summa)
SELECT tolov_vaqti, raqam, narx FROM xonalar
WHERE tolandi = 1 AND tolov_vaqti > 0 AND NOT EXISTS (SELECT 1 FROM tolovlar);
-- Band xona bo'shaganda xabar kutayotganlar
CREATE TABLE IF NOT EXISTS kutish (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tg_id TEXT NOT NULL,
  raqam INTEGER NOT NULL,
  UNIQUE (tg_id, raqam)
);
