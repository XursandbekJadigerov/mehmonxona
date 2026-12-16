UPDATE xonalar SET kalit = CASE WHEN instr(mehmon, ' ') > 0
  THEN min(lower(substr(mehmon, 1, instr(mehmon, ' ') - 1)), lower(substr(mehmon, instr(mehmon, ' ') + 1)))
       || ' ' || max(lower(substr(mehmon, 1, instr(mehmon, ' ') - 1)), lower(substr(mehmon, instr(mehmon, ' ') + 1)))
  ELSE lower(mehmon) END
WHERE mehmon <> '';
UPDATE sorovlar SET kalit = min(lower(ism), lower(familiya)) || ' ' || max(lower(ism), lower(familiya));
