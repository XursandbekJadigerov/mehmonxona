import { describe, it, expect } from "vitest";
import {
	kichik, kalitYasa, nomYaroqli, juftYaroqli, adminIsmYaroqli,
	qaytimUlushi, qaytimSummasi, pulM,
	parolTekshir, LOGIN_RE, tozala, teng, tasodifiy,
} from "../src/qoidalar.js";

describe("Ism va familiya qoidalari", () => {
	it("to'g'ri ismlarni qabul qiladi", () => {
		for (const s of ["Aziz", "Dilnoza", "Oʻtkir", "O'tkir", "Abdu-Salom", "Азиз"]) expect(nomYaroqli(s)).toBe(true);
	});
	it("bosh harf katta bo'lishi shart", () => {
		for (const s of ["aziz", "aZiz", "dilnoza"]) expect(nomYaroqli(s)).toBe(false);
	});
	it("kamida 3 ta harf kerak", () => {
		for (const s of ["Al", "A", "", "-", "Al-"]) expect(nomYaroqli(s)).toBe(false);
	});
	it("bir xil harf ketma-ket 3 marta kelsa rad etadi (katta-kichik harfdan qat'i nazar)", () => {
		for (const s of ["Aaaz", "Aliii", "AaAz", "Bobbb"]) expect(nomYaroqli(s)).toBe(false);
	});
	it("raqam va bo'shliqli yozuvni rad etadi", () => {
		for (const s of ["Aziz1", "Az iz", "Aziz!", "123"]) expect(nomYaroqli(s)).toBe(false);
	});
});

describe("Ism va familiya juftligi", () => {
	it("har xil to'g'ri ism va familiyani qabul qiladi", () => {
		expect(juftYaroqli("Aziz", "Valiyev")).toBe(true);
		expect(juftYaroqli("Oʻtkir", "Karimov")).toBe(true);
	});
	it("ism va familiya bir xil bo'lsa rad etadi", () => {
		expect(juftYaroqli("Aziz", "Aziz")).toBe(false);
	});
	it("bir xil bo'lishini katta-kichik harf va apostrof turidan qat'i nazar topadi", () => {
		expect(juftYaroqli("AZIZ", "Aziz")).toBe(false);
		expect(juftYaroqli("Oʻtkir", "O'tkir")).toBe(false);
	});
	it("biri noto'g'ri bo'lsa rad etadi", () => {
		expect(juftYaroqli("aziz", "Valiyev")).toBe(false);
		expect(juftYaroqli("Aziz", "valiyev")).toBe(false);
		expect(juftYaroqli("Aziz", "Valiyev1")).toBe(false);
	});
});

describe("Admin kiritadigan to'liq ism", () => {
	it("to'g'ri yozuvlarni qabul qiladi", () => {
		for (const s of ["Ali Valiyev", "Karim Karimov", "Ali", "Ali Aziz Valiyev"]) expect(adminIsmYaroqli(s)).toBe(true);
	});
	it("bosh harfsiz, bir xil yoki takrorli yozuvni rad etadi", () => {
		for (const s of ["ali valiyev", "Ali valiyev", "Aziz Aziz", "aziz AZIZ", "Aaa Valiyev", "Al"]) expect(adminIsmYaroqli(s)).toBe(false);
	});
});

describe("Ism kaliti (2 xona limiti uchun)", () => {
	it("ism va familiyaning o'rni almashsa ham bir xil kalit beradi", () => {
		expect(kalitYasa("Aziz", "Valiyev")).toBe("aziz valiyev");
		expect(kalitYasa("Valiyev", "Aziz")).toBe(kalitYasa("Aziz", "Valiyev"));
	});
	it("katta-kichik harf va apostrof turi kalitga ta'sir qilmaydi", () => {
		expect(kalitYasa("AZIZ", " valiyev ")).toBe("aziz valiyev");
		expect(kalitYasa("Oʻtkir", "Karimov")).toBe("karimov o'tkir");
		expect(kichik(" Oʻ ")).toBe("o'");
	});
	it("har xil odamlarning kaliti har xil", () => {
		expect(kalitYasa("Aziz", "Valiyev")).not.toBe(kalitYasa("Aziz", "Karimov"));
	});
});

