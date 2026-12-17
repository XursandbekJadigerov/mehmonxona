# Mehmonxona boshqaruvi

Dasturlash 1 fani bo'yicha kurs ishi. Loyiha uch qismdan iborat:

1. **C++ konsol dasturi** (`main.cpp`): kurs ishining asosiy qismi.
2. **Telegram mini-ilova va bot**: Cloudflare Workers + D1.
3. **Android ilova**: saytni WebView orqali ochadi.

**Muallif:** Jadigerov Xursandbek

> **Diqqat:** to'lov **simulyatsiya** qilingan. Haqiqiy pul o'tkazilmaydi va karta ma'lumotlari talab qilinmaydi.

## Xonalar

| Xonalar | Narx (bir kecha) |
|---|---|
| 101–104 | 200 000 so'm |
| 105–108 | 350 000 so'm |

## 1. C++ dasturi

Menyu:

1. Xonalar ro'yxati
2. Band qilish
3. Bo'shatish
4. Bir kecha daromadi
0. Chiqish

Ishlatilgan mavzular: `struct` va massiv, funksiyalar, `const` havola va parametrlar, satrlar bilan ishlash, istisnolar (`throw` / `try` / `catch`).

Xatolar ushlanadi: bo'sh qiymat, son o'rniga matn (masalan `12abc`), mavjud bo'lmagan xona, band xonani qayta band qilish, bo'sh xonani bo'shatish. Xatodan keyin dastur menyuga qaytadi.

Ishga tushirish:

```bash
g++ -std=c++17 main.cpp -o mehmonxona
./mehmonxona
```

Ma'lumotlar xotirada saqlanadi, dastur yopilganda o'chadi. Topshiriqdagi 6 ta test o'tgan.

## 2. Telegram mini-ilova va bot

Sayt: https://mehmonxona.mehmonxona.workers.dev

### Imkoniyatlar

- Kirish Telegram botdan olingan login va parol orqali.
- Mehmon xonalarni ko'rib, tanlab, band qilish so'rovini yuboradi.
- Admin so'rovni qabul qiladi yoki rad etadi.
- Tarix bo'limi (Telegram ID faqat adminga ko'rinadi).
- Namunaviy to'lov: hozir yoki keyinroq.
- Admin xona qo'shadi, o'chiradi va narxini o'zgartiradi.

### Qoidalar

- Bir ism-familiya bilan ko'pi bilan 2 ta xona (ism va familiya o'rni almashsa ham).
- Ism va familiya kamida 3 harfdan iborat, bosh harf bilan boshlanadi va bir-biriga teng bo'lmaydi.
- Bitta belgi ketma-ket 3 marta takrorlanmaydi.
- Bekor qilishda qaytariladi: 2 soatgacha 90%, 6 soatgacha 80%, keyin 70%.
- Xona 24 soatdan keyin avtomatik bo'shaydi.

### Tuzilishi

```
src/index.js       server (Worker) kodi
src/qoidalar.js    ism, parol va qaytarish qoidalari
public/            mini-ilova sahifasi va rasmlar
test/              avtomatik testlar (vitest)
migrations/        baza migratsiyalari
schema.sql         bazaning to'liq sxemasi
```

Baza jadvallari: `xonalar`, `sorovlar`, `tarix`, `tolovlar`, `kutish`, `hisoblar`.

### O'rnatish

Kerak bo'ladi: Node.js, Cloudflare hisobi va [@BotFather](https://t.me/BotFather) orqali yaratilgan bot.

```bash
npm install
npx wrangler login
npx wrangler d1 create mehmonxona-db
```

Buyruq bergan `database_id` qiymatini `wrangler.jsonc` ga yozing. Keyin:

```bash
npx wrangler d1 migrations apply mehmonxona-db --remote
npx wrangler secret put BOT_TOKEN
npx wrangler secret put WEBHOOK_SECRET
npx wrangler secret put ADMIN_IDS
npx wrangler deploy
```

`WEBHOOK_SECRET` da faqat harf, raqam, `_` va `-` bo'lishi mumkin (masalan, `openssl rand -hex 24`).

Webhookni ulash (`<...>` o'rniga o'z qiymatlaringizni yozing):

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d "url=https://<worker-manzili>/api/webhook" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

Lokal ishga tushirish uchun `.dev.vars.example` faylidan `.dev.vars` nusxasini yarating. `.dev.vars` faylini repoga qo'shmang.

### Testlar

```bash
npm test
```

## 3. Android ilova

Kotlin (Compose shablonli loyiha). Sayt WebView ichida ochiladi:

- kirish holati (`localStorage`) saqlanadi;
- `t.me` havolalari Telegram'da ochiladi;
- klaviatura kiritish maydonlarini yopmaydi;
- "Orqaga" tugmasi oldingi bo'limga qaytaradi, holat saqlanadi;
- internet bo'lmasa "Internet yo'q" sahifasi va "Qayta urinish" tugmasi chiqadi.

Ishga tushirish: loyihani Android Studio'da oching va emulyator yoki telefonda **Run** tugmasini bosing. Internet aloqasi kerak.
