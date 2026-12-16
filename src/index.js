import { pulM, kichik, kalitYasa, juftYaroqli, adminIsmYaroqli, qaytimSummasi, teng, tasodifiy, tozala, LOGIN_RE, parolTekshir } from "./qoidalar.js";
const enc = new TextEncoder();
const xato = (matn, status = 400) => Response.json({ xato: matn }, { status });
const ok = (xabar) => Response.json({ xabar });
// Bir kishining band xonalari + kutilayotgan so'rovlari
// Bir ism-familiya bilan (ism va familiyaning o'rni almashgan bo'lsa ham) ko'pi bilan 2 ta xona/so'rov
const nomSoni = (n) => `((SELECT COUNT(*) FROM xonalar WHERE kalit = ?${n} AND mehmon <> '') + (SELECT COUNT(*) FROM sorovlar WHERE kalit = ?${n} AND holat = 'kutilmoqda'))`;
// Ism noto'g'ri bo'lsa, ekranda faqat "Noto'g'ri." chiqadi
const nomXato = () => Response.json({ xato: "Noto'g'ri.", qisqa: true }, { status: 400 });
const SONI = "((SELECT COUNT(*) FROM xonalar WHERE egasi = ?1) + (SELECT COUNT(*) FROM sorovlar WHERE tg_id = ?1 AND holat = 'kutilmoqda'))";

async function hmac(key, data) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

async function tgId(initData, token) {
  if (!initData || !token) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  p.delete("hash");
  const matn = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const kalit = await hmac(enc.encode("WebAppData"), token);
  const imzo = [...(await hmac(kalit, matn))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (imzo !== hash || Date.now() / 1000 - Number(p.get("auth_date")) > 86400) return null;
  try { return String(JSON.parse(p.get("user")).id); } catch { return null; }
}

const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, "0")).join("");

const parolHash = async (tuz, parol) => hex(await hmac(enc.encode(tuz), parol));
const TOKEN_MUDDATI = 30 * 86400;

// Bot nomi (t.me havolasi uchun), bir marta so'raladi
let botNomi = null;

function xabarYubor(env, chat_id, text) {
  return fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id, text }),
  }).catch(() => {});
}

