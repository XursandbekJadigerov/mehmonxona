ALTER TABLE xonalar ADD COLUMN band_vaqti INTEGER NOT NULL DEFAULT 0;
UPDATE xonalar SET band_vaqti = unixepoch() WHERE mehmon <> '';
CREATE TRIGGER IF NOT EXISTS band_vaqti_qoy AFTER UPDATE OF mehmon ON xonalar
WHEN OLD.mehmon = '' AND NEW.mehmon <> ''
BEGIN
  UPDATE xonalar SET band_vaqti = unixepoch() WHERE raqam = NEW.raqam;
END;