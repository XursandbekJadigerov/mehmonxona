#include <iostream>
#include <string>
#include <stdexcept>
#include <cstdlib>
using namespace std;

const int XONALAR_SONI = 8;

struct Xona {
    int raqam;
    int narx;
    string mehmon;      // bo'sh qator = xona bo'sh
};

// ---- Kiritish: har doim satr o'qiladi, so'ng tekshiriladi ----
string matnOqish(const string& savol) {
    cout << savol << endl;
    string s;
    if (!getline(cin, s)) {
        cout << "Kiritish tugadi. Xayr!" << endl;
        exit(0);
    }
    // bosh va oxiridagi ortiqcha bo'shliqlarni olib tashlaymiz
    size_t a = s.find_first_not_of(" \t\r");
    if (a == string::npos) throw invalid_argument("Bo'sh qiymat kiritib bo'lmaydi!");
    size_t b = s.find_last_not_of(" \t\r");
    return s.substr(a, b - a + 1);
}

int sonOqish(const string& savol) {
    string s = matnOqish(savol);
    size_t pos = 0;
    int n = 0;
    try {
        n = stoi(s, &pos);
    } catch (...) {
        throw invalid_argument("Son kiriting!");
    }
    if (pos != s.size()) throw invalid_argument("Son kiriting!");   // masalan: 12abc
    return n;
}

// Xona raqamini (101-108) massiv indeksiga (0-7) aylantiradi
int xonaTopish(int raqam) {
    if (raqam < 101 || raqam > 100 + XONALAR_SONI)
        throw out_of_range("Bunday xona yo'q!");
    return raqam - 101;
}

// ---- Mehmonxona amallari ----
void royxat(const Xona x[]) {
    for (int i = 0; i < XONALAR_SONI; i++) {
        cout << "Xona " << x[i].raqam << " | " << x[i].narx << " so'm/kecha | ";
        if (x[i].mehmon.empty())
            cout << "BO'SH" << endl;
        else
            cout << "Band: " << x[i].mehmon << endl;
    }
}

void band(Xona x[]) {
    int i = xonaTopish(sonOqish("Xona raqami:"));
    string ism = matnOqish("Mehmon ismi:");
    if (!x[i].mehmon.empty()) throw runtime_error("Bu xona allaqachon band!");
    x[i].mehmon = ism;
    cout << "Xona band qilindi." << endl;
}

void bosh(Xona x[]) {
    int i = xonaTopish(sonOqish("Xona raqami:"));
    if (x[i].mehmon.empty()) throw runtime_error("Bu xona zaten bo'sh!");
    x[i].mehmon = "";
    cout << "Xona bo'shatildi." << endl;
}

void daromad(const Xona x[]) {
    int bandSoni = 0;
    int jami = 0;
    for (int i = 0; i < XONALAR_SONI; i++) {
        if (!x[i].mehmon.empty()) {
            bandSoni++;
            jami += x[i].narx;
        }
    }
    cout << "Band xonalar: " << bandSoni << "/" << XONALAR_SONI << endl;
    cout << "Bir kecha daromadi: " << jami << " so'm" << endl;
}

int main() {
    Xona x[XONALAR_SONI];
    for (int i = 0; i < XONALAR_SONI; i++) {
        x[i].raqam = 101 + i;
        x[i].narx = (i < 4) ? 200000 : 350000;   // 101-104 va 105-108
    }

    int tanlov = -1;
    while (tanlov != 0) {
        try {
            cout << "\n--- MEHMONXONA ---\n"
                    "1. Xonalar ro'yxati\n"
                    "2. Band qilish\n"
                    "3. Bo'shatish\n"
                    "4. Bir kecha daromadi\n"
                    "0. Chiqish" << endl;
            tanlov = sonOqish("Tanlov:");
            switch (tanlov) {
                case 0: break;
                case 1: royxat(x); break;
                case 2: band(x); break;
                case 3: bosh(x); break;
                case 4: daromad(x); break;
                default: throw out_of_range("Son 0 dan 4 gacha bo'lishi kerak!");
            }
        } catch (exception& e) {
            cout << "Xato: " << e.what() << endl;
            tanlov = -1;        // xatodan keyin menyuga qaytamiz
        }
    }
    return 0;
}