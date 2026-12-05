# SafeBite — Demo UI Mobile

Web demo 1 halaman bergaya aplikasi HP untuk mengecek potensi alergen dari foto makanan.

## Alur demo

1. Buka halaman — langsung masuk layar **Scan**.
2. Tap tombol kamera (atau **Galeri** / **Contoh**).
3. Foto dianalisis (simulasi ±2,5 detik).
4. Hasil muncul sebagai **bottom sheet**: skor aman, alergen, bahan, dan tombol scan lagi.
5. Tap ikon perisai di kanan atas untuk memilih **alergi saya** — alergen pilihanmu akan ditandai di hasil.

> **Mode demo:** hasil analisis masih contoh (belum AI sungguhan). Data alergi disimpan di `localStorage` perangkat.

## Menjalankan

Langsung buka `index.html`, atau jalankan server lokal:

```bash
python3 -m http.server 8765
# buka http://127.0.0.1:8765
```

Untuk mencoba di HP dalam satu jaringan Wi-Fi:

```bash
ipconfig getifaddr en0   # contoh: 192.168.1.10
# buka http://192.168.1.10:8765 di HP
```

PWA (Add to Home Screen) membutuhkan HTTPS atau `localhost`. Paling mudah: deploy ke GitHub Pages / Netlify, lalu buka link-nya di HP.

## Tema

Warna mengikuti identitas SafeBite: **putih + kuning** (`#f0c64a`, aksen oranye `#ee8508`). Warna status tetap hijau/merah/kuning-gelap agar arti "aman / bahaya / waspada" tidak kabur. Logo asli ada di `logo.png` dan dipakai di header layar Scan.

## File

| File | Isi |
|---|---|
| `index.html` | 3 layar: scan, overlay analisis, bottom sheet hasil + sheet alergi |
| `style.css` | Tampilan mobile-first, frame HP di desktop, animasi |
| `app.js` | Alur foto, data demo, profil alergi, render hasil |
| `assets/` | Ilustrasi contoh makanan (SVG lokal) |
| `logo.png` | Logo SafeBite (header) |
| `manifest.webmanifest` | Metadata PWA |
| `icon.svg`, `icon-192.png`, `icon-512.png` | Ikon aplikasi |

## Menyambung ke API sungguhan

Di `app.js`:

```js
const API_ENDPOINT = "https://api-kamu.com/analyze";
```

API menerima `POST multipart/form-data` dengan field `image`, lalu membalas JSON:

```json
{
  "dish": "Nasi Goreng Seafood",
  "confidence": 93,
  "score": 32,
  "summary": "Nasi goreng dengan udang dan telur.",
  "allergens": [
    { "name": "Seafood", "level": "Tinggi", "emoji": "🦐", "note": "Potongan udang terlihat." }
  ],
  "ingredients": ["nasi", "udang", "telur"]
}
```

`level`: `Tinggi` | `Sedang` | `Rendah`. `score`: 0–100 (tinggi = aman).
