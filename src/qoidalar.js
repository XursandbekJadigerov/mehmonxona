// Sof qoidalar: bazaga ham, Telegramga ham tegmaydi, shuning uchun ularni alohida sinab ko'rish oson.
// Server (src/index.js) shu yerdan import qiladi.

// Pulni qaytarish: [to'lovdan necha soatgacha, qaytariladigan ulush]
export const QAYTIM = [[2, 0.9], [6, 0.8], [Infinity, 0.7]];
export const pulM = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export const kichik = (s) => String(s).trim().toLowerCase().replace(/[ʻʼ‘’`´]/g, "'");
export const kalitYasa = (ism, familiya) => [kichik(ism), kichik(familiya)].sort().join(" ");
export const harfSoni = (s) => (s.match(/\p{L}/gu) || []).length;
// Faqat harf (va ' -) bo'lishi, kamida 3 ta harf
// Bir xil belgi ketma-ket 3 marta va undan ko'p kelsa (aaa, Aliii, 111) qabul qilinmaydi
export const takror = (s) => /(.)\1\1/iu.test(s);
// Har bir so'z bosh (katta) harf bilan boshlanishi shart: Aziz bo'ladi, aziz va aZiz bo'lmaydi
export const bosHarf = (s) => /^\p{Lu}/u.test(s);
export const nomYaroqli = (s) => /^[\p{L}'ʻʼ‘’`´-]+$/u.test(s) && harfSoni(s) >= 3 && !takror(s) && bosHarf(s);

// Ikki qatorni bir xil vaqtda solishtirish
export const teng = (a, b) => a.length === b.length && [...a].reduce((s, c, i) => s | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
// Login-parol uchun tasodifiy belgilar (o'xshash belgilarsiz: 0/o, 1/l/i)
export const ALIFBO = "abcdefghjkmnpqrstuvwxyz23456789";
export function tasodifiy(n, alifbo = ALIFBO) {
  const chegara = 256 - (256 % alifbo.length);
  let s = "";
  while (s.length < n)
    for (const b of crypto.getRandomValues(new Uint8Array(n * 2)))
      if (b < chegara && s.length < n) s += alifbo[b % alifbo.length];
  return s;
}
export const tozala = (s) => String(s || "").toLowerCase().replace(/[\s-]/g, "");

export const LOGIN_RE = /^[a-z0-9_]{4,20}$/;
export const ODDIY_PAROL = ["12345678", "123456789", "1234567890", "password1", "qwerty123", "parol123", "12341234", "abcd1234", "qwertyui1", "mehmonxona1"];
// Foydalanuvchi o'zi tanlagan parol uchun qoidalar (xato matni yoki null)
export function parolTekshir(p, login) {
  if (p.length < 8 || p.length > 64) return "Parol 8 tadan 64 tagacha belgidan iborat bo'lishi kerak.";
  if (/\s/.test(p)) return "Parolda bo'shliq bo'lmasligi kerak.";
  if (!/\p{L}/u.test(p) || !/\d/.test(p)) return "Parolda kamida bitta harf va bitta raqam bo'lishi kerak.";
  if (p.toLowerCase() === login) return "Parol loginga o'xshamasligi kerak.";
  if (ODDIY_PAROL.includes(p.toLowerCase()) || /(.)\1{3,}/u.test(p)) return "Bu parol juda oddiy. Boshqasini tanlang.";
  return null;
}

// Qaytariladigan ulush: to'lovdan o'tgan soatga qarab (2 soatgacha 90%, 6 soatgacha 80%, keyin 70%)
export const qaytimUlushi = (soat) => QAYTIM.find(([chegara]) => soat < chegara)[1];
// To'lanmagan bo'lsa 0, to'langan bo'lsa narxning mos ulushi
export const qaytimSummasi = (narx, tolandi, soat) => (!tolandi ? 0 : narx * qaytimUlushi(soat));

// Mehmon: ism ham, familiya ham yaroqli va ikkalasi bir xil emas (Aziz Aziz rad etiladi)
export const juftYaroqli = (ism, familiya) =>
  nomYaroqli(ism) && nomYaroqli(familiya) && kichik(ism) !== kichik(familiya);

// Admin bitta qatorga "Ism Familiya" yozadi: har bir so'z bosh harfli, kamida 3 harf, takror yo'q, ikki so'z bir xil emas
export function adminIsmYaroqli(ism) {
  const sozlar = ism.split(" ");
  return !(harfSoni(ism) < 3 || takror(ism) || !sozlar.every(bosHarf) ||
    (sozlar.length === 2 && kichik(sozlar[0]) === kichik(sozlar[1])));
}
