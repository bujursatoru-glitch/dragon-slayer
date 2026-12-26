# DRAGON-SLAYER

Pixel anime action RPG untuk HP dan komputer, berjalan langsung di browser.

Dibuat dan dikembangkan oleh **Muhammad Samsuri al aziz**.

Main: <https://bujursatoru-glitch.github.io/dragon-slayer/>

## Isi folder

| Lokasi | Isi |
|---|---|
| `index.html` | Halaman game: kerangka, CSS, teks bahasa, dan urutan pemuatan `js/` |
| `js/` | Kode game, `01-art.js` sampai `35-polish.js`. **Urutannya penting**: file bernomor besar membungkus fungsi di file sebelumnya |
| `assets/` | Gambar cerita, potret, dan sampul |
| `service-worker.js` | Menyimpan game di HP supaya cepat dibuka dan bisa dimainkan offline |
| `firestore.rules`, `database.rules.json` | Aturan keamanan Firebase |
| `tests/` | Tes aturan keamanan (memakai Firebase Emulator, tidak menyentuh data asli) |
| `functions/` | Kode Cloud Functions. Tidak dipakai di paket gratis (Spark) |
| `legacy/` | Sumber lama, disimpan sebagai arsip. Tidak dimuat oleh game |
| `tools/stamp.mjs` | Memperbarui nomor versi setiap file |

## Setelah mengubah file

Setiap kali `js/`, `assets/`, atau `index.html` berubah, jalankan:

```
node tools/stamp.mjs
```

Tanpa langkah ini HP pemain bisa tetap memakai file lama dari penyimpanan.
`node tools/stamp.mjs --check` hanya memeriksa, tanpa mengubah.

## Mencoba di komputer sendiri

Buka lewat server lokal, bukan dengan klik dua kali pada `index.html`:

```
python3 -m http.server 8000
```

Lalu buka <http://localhost:8000/>.

## Tes dan pemasangan aturan Firebase

```
npm install
npm test
npm run deploy:rules
```

`npm test` membutuhkan Java untuk emulator. `deploy:rules` memasang aturan ke proyek asli dan
membutuhkan login pemilik (`npx firebase login`). Push ke GitHub **tidak** memasang aturan.

## Membungkus menjadi APK

Kode dan gambar sekarang berada di luar `index.html`. APK yang membawa file game sendiri harus
menyertakan `index.html`, `js/`, `assets/`, `manifest.json`, dan ikon. APK yang hanya membuka
alamat GitHub Pages tidak perlu diubah.

## Keamanan

- `FIREBASE_CONFIG` di dalam kode adalah konfigurasi publik, bukan rahasia. Perlindungannya ada di aturan Firebase.
- Jangan pernah menaruh service account, private key, atau kata sandi di repository ini.
- Save game disimpan di HP dan di akun pemain. Tanpa server, isinya tidak bisa dijamin bebas dari kecurangan.
