-- Bir ism-familiya bilan ko'pi bilan 2 xona: ism va familiya o'rni almashsa ham bir xil "kalit"
ALTER TABLE xonalar ADD COLUMN kalit TEXT NOT NULL DEFAULT '';
ALTER TABLE sorovlar ADD COLUMN kalit TEXT NOT NULL DEFAULT '';
-- Mavjud yozuvlar uchun kalitni to'ldirish
UPDATE xonalar SET kalit = CASE WHEN instr(mehmon, ' ') > 0
  THEN min(lower(substr(mehmon, 1, instr(mehmon, ' ') - 1)), lower(substr(mehmon, instr(mehmon, ' ') + 1)))
       || ' ' || max(lower(substr(mehmon, 1, instr(mehmon, ' ') - 1)), lower(substr(mehmon, instr(mehmon, ' ') + 1)))
  ELSE lower(mehmon) END
WHERE mehmon <> '';
UPDATE sorovlar SET kalit = min(lower(ism), lower(familiya)) || ' ' || max(lower(ism), lower(familiya));
