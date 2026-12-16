-- Ilova (APK) uchun login-parol hisoblari: bitta Telegram ID = bitta hisob
CREATE TABLE IF NOT EXISTS hisoblar (
  tg_id TEXT PRIMARY KEY,
  login TEXT NOT NULL UNIQUE,
  tuz TEXT NOT NULL,
  hash TEXT NOT NULL,
  versiya INTEGER NOT NULL DEFAULT 1,
  xatolar INTEGER NOT NULL DEFAULT 0,
  blok INTEGER NOT NULL DEFAULT 0
);
