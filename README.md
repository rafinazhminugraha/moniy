# Moniy

Kalkulator Tabungan

Web app satu halaman untuk menghitung berapa yang perlu ditabung tiap bulan agar mencapai target dana, berdasarkan imbal hasil tahunan dan jangka waktu investasi.

- Mode **Grafik** (pokok vs saldo, hover/tap untuk detail per tahun) dan **Tabel Data** per tahun.
- Target dana bisa digeser (skala logaritmik, 10 jt sampai 100 M) atau diketik langsung, contoh `24M`, `500jt`, `1,5M`, `1.5M`, `24.000.000` (minimal 100 rb).
- Pengaturan tersimpan di URL, jadi link bisa dibagikan, contoh `?target=24000000000&rate=6.2&years=20`.
- Responsif, mengikuti tema terang/gelap perangkat, tanpa dependency dan tanpa build step.

## Rumus

Setoran tetap `P` di akhir tiap bulan, bunga bulanan `r = imbal hasil tahunan / 12`, `n = tahun × 12`:

```
P = Target × r / ((1 + r)^n − 1)      (jika r = 0: P = Target / n)
```

`P` dibulatkan ke atas ke rupiah penuh, jadi nominal yang ditampilkan adalah yang benar-benar disetor dan saldo akhir tidak pernah di bawah target. Di tabel, `Total Tabungan + Akumulasi Hasil = Total Saldo` selalu pas sampai rupiah terakhir.

Belum memperhitungkan pajak, biaya, maupun inflasi. Hanya simulasi, bukan saran keuangan.

## Menjalankan lokal

Buka `index.html` langsung di browser. Tidak perlu install apa pun.

## Hosting

Di-host gratis lewat GitHub Pages dari branch `main` (root). Setiap push ke `main` otomatis memperbarui situs.
