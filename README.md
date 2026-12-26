# Shinobi Hades: Dalga Ülkesi (Faz 1)

Hades 1 ve Hades 2 mekaniklerinden ilham alan, hızlı tempolu 2.5D izometrik **Naruto** temalı roguelike aksiyon oyunu.

## Hemen Oyna (Kurulumsuz)

Hiçbir program kurmadan oynamak için depoyu ZIP olarak indirip açın ve şu dosyaya çift tıklayın:

- **`play/shinobi_hades_phase1.html`** — Tüm 7 anime portresi, arayüz ve Web Audio ses efektleri tek dosya içinde gömülüdür (sıfır harici CDN bağımlılığı).

## Geliştirici Kurulumu (Vite + TypeScript)

```bash
npm install
npm run dev
```

Tek dosya HTML paketi (`dist/index.html`) derlemek için:

```bash
npm run build
```

## Faz 1 İçeriği

- **2 Silah + Ω (Omega) Teknikleri:**
  - **İkiz Kunai & Fuma Shuriken** (Basılı Ω: *Rasengan Patlaması* / *3'lü Dev Fuma Fırtınası*)
  - **Çakra Katana** (Basılı Ω: *Hilal Çakra Kesiği* / *Üçlü Iaido Nova*)
- **35 Element Nimeti (5 Usta):**
  - **Katon** (Itachi Uchiha) — Yanık
  - **Raiton** (Kakashi Hatake) — Zincir Şimşek & Şok
  - **Futon** (Minato Namikaze) — Kritik & İşaret
  - **Suiton** (Tobirama Senju) — Geri İtme & Sırılsıklam
  - **Doton** (Gaara) — Saptırma & Kum Kalkanı
- **Elemental Çöküş:** Düşmanda 2 farklı element etkisi biriktiğinde **+%40–%55 bonus hasar**.
- **6 İkili Kekkei Genkai (Duo):** Hyōton (Buz), Yōton (Lav), Ranton (Fırtına Lazeri), Shakuton (Kavuran Küreler), Mokuton (Tahta Kökler), Jiton (Yıldırım Kesiği).
- **12 Yasak Parşömen** (her silah için 6 mekanik değiştirici yükseltme) ve **Çakra Ağı** kalıcı üs geliştirmeleri (`localStorage`).
- **9 Odalık Dalga Ülkesi Koşusu:**
  - **Konoha Eğitim Üssü** → Oda 5: **Haku (Buz Aynaları ara boss)** → Oda 8: **Ichiraku Ramen Dükkanı** → Oda 9: **Zabuza Momochi (3 fazlı boss)**.

## Kontroller

| Tuş | İşlev |
| :--- | :--- |
| `WASD` / Oklar | İzometrik hareket |
| **Sol Tık** (Basılı tut `0.42sn`) | 3'lü Saldırı kombosu / **Ω Saldırı** |
| **Sağ Tık** (Basılı tut `0.42sn`) | Özel saldırı / **Ω Özel** |
| `Space` | Shunshin Dash / Dash-Strike / Kawarimi |
| `Q` | Mühür (Cast) fırlat |
| `F` | Çağrı / Ultimate (%50 veya %100 dolunca) |
| `E` | Etkileşim (kapılar, ödüller, üs istasyonları) |
| `Tab` / `B` | Aktif Build Özeti |
| `M` | Ses aç/kapat |