describe("Pulni qaytarish", () => {
	it("2 soatgacha 90%, 6 soatgacha 80%, keyin 70%", () => {
		expect(qaytimUlushi(0)).toBe(0.9);
		expect(qaytimUlushi(1.99)).toBe(0.9);
		expect(qaytimUlushi(2)).toBe(0.8);
		expect(qaytimUlushi(5.99)).toBe(0.8);
		expect(qaytimUlushi(6)).toBe(0.7);
		expect(qaytimUlushi(1000)).toBe(0.7);
	});
	it("xona narxidan summani hisoblaydi", () => {
		expect(Math.round(qaytimSummasi(200000, 1, 0.5))).toBe(180000);
		expect(Math.round(qaytimSummasi(350000, 1, 3))).toBe(280000);
		expect(Math.round(qaytimSummasi(200000, 1, 10))).toBe(140000);
	});
	it("to'lanmagan bron uchun pul qaytarilmaydi", () => {
		expect(qaytimSummasi(200000, 0, 1)).toBe(0);
	});
});

describe("Summani bo'shliq bilan yozish", () => {
	it("minglik guruhlarni ajratadi", () => {
		expect(pulM(0)).toBe("0");
		expect(pulM(999)).toBe("999");
		expect(pulM(200000)).toBe("200 000");
		expect(pulM(1234567)).toBe("1 234 567");
		expect(pulM(180000.4)).toBe("180 000");
	});
});

describe("Parol qoidalari", () => {
	it("yaxshi parolni qabul qiladi", () => {
		expect(parolTekshir("Yaxshi1234", "abcd")).toBeNull();
	});
	it("uzunlikni tekshiradi (8 dan 64 gacha)", () => {
		expect(parolTekshir("qisqa1", "abcd")).toMatch(/8 tadan 64/);
		expect(parolTekshir("a1" + "x".repeat(63), "abcd")).toMatch(/8 tadan 64/);
		expect(parolTekshir("a1" + "xy".repeat(31), "abcd")).toBeNull();
	});
	it("bo'shliqni rad etadi", () => {
		expect(parolTekshir("bor bosh1", "abcd")).toMatch(/bo'shliq/);
	});
	it("harf va raqam ikkalasi ham kerak", () => {
		expect(parolTekshir("abcdefgh", "abcd")).toMatch(/harf va bitta raqam/);
		expect(parolTekshir("12345678", "abcd")).toMatch(/harf va bitta raqam/);
	});
	it("parol login bilan bir xil bo'lmasligi kerak", () => {
		expect(parolTekshir("yangilogin1", "yangilogin1")).toMatch(/loginga o'xshamasligi/);
	});
	it("oddiy va takrorli parollarni rad etadi", () => {
		for (const p of ["password1", "Password1", "qwerty123", "mehmonxona1", "aaaa1234x"])
			expect(parolTekshir(p, "abcd")).toMatch(/juda oddiy/);
	});
});

describe("Login va parolni tozalash", () => {
	it("login 4–20 ta kichik harf, raqam yoki _", () => {
		for (const s of ["abcd", "yangi_login", "a1_b2", "a".repeat(20)]) expect(LOGIN_RE.test(s)).toBe(true);
		for (const s of ["abc", "a".repeat(21), "Abcd", "ab cd", "ab-cd", ""]) expect(LOGIN_RE.test(s)).toBe(false);
	});
	it("tasodifiy parol kiritilganda katta-kichik harf, bo'shliq va tire hisobga olinmaydi", () => {
		expect(tozala("AbCd-12 3 4")).toBe("abcd1234");
		expect(tozala(undefined)).toBe("");
		expect(tozala(null)).toBe("");
	});
	it("teng() qatorlarni to'g'ri solishtiradi", () => {
		expect(teng("abc", "abc")).toBe(true);
		expect(teng("abc", "abd")).toBe(false);
		expect(teng("abc", "abcd")).toBe(false);
		expect(teng("", "")).toBe(true);
	});
});

describe("Tasodifiy belgilar", () => {
	it("so'ralgan uzunlikda beradi", () => {
		expect(tasodifiy(12)).toHaveLength(12);
		expect(tasodifiy(5, "0123456789")).toMatch(/^\d{5}$/);
	});
	it("o'xshash belgilar (0, 1, i, l, o) ishlatilmaydi", () => {
		for (let i = 0; i < 300; i++) expect(tasodifiy(12)).toMatch(/^[a-hj-km-np-z2-9]{12}$/);
	});
	it("har safar har xil qiymat beradi", () => {
		expect(tasodifiy(16)).not.toBe(tasodifiy(16));
	});
});