export default {
  async fetch(request, env, ctx) {
    const yol = new URL(request.url).pathname;
    const q = (sql, ...v) => env.DB.prepare(sql).bind(...v);
    const tarix = (matn) => q("INSERT INTO tarix (matn) VALUES (?)", matn).run();
    // Daromad daftari: to'lov (+ xona narxi) va qaytarilgan pul (-)
    const tolovYoz = (raqam) => q("INSERT INTO tolovlar (raqam, summa) SELECT raqam, narx FROM xonalar WHERE raqam = ?", raqam).run();
    const qaytimYoz = (raqam, summa) => q("INSERT INTO tolovlar (raqam, summa) VALUES (?, ?)", raqam, -Math.round(summa)).run();
    // Xona bo'shaganda kutib turganlarga xabar berish
    const boshadi = async (raqam) => {
      const kutuvchilar = (await q("SELECT tg_id FROM kutish WHERE raqam = ?", raqam).all()).results;
      if (!kutuvchilar.length) return;
      await q("DELETE FROM kutish WHERE raqam = ?", raqam).run();
      for (const k of kutuvchilar)
        ctx.waitUntil(xabarYubor(env, k.tg_id, `🔔 Xona bo'shadi!\nXona: ${raqam}\nBand qilish uchun ilovani oching.`));
    };
    // ---- Login-parol hisoblari ----
    const hisobOl = (tg) => q("SELECT * FROM hisoblar WHERE tg_id = ?", tg).first();
    const kiritilganParol = async (h, kiritilgan) => {
      // Odam tanlagan parol aynan shunday, tasodifiy parol esa katta-kichik harf va tiresiz ham qabul qilinadi
      const a = await parolHash(h.tuz, String(kiritilgan || "").trim());
      const b = await parolHash(h.tuz, tozala(kiritilgan));
      return teng(a, h.hash) || teng(b, h.hash);
    };
    const notogriUrinish = (h) => {
      const k = h.xatolar + 1, hozir = Math.floor(Date.now() / 1000);
      return q("UPDATE hisoblar SET xatolar = ?, blok = ? WHERE tg_id = ?", k >= 5 ? 0 : k, k >= 5 ? hozir + 600 : 0, h.tg_id).run();
    };
    // Tasodifiy parol berish; hisob bo'lmasa login bilan yaratadi. Parol faqat shu javobda ko'rinadi.
    const tasodifiyParol = async (tg) => {
      const parol = tasodifiy(12), tuz = tasodifiy(16);
      const hash = await parolHash(tuz, parol);
      let login = (await hisobOl(tg))?.login;
      if (login) {
        // Parol almashsa, eski belgilar (barcha qurilmalardagi kirish) bekor bo'ladi
        await q("UPDATE hisoblar SET tuz = ?, hash = ?, versiya = versiya + 1, xatolar = 0, blok = 0 WHERE tg_id = ?", tuz, hash, tg).run();
      } else {
        for (let i = 0; i < 5 && !login; i++) {
          const nomzod = "mehmon" + tasodifiy(5, "0123456789");
          try { await q("INSERT INTO hisoblar (tg_id, login, tuz, hash) VALUES (?, ?, ?, ?)", tg, nomzod, tuz, hash).run(); login = nomzod; } catch {}
        }
      }
      return login ? { login, parol: parol.replace(/(.{4})(?=.)/g, "$1-") } : null;
    };
    const loginOzgartir = async (tg, yangi) => {
      if (!LOGIN_RE.test(yangi)) return "Login 4–20 ta kichik harf, raqam yoki _ dan iborat bo'lishi kerak.";
      try { await q("UPDATE hisoblar SET login = ? WHERE tg_id = ?", yangi, tg).run(); } catch { return "Bu login band. Boshqasini tanlang."; }
      return null;
    };
    const parolOrnat = async (tg, parol) => {
      const tuz = tasodifiy(16);
      await q("UPDATE hisoblar SET tuz = ?, hash = ?, versiya = versiya + 1, xatolar = 0, blok = 0 WHERE tg_id = ?", tuz, await parolHash(tuz, parol), tg).run();
    };

    // ---- Telegram bot buyruqlari ----
    const tgChaqir = (method, body) => fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
    const ochishTugma = [{ text: "🏨 Xonalarni ochish", web_app: { url: new URL(request.url).origin } }];
    const botYubor = (chat_id, text, tugmalar = [ochishTugma]) =>
      tgChaqir("sendMessage", { chat_id, text, parse_mode: "HTML", reply_markup: { inline_keyboard: tugmalar } });
    const hisobMatni = (sarlavha, n) => `${sarlavha}\n\n👤 Login: <code>${n.login}</code>\n🔑 Parol: <tg-spoiler>${n.parol}</tg-spoiler>\n\n` +
      "📱 Ilovaga shu login va parol bilan kirasiz. Parolni saqlab, bu xabarni o'chirib tashlang.\n\n" +
      "✏️ <b>O'zgartirish</b>\n" +
      "👤 Login: <code>/login yangi_login</code>\n" +
      "🔑 Parol: <code>/parol yangi_parol</code>\n" +
      "🎲 Tasodifiy parol: /parol";
    const botYangilanish = async (u) => {
      if (u.callback_query) {
        const c = u.callback_query, tg = String(c.from?.id || "");
        await tgChaqir("answerCallbackQuery", { callback_query_id: c.id });
        if (c.data === "yp" && tg && c.message?.chat?.type === "private") {
          const n = await tasodifiyParol(tg);
          if (n) await botYubor(tg, hisobMatni("🔑 Yangi parol berildi.", n));
        }
        return;
      }
      const m = u.message;
      if (!m || m.chat?.type !== "private" || m.from?.is_bot || typeof m.text !== "string") return;
      const tg = String(m.from.id);
      const buyruq = /^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/.exec(m.text.trim());
      const nom = buyruq?.[1]?.toLowerCase(), arg = (buyruq?.[2] || "").trim();
      if (nom === "start") {
        const bor = await hisobOl(tg);
        if (!bor) {
          const n = await tasodifiyParol(tg);
          return botYubor(tg, n ? hisobMatni("✅ Hisobingiz tayyor!", n) : "Qayta urinib ko'ring: /start");
        }
        return botYubor(tg, `👋 Qaytganingiz bilan xush kelibsiz!\n\n👤 Login: <code>${bor.login}</code>\n🔒 Parol xavfsizlik uchun saqlanmaydi. Yangi parol olish uchun tugmani bosing yoki /parol yozing.`,
          [[{ text: "🔑 Yangi parol berish", callback_data: "yp" }], ochishTugma]);
      }
      if (nom === "login") {
        if (!arg) return botYubor(tg, "Yangi login yozing: /login yangi_login\n4–20 ta kichik harf, raqam yoki _");
        if (!(await hisobOl(tg))) await tasodifiyParol(tg);
        const xatoMatni = await loginOzgartir(tg, arg.toLowerCase());
        return botYubor(tg, xatoMatni ? "❌ " + xatoMatni : `✅ Login o'zgardi: <code>${arg.toLowerCase()}</code>`);
      }
      if (nom === "parol") {
        if (!arg) {
          const n = await tasodifiyParol(tg);
          return botYubor(tg, n ? hisobMatni("🔑 Yangi parol berildi.", n) : "Qayta urinib ko'ring: /parol");
        }
        // Parol yozilgan xabarni chatdan o'chiramiz
        await tgChaqir("deleteMessage", { chat_id: m.chat.id, message_id: m.message_id });
        const bor = (await hisobOl(tg)) || (await tasodifiyParol(tg), await hisobOl(tg));
        const xatoMatni = parolTekshir(arg, bor.login);
        if (xatoMatni) return botYubor(tg, "❌ " + xatoMatni + "\n(Yozgan xabaringiz o'chirildi.)");
        await parolOrnat(tg, arg);
        return botYubor(tg, "✅ Parol o'zgartirildi. Boshqa qurilmalardagi kirishlar bekor bo'ldi.\n(Parol yozilgan xabaringiz o'chirildi.)");
      }
      return botYubor(tg, "📋 <b>Buyruqlar</b>\n\n/start: login va parol olish\n👤 <code>/login yangi_login</code>: loginni o'zgartirish\n🔑 <code>/parol yangi_parol</code>: parolni o'zgartirish\n🎲 /parol: tasodifiy yangi parol");
    };

    // APK ilova uchun kirish belgisi: tg_id.versiya.muddat.imzo
    const tokenKalit = () => hmac(enc.encode(env.BOT_TOKEN || ""), "apk-token");
    const tokenYasa = async (tg, ver) => {
      const asos = `${tg}.${ver}.${Math.floor(Date.now() / 1000) + TOKEN_MUDDATI}`;
      return `${asos}.${hex(await hmac(await tokenKalit(), asos))}`;
    };
    const tokenId = async (sarlavha) => {
      const m = /^Bearer (\d+)\.(\d+)\.(\d+)\.([0-9a-f]{64})$/.exec(sarlavha || "");
      if (!m || !env.BOT_TOKEN) return null;
      const [, tg, ver, muddat, imzo] = m;
      if (Number(muddat) < Date.now() / 1000) return null;
      if (!teng(hex(await hmac(await tokenKalit(), `${tg}.${ver}.${muddat}`)), imzo)) return null;
      const h = await q("SELECT 1 AS ok FROM hisoblar WHERE tg_id = ? AND versiya = ?", tg, Number(ver)).first();
      return h ? tg : null;
    };
    // Telegram ichida: initData; ilovada (APK/brauzer): login-parol bilan olingan belgi
    const tgdan = await tgId(request.headers.get("X-Init-Data"), env.BOT_TOKEN);
    const id = tgdan ?? (await tokenId(request.headers.get("Authorization")));
    const adminlar = (env.ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const xodim = id !== null && adminlar.includes(id);
    const adminlarga = (matn) => adminlar.forEach((a) => ctx.waitUntil(xabarYubor(env, a, matn)));
    // Bir kecha (24 soat) o'tgan bronlarni bo'shatish
    const eskirgan = "mehmon <> '' AND band_vaqti <= unixepoch() - 86400";
    for (const x of (await q(`SELECT * FROM xonalar WHERE ${eskirgan}`).all()).results) {
      const r = await q(`UPDATE xonalar SET mehmon = '', egasi = '', tolandi = 0 WHERE raqam = ? AND ${eskirgan}`, x.raqam).run();
      if (!r.meta.changes) continue;
      await tarix(`Avtomatik chiqarildi: ${x.mehmon}, xona ${x.raqam}${x.tolandi ? "" : " (to'lanmagan!)"}`);
      if (x.egasi) ctx.waitUntil(xabarYubor(env, x.egasi, `⌛ Bron muddati tugadi\nXona: ${x.raqam}`));
      await boshadi(x.raqam);
    }

    if (yol === "/api/holat") {
      const x = await q("SELECT * FROM xonalar ORDER BY raqam").all();
      const kutaman = new Set(id
        ? (await q("SELECT raqam FROM kutish WHERE tg_id = ?", id).all()).results.map((r) => r.raqam)
        : []);
      const xonalar = x.results.map((r) => {
        const meniki = !!id && r.egasi === id;
        return {
          raqam: r.raqam, narx: r.narx, band: r.mehmon !== "", meniki,
          mehmon: xodim ? r.mehmon : "", tolandi: xodim || meniki ? r.tolandi : 0,
          // Band xona qachon bo'shashi (unix soniya) va foydalanuvchi xabar kutyaptimi
          boshaydi: r.mehmon !== "" && r.band_vaqti ? r.band_vaqti + 86400 : 0,
          kutaman: kutaman.has(r.raqam),
        };
      });
      let sorovlar = [], yozuvlar = [], daromad = [];
      if (xodim) {
        sorovlar = (await q("SELECT id, ism, familiya, raqam FROM sorovlar WHERE holat = 'kutilmoqda' ORDER BY id").all()).results;
        yozuvlar = (await q("SELECT vaqt, matn FROM tarix ORDER BY id DESC LIMIT 100").all()).results;
        // Oxirgi 5 yillik to'lovlar (grafik uchun)
        daromad = (await q("SELECT vaqt AS t, summa FROM tolovlar WHERE vaqt >= unixepoch() - 157680000 ORDER BY vaqt").all()).results;
      } else if (id) {
        sorovlar = (await q("SELECT id, raqam, holat FROM sorovlar WHERE tg_id = ? ORDER BY id DESC LIMIT 5", id).all()).results;
      }
      // Kirganlik va admin ekanligi; ID faqat adminga yuboriladi
      const hisob = id ? await hisobOl(id) : null;
      return Response.json({ kirgan: !!id, xodim, id: xodim ? id : null, login: hisob?.login || null, xonalar, sorovlar, yozuvlar, daromad });
    }

    // Ilova kirish oynasida "Telegram botni ochish" havolasi uchun bot nomi
    if (yol === "/api/bot") {
      if (!botNomi) {
        try { botNomi = (await (await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getMe`)).json())?.result?.username || null; } catch {}
      }
      return Response.json({ username: botNomi });
    }

    if (request.method !== "POST") return xato("Topilmadi", 404);
    const tana = await request.json().catch(() => ({}));

    // Telegram bot: /start, /login, /parol. Faqat maxfiy kalit bilan kelgan so'rovlar qabul qilinadi.
    if (yol === "/api/webhook") {
      const sir = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
      if (!env.WEBHOOK_SECRET || !teng(sir, env.WEBHOOK_SECRET)) return xato("Ruxsat yo'q", 403);
      try { await botYangilanish(tana); } catch {}
      return Response.json({ ok: true });
    }

    // Login-parol bilan kirish (APK / brauzer). 5 marta xato bo'lsa 10 daqiqa bloklanadi.
    if (yol === "/api/kirish") {
      const hozir = Math.floor(Date.now() / 1000);
      const h = await q("SELECT * FROM hisoblar WHERE login = ?", tozala(tana.login)).first();
      const noto = () => xato("Login yoki parol noto'g'ri!", 401);
      if (!h) return noto();
      if (h.blok > hozir) return xato("Juda ko'p urinish. 10 daqiqadan keyin qayta urinib ko'ring.", 429);
      if (!(await kiritilganParol(h, tana.parol))) {
        await notogriUrinish(h);
        return noto();
      }
      await q("UPDATE hisoblar SET xatolar = 0 WHERE tg_id = ?", h.tg_id).run();
      return Response.json({ token: await tokenYasa(h.tg_id, h.versiya), xodim: adminlar.includes(h.tg_id) });
    }

    if (!id) return xato("Kirish kerak: Telegram bot orqali oching yoki login-parol bilan kiring!", 403);

    // Telegram ichida: ilova uchun login va yangi tasodifiy parol berish (parol faqat shu javobda ko'rinadi)
    if (yol === "/api/hisob") {
      if (!tgdan) return xato("Tasodifiy parolni faqat Telegram botida olish mumkin!", 403);
      const n = await tasodifiyParol(id);
      return n ? Response.json(n) : xato("Qayta urinib ko'ring!");
    }

    // Login yoki parolni o'zgartirish. Ilovada (belgi bilan) joriy parol so'raladi, Telegram ichida shart emas.
    if (yol === "/api/hisobYangila") {
      const h = await hisobOl(id);
      if (!h) return xato("Avval login-parol oling.");
      const yLogin = String(tana.login || "").trim().toLowerCase(), yParol = String(tana.parol || "");
      if (!yLogin && !yParol) return xato("Yangi login yoki yangi parol kiriting.");
      if (!tgdan) {
        if (h.blok > Date.now() / 1000) return xato("Juda ko'p urinish. 10 daqiqadan keyin qayta urinib ko'ring.", 429);
        if (!(await kiritilganParol(h, tana.joriy))) { await notogriUrinish(h); return xato("Joriy parol noto'g'ri."); }
      }
      if (yLogin && !LOGIN_RE.test(yLogin)) return xato("Login 4–20 ta kichik harf, raqam yoki _ dan iborat bo'lishi kerak.");
      if (yParol) { const e = parolTekshir(yParol, yLogin || h.login); if (e) return xato(e); }
      if (yLogin && yLogin !== h.login) { const e = await loginOzgartir(id, yLogin); if (e) return xato(e); }
      if (yParol) await parolOrnat(id, yParol);
      const yangi = await hisobOl(id);
      // Parol almashsa eski belgi bekor bo'ladi; ilova uchun yangisini qaytaramiz
      return Response.json({
        xabar: yParol ? "Parol o'zgartirildi. Boshqa qurilmalardagi kirishlar bekor bo'ldi." : "Login o'zgartirildi.",
        login: yangi.login,
        ...(yParol && !tgdan ? { token: await tokenYasa(id, yangi.versiya) } : {}),
      });
    }

    const raqam = Number(tana.raqam) || 0;
    const xona = () => q("SELECT * FROM xonalar WHERE raqam = ?", raqam).first();

    if (yol === "/api/sorov") {
      const ism = String(tana.ism || "").trim().slice(0, 30);
      const familiya = String(tana.familiya || "").trim().slice(0, 30);
      if (!ism || !familiya) return xato("Ism va familiyani kiriting!");
      // Ism va familiya bir xil bo'lsa (Aziz Aziz) ham rad etiladi
      if (!juftYaroqli(ism, familiya)) return nomXato();
      const kalit = kalitYasa(ism, familiya);
      const limitXabari = async (umumiy) => {
        const n = (await q(`SELECT ${nomSoni(1)} AS n`, kalit).first()).n;
        return n >= 2 ? "Bu ism-familiya bilan allaqachon 2 ta xona band qilingan yoki so'rov yuborilgan (ism va familiya o'rni almashgan bo'lsa ham)!" : umumiy;
      };
      const x = await xona();
      if (!x) return xato("Xonani tanlang!");
      if (x.mehmon) return xato("Bu xona allaqachon band!");
      const toliq = `${ism} ${familiya}`;

      if (tana.tolov) {
        const r = await q(`UPDATE xonalar SET mehmon = ?2, egasi = ?1, tolandi = 1, tolov_vaqti = unixepoch(), kalit = ?4 WHERE raqam = ?3 AND mehmon = '' AND ${SONI} < 2 AND ${nomSoni(4)} < 2`,
          id, toliq, raqam, kalit).run();
        if (!r.meta.changes) return xato(await limitXabari("Ko'pi bilan 2 xona band qilish mumkin!"));
        await tolovYoz(raqam);
        await tarix(`Oldindan to'lov: ${toliq}, xona ${raqam}, ${pulM(x.narx)} so'm`);
        adminlarga(`✅ To'lov qilindi\nMehmon: ${toliq}\nXona: ${raqam}\nSumma: ${pulM(x.narx)} so'm`);
        return ok("To'lov qabul qilindi, xona band qilindi.");
      }

      const r = await q(`INSERT INTO sorovlar (tg_id, ism, familiya, raqam, kalit) SELECT ?1, ?2, ?3, ?4, ?5 WHERE ${SONI} < 2 AND ${nomSoni(5)} < 2 AND NOT EXISTS (SELECT 1 FROM sorovlar WHERE tg_id = ?1 AND raqam = ?4 AND holat = 'kutilmoqda')`,
        id, ism, familiya, raqam, kalit).run();
      if (!r.meta.changes) return xato(await limitXabari("Limit 2 xona yoki bu xonaga so'rov yuborgansiz!"));
      await tarix(`So'rov: ${toliq}, xona ${raqam}`);
      adminlarga(`📩 Yangi so'rov\nMehmon: ${toliq}\nXona: ${raqam}`);
      return ok("So'rov yuborildi.");
    }

    if (yol === "/api/tola") {
      // Kutilayotgan so'rov uchun to'lov: avtomatik qabul qilinadi
      if (tana.sorov) {
        const s = await q("SELECT * FROM sorovlar WHERE id = ? AND tg_id = ? AND holat = 'kutilmoqda'", Number(tana.sorov), id).first();
        if (!s) return xato("So'rov topilmadi!");
        const r = await q("UPDATE xonalar SET mehmon = ?, egasi = ?, tolandi = 1, tolov_vaqti = unixepoch(), kalit = ? WHERE raqam = ? AND mehmon = ''",
          `${s.ism} ${s.familiya}`, id, s.kalit || kalitYasa(s.ism, s.familiya), s.raqam).run();
        if (!r.meta.changes) return xato("Bu xona allaqachon band!");
        await tolovYoz(s.raqam);
        await q("UPDATE sorovlar SET holat = 'qabul qilindi' WHERE id = ?", s.id).run();
        await tarix(`To'lov, so'rov avtomatik qabul qilindi: ${s.ism} ${s.familiya}, xona ${s.raqam}`);
        const narx = (await q("SELECT narx FROM xonalar WHERE raqam = ?", s.raqam).first())?.narx || 0;
        adminlarga(`✅ To'lov qilindi\nMehmon: ${s.ism} ${s.familiya}\nXona: ${s.raqam}\nSumma: ${pulM(narx)} so'm`);
        return ok("To'lov qabul qilindi, xona band qilindi.");
      }
      const r = await q("UPDATE xonalar SET tolandi = 1, tolov_vaqti = unixepoch() WHERE raqam = ?1 AND mehmon <> '' AND tolandi = 0 AND (egasi = ?2 OR ?3 = 1)",
        raqam, id, xodim ? 1 : 0).run();
      if (!r.meta.changes) return xato("To'lanadigan xona topilmadi!");
      await tolovYoz(raqam);
      await tarix(`To'lov: xona ${raqam}`);
      return ok("To'lov qabul qilindi.");
    }

    if (yol === "/api/bekor") {
      if (tana.sorov) {
        const s = await q("UPDATE sorovlar SET holat = 'bekor qilindi' WHERE id = ? AND tg_id = ? AND holat = 'kutilmoqda' RETURNING raqam",
          Number(tana.sorov), id).first();
        if (!s) return xato("So'rov topilmadi!");
        await tarix(`Mehmon so'rovni bekor qildi: xona ${s.raqam}`);
        return ok("So'rov bekor qilindi.");
      }
      const x = await q("SELECT * FROM xonalar WHERE raqam = ? AND egasi = ?", raqam, id).first();
      if (!x) return xato("Xona topilmadi!");
      // Qaytarish: 2 soatgacha 90%, 6 soatgacha 80%, keyin 70%
      const soat = (Date.now() / 1000 - x.tolov_vaqti) / 3600;
      const qaytim = qaytimSummasi(x.narx, x.tolandi, soat);
      const r = await q("UPDATE xonalar SET mehmon = '', egasi = '', tolandi = 0 WHERE raqam = ? AND egasi = ? AND tolandi = ?",
        raqam, id, x.tolandi).run();
      if (!r.meta.changes) return xato("Qayta urinib ko'ring!");
      if (qaytim > 0) await qaytimYoz(raqam, qaytim);
      const matn = `Bron bekor qilindi: xona ${raqam}, qaytariladi: ${pulM(qaytim)} so'm`;
      await tarix(`${x.mehmon}. ${matn}`);
      adminlarga(`❌ Bron bekor qilindi\nMehmon: ${x.mehmon}\nXona: ${raqam}\n${x.tolandi ? `Qaytariladi: ${pulM(qaytim)} so'm` : "To'lov qilinmagan edi"}`);
      await boshadi(raqam);
      return ok(matn);
    }

    // Band xona bo'shaganda xabar olish (yoki bekor qilish)
    if (yol === "/api/kut") {
      const x = await xona();
      if (!x) return xato("Bunday xona yo'q!");
      if (!x.mehmon) return xato("Bu xona bo'sh, hozir band qilishingiz mumkin!");
      if (x.egasi === id) return xato("Bu sizning xonangiz!");
      await q("INSERT OR IGNORE INTO kutish (tg_id, raqam) VALUES (?, ?)", id, raqam).run();
      return ok("Xona bo'shaganda sizga xabar beramiz.");
    }
    if (yol === "/api/kutma") {
      await q("DELETE FROM kutish WHERE tg_id = ? AND raqam = ?", id, raqam).run();
      return ok("Xabar kutish bekor qilindi.");
    }

    if (!xodim) return xato("Faqat xodimlar uchun!", 403);

    if (yol === "/api/javob") {
      const s = await q("SELECT * FROM sorovlar WHERE id = ? AND holat = 'kutilmoqda'", Number(tana.id) || 0).first();
      if (!s) return xato("So'rov allaqachon ko'rib chiqilgan!");
      if (tana.qabul) {
        const r = await q("UPDATE xonalar SET mehmon = ?, egasi = ?, tolandi = 0, kalit = ? WHERE raqam = ? AND mehmon = ''",
          `${s.ism} ${s.familiya}`, s.tg_id, s.kalit || kalitYasa(s.ism, s.familiya), s.raqam).run();
        if (!r.meta.changes) return xato("Bu xona allaqachon band!");
      }
      const holat = tana.qabul ? "qabul qilindi" : "rad etildi";
      await q("UPDATE sorovlar SET holat = ? WHERE id = ?", holat, s.id).run();
      await tarix(`So'rov ${holat}: ${s.ism} ${s.familiya}, xona ${s.raqam}`);
      ctx.waitUntil(xabarYubor(env, s.tg_id, `${tana.qabul ? "✅" : "❌"} So'rovingiz ${holat}\nXona: ${s.raqam}`));
      return ok("So'rov " + holat + ".");
    }

    // Tarix yozuvlarini tozalash. Daromad daftari (tolovlar) o'chirilmaydi.
    if (yol === "/api/tarixTozala") {
      await q("DELETE FROM tarix").run();
      return ok("Tarix tozalandi.");
    }

    // ---- Xonalarni boshqarish ----
    const narxYaroqli = (n) => Number.isInteger(n) && n >= 1000 && n <= 100000000;
    const NARX_XATO = "Narx 1 000 dan 100 000 000 gacha butun son bo'lishi kerak.";
    if (yol === "/api/xonaQosh") {
      const narx = Number(tana.narx);
      if (!Number.isInteger(raqam) || raqam < 100 || raqam > 999) return xato("Xona raqami 100 dan 999 gacha bo'lishi kerak.");
      if (!narxYaroqli(narx)) return xato(NARX_XATO);
      const r = await q("INSERT OR IGNORE INTO xonalar (raqam, narx) VALUES (?, ?)", raqam, narx).run();
      if (!r.meta.changes) return xato("Bunday raqamli xona bor!");
      await tarix(`Xona qo'shildi: ${raqam}, ${pulM(narx)} so'm`);
      return ok("Xona qo'shildi.");
    }

    const x = await xona();
    if (!x) return xato("Bunday xona yo'q!");

    if (yol === "/api/narx") {
      const narx = Number(tana.narx);
      if (!narxYaroqli(narx)) return xato(NARX_XATO);
      const r = await q("UPDATE xonalar SET narx = ? WHERE raqam = ? AND mehmon = ''", narx, raqam).run();
      if (!r.meta.changes) return xato("Band xonaning narxini o'zgartirib bo'lmaydi!");
      await tarix(`Narx o'zgardi: xona ${raqam}, ${pulM(x.narx)} → ${pulM(narx)} so'm`);
      return ok("Narx saqlandi.");
    }

    if (yol === "/api/xonaOchir") {
      const r = await q("DELETE FROM xonalar WHERE raqam = ? AND mehmon = ''", raqam).run();
      if (!r.meta.changes) return xato("Band xonani o'chirib bo'lmaydi!");
      // Shu xonaga kutilayotgan so'rovlar rad etiladi, obunalar o'chiriladi
      const kutilgan = (await q("SELECT tg_id FROM sorovlar WHERE raqam = ? AND holat = 'kutilmoqda'", raqam).all()).results;
      await q("UPDATE sorovlar SET holat = 'rad etildi' WHERE raqam = ? AND holat = 'kutilmoqda'", raqam).run();
      await q("DELETE FROM kutish WHERE raqam = ?", raqam).run();
      for (const s of kutilgan) ctx.waitUntil(xabarYubor(env, s.tg_id, `❌ So'rovingiz rad etildi\nXona ${raqam} endi mavjud emas.`));
      await tarix(`Xona o'chirildi: ${raqam}`);
      return ok("Xona o'chirildi.");
    }

    if (yol === "/api/band") {
      const ism = String(tana.ism || "").trim().replace(/\s+/g, " ").slice(0, 60);
      if (!ism) return xato("Bo'sh qiymat kiritib bo'lmaydi!");
      if (!adminIsmYaroqli(ism)) return nomXato();
      const bo = ism.indexOf(" ");
      const kalit = bo < 0 ? kichik(ism) : kalitYasa(ism.slice(0, bo), ism.slice(bo + 1));
      const r = await q("UPDATE xonalar SET mehmon = ?, egasi = '', tolandi = 0, kalit = ? WHERE raqam = ? AND mehmon = ''", ism, kalit, raqam).run();
      if (!r.meta.changes) return xato("Bu xona allaqachon band!");
      await tarix(`Admin band qildi: ${ism}, xona ${raqam}`);
      return ok("Xona band qilindi.");
    }

    if (yol === "/api/bosh") {
      const r = await q("UPDATE xonalar SET mehmon = '', egasi = '', tolandi = 0 WHERE raqam = ? AND mehmon <> ''", raqam).run();
      if (!r.meta.changes) return xato("Bu xona zaten bo'sh!");
      await tarix(`Bo'shatildi: ${x.mehmon}, xona ${raqam}`);
      await boshadi(raqam);
      return ok("Xona bo'shatildi.");
    }

    return xato("Topilmadi", 404);
  },
};