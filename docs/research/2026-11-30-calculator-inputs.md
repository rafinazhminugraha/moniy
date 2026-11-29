# Moniy: Riset Input Kalkulator Tabungan

Nov 30, 2026 · @Rafi Nazhmi

## Ringkasan

Tiga faktor menggeser setoran bulanan paling besar: inflasi (target dalam uang hari ini), setoran yang naik tiap tahun, dan biaya tahunan. Pajak berada di urutan berikutnya. Pada base case (Rp24 miliar, 6,2%, 20 tahun, hasil Moniy sekarang Rp50.724.055/bulan), inflasi 3% menaikkan setoran 80,6%, kenaikan setoran 5%/tahun menurunkannya 33,2%, biaya 1%/tahun menaikkannya 12,5%, dan pajak 20% menaikkannya 15,6%.

Rekomendasi utama:

- **Hipotesis pajak Anda benar untuk instrumen berbunga** (deposito, obligasi, SBN ritel, P2P): pajaknya persentase dari setiap pembayaran bunga, jadi satu input "Tax on returns (%)" dengan net = return × (1 − tax) sudah tepat, dan toggle per tahun vs per bulan tidak perlu. **Hipotesis itu salah untuk reksa dana, saham, emas, dan kripto**: reksa dana 0% di tingkat investor, sedangkan saham, emas, dan kripto dipajaki dari nilai transaksi, bukan dari return. Ini ditangani dengan preset instrumen plus satu biaya keluar sekali di akhir.
- **Preset instrumen lebih baik daripada persentase bebas**, karena tarifnya diatur undang-undang dan pengguna awam tidak tahu angkanya. Preset hanya mengisi pajak, tidak pernah mengisi return.
- **Jangan menghitung biaya dua kali.** Return historis reksa dana (dari NAB) sudah dipotong biaya manajer investasi, biaya kustodian, dan pajak di dalam fund. Input biaya hanya untuk biaya yang belum tercermin di return.
- **Tafsirkan return sebagai efektif tahunan (majemuk)**, bukan nominal/12. Ini cocok dengan data kinerja reksa dana dan sedikit konservatif untuk deposito/SBN (setoran +2,0% pada base case).
- **Gunakan simulasi bulan per bulan yang diselesaikan secara linear** (dua kali simulasi, tanpa iterasi). Hasilnya tepat untuk semua input dan semua edge case.
- Set input utama: 7 kontrol. Inflasi, pajak manual, biaya, biaya keluar, dan cara membaca return masuk Advanced.

Semua angka di dokumen ini dihitung dengan kode, bukan perkiraan. Tarif dan aturan per 30 November 2026; sumber dan tanggalnya ada di setiap bagian.

## 1. Faktor yang mengubah setoran bulanan

Base case: target Rp24.000.000.000, return 6,2%/tahun, 20 tahun (240 bulan), setoran akhir bulan, rumus Moniy sekarang (r = 6,2%/12). Hasil: **Rp50.724.055/bulan**. Setiap baris mengubah satu faktor saja; kolom dampak adalah selisih terhadap base case.

| Faktor | Apa itu | Setoran baru (Rp/bulan) | Dampak | Verdict | Alasan |
| --- | --- | --- | --- | --- | --- |
| Inflasi, target dalam uang hari ini | Target Rp24 miliar hari ini setara Rp43,35 miliar pada tahun ke-20 (inflasi 3%) | 91.613.284 (3%); 83.117.269 (2,5%) | +80,6%; +63,9% | Input utama (toggle), angka inflasi di Advanced | Faktor terbesar. Orang menyebut target dalam harga sekarang. |
| Setoran naik tiap tahun | Setoran naik g% setiap 12 bulan, mengikuti gaji | 33.880.801 (5%); 40.089.370 (3%) | −33,2%; −21,0% | Input utama | Dampak besar dan mudah dipahami. Hasil yang ditampilkan menjadi setoran bulan pertama. |
| Biaya tahunan (% saldo) | Biaya yang belum tercermin di return, misalnya fee platform | 53.815.706 (0,5%); 57.052.973 (1%); 60.439.065 (1,5%); 67.669.476 (2,5%) | +6,1%; +12,5%; +19,2%; +33,4% | Advanced | Besar, tetapi sering sudah ada di return reksa dana. Jika dijadikan input utama, banyak pengguna akan menghitungnya dua kali. |
| Pajak atas return | Pajak final atas bunga/kupon | 58.659.534 (20%, deposito); 54.579.245 (10%, obligasi) | +15,6%; +7,6% | Input utama lewat preset instrumen | Diatur hukum, jadi preset bisa mengisinya dengan benar. |
| Saldo awal | Uang yang sudah ditabung | 43.443.886 (Rp1 miliar); 47.083.970 (Rp500 juta) | −14,4%; −7,2% | Input utama | Sangat umum, mengubah hasil secara nyata. |
| Nominal vs efektif | 6,2% dibaca efektif: r bulanan = 1,062^(1/12) − 1 = 0,5025%, bukan 0,5167% | 51.756.050 | +2,0% | Asumsi tetap: efektif. Toggle di Advanced | Kinerja reksa dana adalah angka majemuk (efektif). Untuk deposito/SBN hasilnya sedikit konservatif. |
| Waktu setoran | Awal bulan vs akhir bulan | 50.463.327 (awal bulan) | −0,5% | Asumsi tetap: akhir bulan | Selisih kecil. Akhir bulan konservatif: pengguna yang menyetor di awal bulan sedikit melampaui target, tidak pernah kurang. |
| Biaya keluar sekali (pajak atas nilai jual) | 0,1% nilai jual saham; 0,25% nilai jual emas > Rp10 juta | 50.774.829 (0,1%); 50.851.183 (0,25%) | +0,1%; +0,3% | Diisi otomatis oleh preset, bisa diubah di Advanced | Kecil, tetapi membuat jawaban benar-benar final tanpa menambah beban pengguna. |
| Pajak dipotong bulanan vs tahunan | Contoh pajak 20%: dipotong tiap bulan vs sekali setahun | 58.659.534 vs 58.471.783 | −0,3% | Tinggalkan (pakai bulanan) | Bunga deposito dan kupon SBN dipotong saat dibayar, umumnya bulanan. Toggle hanya membingungkan. |
| Zakat maal (opsional, personal) | 2,5% per tahun dari harta di atas nisab 85 g emas setelah haul ([BAZNAS](https://baznas.go.id/zakatemas), diakses 30 Nov 2026) | 67.669.476 jika dibayar dari dana ini | +33,4% | Tidak ada kontrol khusus; sebut di helper biaya | Dampaknya sama dengan biaya 2,5% saldo. Hanya relevan bagi sebagian pengguna, jadi cukup disebut di helper text. |
| Pembulatan | Hasil dibulatkan ke atas ke rupiah penuh | 0 | 0 | Pertahankan | Pembulatan ke atas menjamin target tercapai. |

Dua catatan penting:

- **Faktor-faktor ini saling menguatkan.** Kombinasi 10% pajak, 0,5% biaya, inflasi 3%, saldo awal Rp1 miliar, dan kenaikan 5%/tahun menghasilkan Rp65.325.587/bulan (lihat Test 7 di bagian 7), bukan penjumlahan persentase di atas. Karena itu harus disimulasikan bersama.
- **Risiko dan volatilitas tidak dimasukkan.** Return yang diinput adalah rata-rata tahunan yang diasumsikan konstan. Return saham yang naik-turun bisa membuat hasil nyata berbeda jauh. Cukup jelaskan di satu baris: "Assumes the return stays the same every year."

## 2. Pajak per instrumen

Untuk wajib pajak orang pribadi dalam negeri, per 30 November 2026. Kolom terakhir adalah nilai preset yang saya sarankan untuk Moniy.

| Instrumen | Pajak dan tarif | Dasar hukum (sumber, tanggal) | Dikenakan atas | Final? Kapan dipotong | Preset Moniy |
| --- | --- | --- | --- | --- | --- |
| Deposito dan tabungan bank | PPh final 20% dari bunga bruto. Tidak dipotong jika total deposito + tabungan ≤ Rp7.500.000 | PP 131/2000; PMK 212/PMK.03/2018, berlaku 31 Des 2018 ([ortax](https://datacenter.ortax.org/ortax/aturan/show/16612)) | Return (bunga) | Final. Dipotong bank saat bunga dikreditkan | Tax 20% |
| SBN ritel: ORI, SBR (obligasi); SR, ST (sukuk) | PPh final 10% atas kupon/imbalan (turun dari 15%) | PP 91/2021 ([siaran pers BKF Kemenkeu, 3 Sep 2021](https://fiskal.kemenkeu.go.id/publikasi/siaran-pers-detil/322)); halaman ORI DJPPR mencantumkan PPh final 10%, kupon tetap dibayar tanggal 15 tiap bulan ([DJPPR ORI](https://djppr.kemenkeu.go.id/obligasinegararitel), diakses 30 Nov 2026) | Return (kupon); juga keuntungan jual di pasar sekunder | Final. Dipotong saat kupon dibayar (bulanan) | Tax 10% |
| Obligasi dan sukuk korporasi | PPh final 10% atas bunga dan diskonto | PP 91/2021 ([BKF, 3 Sep 2021](https://fiskal.kemenkeu.go.id/publikasi/siaran-pers-detil/322)) | Return | Final. Dipotong saat kupon dibayar dan saat jual | Tax 10% |
| Reksa dana (pasar uang, pendapatan tetap, campuran, saham, indeks) | 0% di tingkat investor: pembelian, penjualan kembali, dan pembagian hasil bukan objek PPh. Di dalam fund: bunga obligasi 10%, bunga deposito 20%, jual saham 0,1% | SE-18/PJ.42/1996 dan tabel pajak di prospektus Schroder Dana Likuid ([prospektus rev. Mei 2026](https://api.schroders.com/document-store/Schroder-Dana-Likuid-SP-IDBA.pdf)); UU PPh Pasal 4 ayat (3) huruf i | Tidak ada pajak untuk investor; pajak fund sudah mengurangi NAB | Final di tingkat fund, sudah tercermin di NAB harian | Tax 0% |
| Dividen saham (emiten Indonesia) | 10% final, atau 0% jika diinvestasikan kembali di Indonesia paling lambat akhir bulan ke-3 setelah tahun pajak, ditahan minimal 3 tahun pajak, dan dilaporkan lewat Coretax | UU PPh s.t.d.t.d. UU HPP, PP 55/2022, PMK 18/2021, PMK 81/2024 ([DDTCNews, 3 Feb 2026](https://news.ddtc.co.id/berita/nasional/1817052/ingin-dividen-bebas-pajak-ingat-lagi-sederet-ketentuannya)) | Return (dividen) | Final. Bila syarat tidak terpenuhi, disetor dan dilaporkan oleh investor | Tax 0% (asumsi dividen diinvestasikan kembali) |
| Penjualan saham di bursa | PPh final 0,1% dari nilai bruto transaksi penjualan (saham pendiri: tambahan 0,5%) | PP 41/1994 jo. PP 14/1997 ([DDTC](https://perpajakan.ddtc.co.id/id/sumber-hukum/peraturan-pusat/peraturan-pemerintah-14-tahun-1997)) | **Nilai transaksi**, bukan keuntungan | Final. Dipotong setiap kali menjual | Tax 0%, exit cost 0,1% |
| Emas batangan, tabungan emas | Konsumen akhir: beli tidak dipungut PPh 22. Jual ke lembaga bulion ≤ Rp10 juta tidak dipungut; di atas Rp10 juta dipungut PPh 22 sebesar 0,25%. Emas perhiasan: PPN 1,65% saat membeli | PMK 51/2025 dan PMK 52/2025, berlaku 1 Agu 2025 ([Pegadaian, 3 Jun 2026](https://pegadaian.co.id/artikel/berita/pajak-emas-tidak-dikenakan-pada-konsumen-akhir); [IKPI](https://ikpi.or.id/articles/ini-tarif-pph-transaksi-emas-bullion-sesuai-pmk-51-2025-dan-cara-penghitungannya)) | **Nilai jual**, bukan keuntungan | Dipungut saat menjual. Status final atau kredit pajak tidak tegas di sumber yang saya buka: **tidak pasti** | Tax 0%, exit cost 0,25% |
| P2P lending (pemberi dana) | PPh Pasal 23 15% dari bunga bruto (pemberi dana luar negeri: PPh 26 20%) | PMK 69/PMK.03/2022, berlaku 1 Mei 2022 ([JDIH Kemenkeu](https://jdih.kemenkeu.go.id/dok/69-pmk-03-2022/summary)) | Return (bunga) | Dipotong platform saat bunga dibayar. PPh 23 umumnya kredit pajak, bukan final, sehingga pajak akhir bergantung tarif progresif di SPT Tahunan: **bervariasi** | Tax 15% (helper: pajak akhir bisa berbeda) |
| Aset kripto | PPh 22 final 0,21% dari nilai transaksi lewat pedagang dalam negeri; 1% lewat pedagang luar negeri. Tidak dikenai PPN | PMK 50/2025, ditetapkan 25 Jul 2025, berlaku 1 Agu 2025 ([JDIH Kemenkeu](https://jdih.kemenkeu.go.id/api/download/66a7633b-9e1b-4a54-9046-5320aa96c7e1/2025pmkeuangan050.pdf)) | **Nilai transaksi** setiap penjualan atau swap | Final. Dipungut pedagang setiap transaksi | Tax 0%, exit cost 0,21% |

Yang sengaja tidak saya masukkan: deposito Devisa Hasil Ekspor (tarif khusus 0% sampai 10%, hanya untuk eksportir, sumber sama dengan PMK 212/2018), asuransi unit link, dan dana pensiun (struktur pajak dan biayanya terlalu berbeda untuk satu input).

### Uji hipotesis: "Tax on returns (%)" dengan net = return × (1 − tax)

**Benar untuk instrumen berbunga.** Deposito, SBN ritel, obligasi korporasi, dan P2P memotong persentase tetap dari setiap pembayaran bunga. Bunga bersih per bulan = bunga bruto × (1 − tax), jadi rumus Anda tepat.

**Toggle per tahun vs per bulan memang tidak perlu, tetapi bukan karena hasilnya identik.** Memotong pajak sekali setahun memberi efek penundaan pajak kecil: pada base case dengan pajak 20%, setoran turun dari Rp58.659.534 menjadi Rp58.471.783 (−0,3%). Karena di Indonesia pajak bunga deposito dan kupon SBN dipotong saat dibayar, yang umumnya bulanan, model bulanan adalah yang realistis. Pakai bulanan sebagai asumsi tetap.

**Salah untuk empat kelompok:**

1. **Reksa dana**: pajak investor 0%. Pajak di dalam fund sudah mengurangi NAB, jadi return historis yang dikutip sudah bersih. Memasukkan 10% atau 20% di sini menghitung pajak dua kali.
2. **Saham**: tidak ada pajak atas capital gain. Yang ada 0,1% dari nilai jual, plus dividen 10% bila tidak diinvestasikan kembali.
3. **Emas**: tidak ada pajak atas keuntungan bagi konsumen. Yang ada 0,25% dari nilai jual di atas Rp10 juta.
4. **Kripto**: 0,21% dari nilai setiap transaksi, untung atau rugi.

Satu detail urutan: pajak final dihitung dari bunga **bruto**; biaya tidak mengurangi dasar pajak. Jadi return bersih = return × (1 − tax) − fee, bukan (return − fee) × (1 − tax).

### Pajak yang bukan atas return

Modelkan sebagai **biaya keluar sekali** pada akhir periode, bukan sebagai pengurang return. Jika s adalah tarif atas nilai jual, saldo akhir harus mencapai Target / (1 − s) agar setelah dijual dan dipajaki pengguna tetap memegang Target. Untuk investor jangka panjang yang hanya menjual sekali, ini tepat. Untuk pengguna yang sering berdagang (saham, kripto), biaya per transaksi berulang dan tidak bisa dimodelkan tanpa input frekuensi; cukup sebutkan di helper.

### Preset vs persentase bebas

Preset lebih membantu. Tarif ditentukan aturan, bukan pilihan pengguna, dan kesalahan yang paling mungkin (memasukkan 20% untuk reksa dana pasar uang) justru dicegah oleh preset. Aturan desain:

- Preset mengisi Tax dan Exit cost, lalu menampilkan angkanya agar transparan. Pengguna bisa mengubahnya di Advanced; mengubah angka otomatis memindahkan preset ke "Custom".
- Preset **tidak** mengisi return. Return pasar berubah terus (contoh: kupon ORI030 6,90% sampai 7,00% p.a., Juli 2026, menurut [DJPPR](https://djppr.kemenkeu.go.id/obligasinegararitel)) dan tidak diatur hukum. Hardcode akan cepat basi.
- Simpan tarif preset di satu file konfigurasi dengan tanggal dan dasar hukum, supaya mudah diperbarui saat aturan berubah.

## 3. Biaya

Model yang benar: **persentase tahunan dari saldo, dibebankan bulanan sebesar fee/12 dari saldo**. Begitulah reksa dana Indonesia membebankan imbalan manajer investasi dan kustodian: dihitung harian dari NAB (basis 365 hari) dan dibayar bulanan. Default yang tepat adalah **0%**, karena untuk reksa dana biaya ini sudah ada di return historis.

| Jenis biaya | Contoh angka (batas maksimum di prospektus) | Sumber (tanggal) | Model di Moniy |
| --- | --- | --- | --- |
| Imbalan manajer investasi, reksa dana pasar uang | Maks. 1,00%/tahun dari NAB | [Prospektus Schroder Dana Likuid, rev. Mei 2026](https://api.schroders.com/document-store/Schroder-Dana-Likuid-SP-IDBA.pdf) | Sudah di NAB; jangan dimasukkan lagi |
| Imbalan manajer investasi, reksa dana pendapatan tetap | Maks. 2%/tahun dari NAB | [Prospektus Bahana Pendapatan Tetap Makara Prima, via Bareksa](https://www.bareksa.com/id/data/mutualfund/prospectus/400/makara-prima) (tanggal pembaruan tidak terlihat di halaman) | Sudah di NAB |
| Imbalan manajer investasi, reksa dana saham | Maks. 2,5%/tahun dari NAB | [Prospektus Schroder Dana Prestasi, rev. Mei 2026](https://api.schroders.com/document-store/Schroder-Dana-Prestasi-SP-IDBA.pdf) | Sudah di NAB |
| Imbalan bank kustodian | Maks. 0,25%/tahun dari NAB (sama di ketiga prospektus di atas) | Idem | Sudah di NAB |
| Biaya pembelian / penjualan kembali | Dana Likuid: 0% / 0%. Dana Prestasi: maks. 2% / maks. 1% dari nilai transaksi | Idem | Tidak dimodelkan (lihat bagian 8) |
| Biaya platform atau wrap fee | Bervariasi, tidak ada patokan resmi | Tidak ada sumber resmi | Input "Yearly fees" di Advanced |
| Selisih harga beli dan buyback emas | Bervariasi harian; tidak saya verifikasi angkanya | Cek harga beli vs buyback di hari yang sama | Tambahkan ke "Exit cost" |
| Komisi broker saham | Bervariasi per broker; tidak saya verifikasi | Cek tarif broker | Bisa ditambahkan ke "Exit cost" |

Catatan ketidakpastian: angka di atas adalah **batas maksimum** dalam prospektus, bukan biaya yang benar-benar dibebankan. Biaya aktual bisa lebih rendah dan tercantum di fund fact sheet. Tidak ada batas biaya tunggal dari OJK yang saya temukan, jadi Moniy sebaiknya tidak menampilkan "biaya rata-rata pasar".

**Aturan anti-hitung-ganda (paling penting di bagian ini):** label dan helper text harus jelas bahwa fees hanya untuk biaya yang belum tercermin di return. Contoh: jika pengguna memasukkan 6,2% dari kinerja historis reksa dana pendapatan tetap, lalu juga memasukkan fee 1,5%, Moniy akan meminta setoran 19,2% lebih tinggi dari yang sebenarnya perlu.

Perhitungan per bulan: fee = saldo awal bulan × fee/12, dihitung dari saldo yang sama dengan bunga bulan itu. Selisih dengan rumus majemuk (1 + fee)^(1/12) − 1 sangat kecil dan tidak terlihat oleh pengguna; pilih fee/12 karena sama dengan cara prospektus menyatakannya.

## 4. Inflasi

Ya: target dimasukkan dalam uang hari ini, lalu dinaikkan dengan inflasi. **Default 3,0% per tahun, rentang 0% sampai 10%, step 0,1.** Ini faktor terbesar (+80,6% pada base case), dan tanpa itu jawaban Moniy diam-diam terlalu rendah bagi siapa pun yang berpikir "saya butuh Rp24 miliar" dalam harga sekarang.

Dasar angka 3,0%:

| Acuan | Nilai | Sumber (tanggal) |
| --- | --- | --- |
| Sasaran inflasi 2025, 2026, 2027 | 2,5% ± 1% | [PMK 31/2024, JDIH Kemenkeu](https://jdih.kemenkeu.go.id/dok/pmk-31-tahun-2024/summary); [BI, Target Inflasi](https://www.bi.go.id/id/statistik/indikator/target-inflasi.aspx) (diakses 30 Nov 2026) |
| Inflasi aktual 2025 | 2,92% (yoy) | [BI, Target Inflasi](https://www.bi.go.id/id/statistik/indikator/target-inflasi.aspx) |
| Inflasi terbaru, Oktober 2026 | 3,23% (yoy) | [BPS, 2 Nov 2026](https://www.bps.go.id/id/pressrelease/2026/11/02/170347/inflasi-year-on-year--y-on-y--pada-oktober-2026-sebesar-3-23-persen-.html) |
| Rata-rata 10 tahun, 2016 sampai 2025 | 2,86% (rata-rata geometrik, saya hitung dari data BI) | [BI, Target Inflasi](https://www.bi.go.id/id/statistik/indikator/target-inflasi.aspx) |
| Rata-rata 20 tahun, 2006 sampai 2025 | 4,51% (rata-rata geometrik, saya hitung dari data BI) | Idem |

3,0% sedikit di atas titik tengah sasaran dan rata-rata 10 tahun, dan dekat dengan angka terbaru. Ini pilihan, bukan fakta: untuk horizon 20 tahun tidak ada yang tahu inflasi sebenarnya, dan 20 tahun terakhir rata-ratanya 4,51%. Batas atas 10% cukup untuk skenario stres; pengguna dengan tujuan yang harganya naik lebih cepat (misalnya biaya pendidikan) bisa menaikkannya sendiri. Saya tidak memverifikasi angka inflasi khusus pendidikan, jadi jangan dijadikan preset.

UI:

- Toggle **"Goal is in today's prices"**, default ON. Helper: **"We raise your goal by inflation so it buys what Rp24 billion buys today."** (angka diisi dari input).
- Di bawah hasil, satu baris: **"Your goal in 2046 money: Rp43.35 billion"**.
- Angka inflasi sendiri di Advanced ("Inflation"), karena kebanyakan orang tidak perlu mengubahnya.
- Jika inflasi lebih tinggi dari return bersih, tampilkan: **"Your money grows slower than prices, so you are saving more than the goal's value today."** Hitungannya tetap berjalan normal (lihat Test E5).

## 5. Set input yang direkomendasikan

Tujuh kontrol utama, diurutkan seperti orang berpikir: berapa, dalam harga apa, kapan, sudah punya berapa, di mana, tumbuh berapa, bisa naik berapa. Lima kontrol lain di Advanced (tertutup secara default).

### Utama

| # | Label (English) | Unit | Rentang | Default | Step | Kontrol | Helper text |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Goal amount | IDR billion | 0.001 to 1,000 | Default Moniy sekarang | 0.001 | Slider (skala log) + typed box | "= Rp24,000,000,000" (pratinjau langsung dalam rupiah penuh) |
| 2 | Goal is in today's prices | On/off | n/a | On | n/a | Toggle | "We raise your goal by inflation (3%/yr) so it buys what it buys today." |
| 3 | Years to goal | years | 1 to 50 | Default Moniy sekarang | 1 | Slider + typed box | "When you need the money." |
| 4 | Already saved | IDR billion | 0 to 1,000 | 0 | 0.001 | Typed box | "Money you've already put aside for this goal." |
| 5 | Where you'll invest | preset | Mutual fund; Time deposit / savings; Government bonds (ORI, SBR, SR, ST); Corporate bonds; Stocks; Gold; P2P lending; Crypto; Custom | Mutual fund | n/a | Preset menu | Menampilkan efeknya, misalnya "Tax 20% on interest" atau "0.1% tax when you sell" |
| 6 | Expected return | % per year | 0 to 20 | Default Moniy sekarang | 0.1 | Slider + typed box | "Average yearly growth. For a mutual fund, use its annualized return; it already includes the fund's fees." |
| 7 | Yearly increase in saving | % per year | 0 to 20 | 0 | 0.5 | Slider + typed box | "Raise your monthly saving once a year, e.g. when your salary goes up." |

Skala log untuk slider Goal amount disarankan karena rentangnya 6 orde besaran; slider linear membuat nilai di bawah Rp10 miliar praktis tidak bisa dipilih. Saya tidak menyarankan default return per preset (alasan di bagian 2).

### Advanced

| Label (English) | Unit | Rentang | Default | Step | Kontrol | Helper text |
| --- | --- | --- | --- | --- | --- | --- |
| Inflation | % per year | 0 to 10 | 3.0 | 0.1 | Typed box | "Indonesia's target is 2.5% ± 1%; 3% is a cautious middle." (aktif hanya jika toggle 2 ON) |
| Tax on returns | % of interest | 0 to 100 | Dari preset | 0.5 | Typed box | "Final tax taken from each interest payment." Mengubahnya memindahkan preset ke Custom |
| Yearly fees | % of balance per year | 0 to 5 | 0 | 0.05 | Typed box | "Only fees NOT already in your return, like a platform fee. If you pay zakat from this money, add 2.5%." |
| Exit cost | % of final balance, once | 0 to 10 | Dari preset | 0.01 | Typed box | "One-time cost when you cash out: tax on the sale value, buy-back spread, broker fee." |
| Return is quoted as | pilihan | Compound yearly growth / Simple yearly rate | Compound yearly growth | n/a | Toggle | "Fund returns are compound. Deposit and bond rates are usually simple (paid monthly)." |

Nilai preset untuk kontrol 5 (Tax / Exit cost): Mutual fund 0% / 0%; Time deposit / savings 20% / 0%; Government bonds 10% / 0%; Corporate bonds 10% / 0%; Stocks 0% / 0.1%; Gold 0% / 0.25%; P2P lending 15% / 0%; Crypto 0% / 0.21%; Custom: field Tax tampil di bagian utama.

### Output

- Jika kontrol 7 = 0: "Save Rp X every month".
- Jika kontrol 7 > 0: "Start with Rp X a month" dan di bawahnya "rising to Rp Y a month in year N". Angka pertama adalah jawaban; angka kedua mencegah kejutan.
- Satu baris asumsi di bawah hasil: "Assumes the same return every year, deposits at the end of each month, and your preset's tax and costs."

## 6. Matematika

Pakai **simulasi bulan per bulan yang diselesaikan secara linear**. Saldo akhir adalah fungsi linear dari setoran P, jadi cukup dua simulasi (P = 0 dan P = 1) untuk mendapatkan P yang tepat, tanpa iterasi atau pencarian biner. Simulasi juga langsung menghasilkan tabel tahunan, dan tidak punya pembagian dengan nol saat return 0% atau saat pertumbuhan bersih sama dengan 1. Rumus tertutup di bawah dipakai sebagai cek di unit test; keduanya sudah saya cocokkan sampai rupiah terakhir pada semua test case.

### Definisi

- T = Goal amount (rupiah), Y = tahun, n = 12Y
- R = Expected return, t = tax, f = yearly fees, s = exit cost, i = inflation, g = yearly increase, S0 = already saved
- Return bulanan bruto: r = (1 + R)^(1/12) − 1 untuk "Compound", atau r = R/12 untuk "Simple"
- Faktor pertumbuhan bersih per bulan: q = 1 + r(1 − t) − f/12
- Target akhir: Goal = T × (1 + i)^Y jika toggle today's prices ON (selain itu T), lalu dibagi (1 − s)

### Bulan k = 1 sampai n

```math
d_k = P\,(1+g)^{\lfloor (k-1)/12 \rfloor}
```

```math
B_k = B_{k-1} + \underbrace{B_{k-1} r}_{\text{gross}} - \underbrace{B_{k-1} r t}_{\text{tax}} - \underbrace{B_{k-1} f/12}_{\text{fee}} + d_k = q\,B_{k-1} + d_k, \quad B_0 = S_0
```

Setoran masuk di akhir bulan, jadi setoran bulan itu belum menghasilkan bunga di bulan yang sama.

### Menyelesaikan P

```math
B_n = S_0 q^n + P \cdot F, \qquad F = \sum_{k=1}^{n} (1+g)^{\lfloor (k-1)/12 \rfloor} q^{\,n-k}
```

```math
P = \max\left(0,\ \left\lceil \frac{\text{Goal} - S_0 q^n}{F} - 10^{-6} \right\rceil\right)
```

A = S0 × q^n diperoleh dari simulasi dengan P = 0; F dari simulasi dengan S0 = 0 dan P = 1. Pengurangan 10^-6 sebelum pembulatan ke atas mencegah galat floating point mengubah 10.000.000 menjadi 10.000.001.

Bentuk tertutup F untuk cek (q ≠ 1; jika q = 1, ganti pecahan dengan 12):

```math
F = \frac{q^{12}-1}{q-1} \sum_{y=0}^{Y-1} (1+g)^{y}\, q^{12(Y-1-y)}
```

Tanpa pajak, biaya, inflasi, saldo awal, dan kenaikan, dengan mode Simple, rumus ini kembali menjadi rumus Moniy sekarang (Test 1).

### Kode referensi (JavaScript)

```js
function requiredMonthly(o) {
  const n = o.years * 12;
  const r = o.mode === 'simple' ? o.ret / 12 : Math.pow(1 + o.ret, 1 / 12) - 1;
  const goal = o.goal * (o.todayPrices ? Math.pow(1 + o.infl, o.years) : 1) / (1 - o.exit);
  const run = (P, S0) => {
    let B = S0;
    for (let k = 1; k <= n; k++) {
      const gross = B * r, tax = gross * o.tax, fee = B * o.fee / 12;
      B += gross - tax - fee + P * Math.pow(1 + o.raise, Math.floor((k - 1) / 12));
    }
    return B;
  };
  const A = run(0, o.saved), F = run(1, 0);
  const need = goal - A;
  return need <= 0 ? 0 : Math.ceil(need / F - 1e-6);
}
```

### Edge case

| Kasus | Perilaku | Pesan UI (English) |
| --- | --- | --- |
| Return 0% | r = 0, q = 1 − f/12. Tidak ada pembagian dengan nol. Tanpa biaya dan kenaikan, P = Goal / n | Tidak perlu pesan |
| Tax 100% | q = 1 − f/12; kolom gross return tetap terisi, kolom tax sama besar | "All returns go to tax." |
| Biaya > return bersih (q < 1) | Tetap valid; F selalu positif karena q > 0 di seluruh rentang input (fee maks. 5%/tahun) | "Your costs are higher than your return, so your balance shrinks between deposits." |
| Saldo awal sudah di atas target | Bandingkan **saldo awal yang sudah ditumbuhkan** (S0 × q^n) dengan Goal, bukan S0 mentah. Jika ≥ Goal, P = 0 | "You're already on track: Rp X grows to Rp Y by year N." |
| Saldo awal di atas target tetapi menyusut | Jika q < 1, S0 bisa di atas target hari ini namun di bawah target nanti; P > 0 (Test E4b) | Hasil normal |
| Inflasi > return | Tidak ada kasus khusus; P lebih besar dan total setoran melebihi nilai target hari ini | Pesan dari bagian 4 |
| Exit cost | Validasi s < 100% (UI membatasi 10%) | Tidak perlu pesan |

### Chart dan tabel

Chart (per tahun): area bertumpuk **Deposits** (termasuk Already saved) dan **Returns after tax and fees**, plus garis putus-putus **Goal**. Satu toggle di atas chart: **"Show in today's money"**, yang membagi setiap nilai tahun ke-y dengan (1 + i)^y. Dalam mode ini garis Goal menjadi datar di angka yang diketik pengguna, yang paling mudah dipahami.

Tabel tahunan:

| Kolom | Isi | Tampil kapan |
| --- | --- | --- |
| Year | 1 sampai Y | Selalu |
| Monthly saving | Setoran bulanan tahun itu | Jika kenaikan > 0 |
| Total deposited | Already saved + semua setoran sampai akhir tahun | Selalu |
| Gross returns | Bunga/pertumbuhan bruto kumulatif | Jika tax atau fees > 0 (selain itu cukup "Returns") |
| Tax paid | Pajak kumulatif | Jika tax > 0 |
| Fees paid | Biaya kumulatif | Jika fees > 0 |
| Balance | Saldo akhir tahun | Selalu |
| Balance in today's money | Balance / (1 + i)^year | Jika toggle today's prices ON |

Baris penutup di bawah tabel: "Exit cost: −Rp Z" dan "You keep: Rp Goal" jika exit cost > 0. Ringkasan di atas: Total deposited, Total returns after tax and fees, Total tax, Total fees. Identitas untuk unit test: Balance akhir = Already saved + total setoran + gross returns − tax − fees (selisih 0 rupiah pada Test 7).

## 7. Contoh terhitung (test case)

Semua dihitung dengan kode di bagian 6: mode Compound kecuali disebut lain, setoran akhir bulan, pajak dan biaya bulanan, P dibulatkan ke atas. "Setoran" tidak termasuk saldo awal. Nilai yang diharapkan berlaku sampai rupiah; toleransi unit test yang wajar adalah ±1 rupiah untuk P dan ±1.000 rupiah untuk total.

### Skenario utama

| Test | Skenario | Input | P yang diharapkan (Rp/bulan) | Nilai cek lain |
| --- | --- | --- | --- | --- |
| 1 | Regresi rumus lama | T 24 miliar, R 6,2%, Y 20, **mode Simple**, lain-lain 0 | **50.724.055** | Setoran 12.173.773.200; returns 11.826.227.227 |
| 1b | Sama, mode Compound | T 24 miliar, R 6,2%, Y 20 | **51.756.050** | Setoran 12.421.452.000 |
| 2 | Deposito, pajak 20% | T 0,5 miliar, R 4,5%, Y 5, tax 20% | **7.632.179** | Gross 52.586.596; tax 10.517.319. Tanpa pajak: 7.463.605 |
| 3 | Obligasi, pajak 10% + biaya 1,5% | T 1 miliar, R 7%, Y 10, tax 10%, fee 1,5% | **6.576.514** | Setoran 789.181.680; gross 310.518.790; tax 31.051.879; fees 68.648.480. Tanpa pajak dan biaya: 5.846.185 |
| 4 | Target dalam uang hari ini, inflasi 3% | T 2 miliar (hari ini), R 6%, Y 15, inflasi 3%, toggle ON | **10.860.250** | Goal nominal 3.115.934.833; setoran 1.954.845.000. Toggle OFF: 6.970.781 |
| 5 | Saldo awal + setoran naik 5%/tahun | T 3 miliar, R 8%, Y 20, saldo awal 100 juta, kenaikan 5% | **3.045.191** (tahun 1) | Tahun 20: 7.695.046/bulan; setoran 1.208.305.750; saldo awal tumbuh jadi 466.095.714. Tanpa keduanya: 5.272.417 |
| 6 | Saham, exit cost 0,1% | T 5 miliar, R 10%, Y 25, exit 0,1% | **4.058.140** | Saldo akhir yang dibutuhkan 5.005.005.005. Tanpa exit cost: 4.054.082 |
| 7 | Semua faktor, base case | T 24 miliar (hari ini), R 6,2%, Y 20, tax 10%, fee 0,5%, inflasi 3%, saldo awal 1 miliar, kenaikan 5% | **65.325.587** (tahun 1) | Tahun 20: 165.074.505/bulan; goal 43.346.669.632; setoran 25.920.634.338; gross 20.103.139.602; tax 2.010.313.960; fees 1.666.790.292; saldo akhir 43.346.669.687 |

### Edge case

| Test | Kasus | Input | P yang diharapkan (Rp/bulan) | Nilai cek lain |
| --- | --- | --- | --- | --- |
| E1 | Return 0% | T 1,2 miliar, R 0%, Y 10 | **10.000.000** | Harus tepat; menguji guard floating point |
| E2 | Tax 100% | T 1,2 miliar, R 6%, Y 10, tax 100% | **10.000.000** | Gross 347.543.110 = tax 347.543.110 |
| E3 | Biaya > return | T 1,2 miliar, R 1%, Y 10, fee 2% | **10.506.503** | Gross 60.229.185; fees 121.009.479; setoran 1.260.780.360 (melebihi target) |
| E4a | Saldo awal di atas target | T 1 miliar, R 5%, Y 10, saldo awal 1,2 miliar | **0** | Saldo awal tumbuh jadi 1.954.673.552; tampilkan pesan "already on track" |
| E4b | Di atas target tetapi menyusut | T 1 miliar, R 0%, Y 10, saldo awal 1,1 miliar, fee 2% | **914.584** | Saldo awal menyusut jadi 900.453.573 |
| E5 | Inflasi > return | T 1 miliar (hari ini), R 2%, Y 10, inflasi 4%, toggle ON | **11.163.499** | Goal nominal 1.480.244.285; setoran 1.339.619.880. Toggle OFF: 7.541.660 |

## 8. Yang tidak perlu ditambahkan

Semua ini menambah kontrol tetapi mengubah jawaban sedikit, atau butuh data yang tidak dimiliki pengguna:

- **Toggle waktu setoran (awal/akhir bulan):** −0,5% pada base case. Asumsi akhir bulan sudah konservatif.
- **Toggle pajak per bulan/per tahun:** −0,3%, dan tidak sesuai cara pajak dipotong di Indonesia.
- **Biaya pembelian/penjualan kembali per setoran:** sering 0% (contoh Schroder Dana Likuid) dan bergantung kanal pembelian. Jika ada, pengguna bisa memasukkannya kira-kira lewat Exit cost.
- **Biaya admin rupiah tetap (tabungan, rekening efek):** angkanya kecil dibanding target miliaran dan tidak berbentuk persentase.
- **Ambang Rp7,5 juta pajak deposito:** tidak relevan untuk target yang realistis di Moniy.
- **Rekonsiliasi pajak progresif P2P (PPh 23 vs tarif SPT):** butuh data penghasilan pengguna. Cukup helper "Your final tax may differ."
- **Pajak dividen bersyarat:** butuh asumsi porsi dividen dan perilaku reinvestasi. Preset Stocks mengasumsikan dividen diinvestasikan kembali (0%).
- **Frekuensi trading saham/kripto:** biaya per transaksi berulang tidak bisa dihitung tanpa input frekuensi, dan pengguna awam tidak tahu angkanya.
- **Simulasi Monte Carlo atau rentang hasil:** mengubah pertanyaan dari "berapa yang harus saya tabung" menjadi distribusi probabilitas. Cukup satu baris asumsi bahwa return konstan.
- **Pilihan frekuensi majemuk (harian, kuartalan):** satu toggle Compound/Simple sudah menangkap selisih yang berarti (2,0% pada base case).
- **Kontrol zakat khusus:** cukup disebut di helper Yearly fees.
- **Default return per preset:** cepat basi dan berpotensi dianggap rekomendasi investasi.

Satu hal yang cukup sebagai teks, bukan kontrol: pada preset Time deposit, helper "LPS only guarantees deposits paying up to its guarantee rate (3.75% at commercial banks, Oct 2026 to Jan 2027)." ([detikFinance](https://finance.detik.com/moneter/d-8736955/lps-pertahankan-suku-bunga-penjaminan), periode 1 Okt 2026 sampai 31 Jan 2027). Angka ini berubah setiap periode, jadi simpan di file konfigurasi yang sama dengan tarif pajak.

## Ringkasan faktor

| Faktor | Include? | Default | Alasan |
| --- | --- | --- | --- |
| Target dalam uang hari ini | Input (toggle) | On | Dampak terbesar: +80,6% pada base case |
| Angka inflasi | Advanced | 3,0% | Sasaran 2,5% ± 1% (PMK 31/2024); Okt 2026 3,23% (BPS) |
| Saldo awal | Input | Rp0 | −14,4% dengan Rp1 miliar; umum dan mudah dipahami |
| Setoran naik tiap tahun | Input | 0% | −33,2% dengan 5%/tahun |
| Instrumen (preset pajak + exit cost) | Input (preset) | Mutual fund (0% / 0%) | Tarif diatur hukum; mencegah pajak ganda pada reksa dana |
| Pajak atas return | Advanced (diisi preset) | Dari preset | +15,6% (20%) atau +7,6% (10%) |
| Biaya tahunan (% saldo) | Advanced | 0% | Sering sudah ada di return; risiko hitung ganda |
| Exit cost (pajak atas nilai jual, spread) | Advanced (diisi preset) | Dari preset | Kecil (+0,1% sampai +0,3%) tetapi membuat jawaban final |
| Cara membaca return | Asumsi + toggle Advanced | Compound | Sesuai data reksa dana; konservatif untuk deposito/SBN (+2,0%) |
| Waktu setoran | Asumsi | Akhir bulan | Selisih 0,5%; konservatif |
| Pajak bulanan vs tahunan | Tidak | Bulanan | Selisih 0,3%; sesuai praktik pemotongan |
| Volatilitas / risiko | Tidak (satu baris asumsi) | Return konstan | Mengubah pertanyaan; di luar cakupan |
| Zakat | Tidak (helper text) | n/a | Bisa dimasukkan sebagai biaya 2,5% |

## Sumber

Semua diakses 30 November 2026.

- [PMK 212/PMK.03/2018, pajak bunga deposito dan tabungan (ortax)](https://datacenter.ortax.org/ortax/aturan/show/16612)
- [Siaran pers BKF Kemenkeu tentang PP 91/2021, 3 Sep 2021](https://fiskal.kemenkeu.go.id/publikasi/siaran-pers-detil/322)
- [DJPPR, Obligasi Negara Ritel](https://djppr.kemenkeu.go.id/obligasinegararitel)
- [DJPPR, Savings Bond Ritel](https://djppr.kemenkeu.go.id/savingsbondritel)
- [PMK 50/2025, pajak aset kripto (JDIH Kemenkeu)](https://jdih.kemenkeu.go.id/api/download/66a7633b-9e1b-4a54-9046-5320aa96c7e1/2025pmkeuangan050.pdf)
- [PMK 69/PMK.03/2022, pajak fintech P2P (JDIH Kemenkeu)](https://jdih.kemenkeu.go.id/dok/69-pmk-03-2022/summary)
- [PP 14/1997, pajak penjualan saham di bursa (DDTC)](https://perpajakan.ddtc.co.id/id/sumber-hukum/peraturan-pusat/peraturan-pemerintah-14-tahun-1997)
- [DDTCNews, syarat dividen bebas pajak, 3 Feb 2026](https://news.ddtc.co.id/berita/nasional/1817052/ingin-dividen-bebas-pajak-ingat-lagi-sederet-ketentuannya)
- [Pegadaian, pajak emas untuk konsumen akhir, 3 Jun 2026](https://pegadaian.co.id/artikel/berita/pajak-emas-tidak-dikenakan-pada-konsumen-akhir)
- [IKPI, tarif PPh emas bulion sesuai PMK 51/2025](https://ikpi.or.id/articles/ini-tarif-pph-transaksi-emas-bullion-sesuai-pmk-51-2025-dan-cara-penghitungannya)
- [Prospektus Schroder Dana Likuid, rev. Mei 2026](https://api.schroders.com/document-store/Schroder-Dana-Likuid-SP-IDBA.pdf)
- [Prospektus Schroder Dana Prestasi, rev. Mei 2026](https://api.schroders.com/document-store/Schroder-Dana-Prestasi-SP-IDBA.pdf)
- [Prospektus Bahana Pendapatan Tetap Makara Prima (Bareksa)](https://www.bareksa.com/id/data/mutualfund/prospectus/400/makara-prima)
- [PMK 31/2024, sasaran inflasi 2025 sampai 2027 (JDIH Kemenkeu)](https://jdih.kemenkeu.go.id/dok/pmk-31-tahun-2024/summary)
- [Bank Indonesia, Target Inflasi dan inflasi aktual](https://www.bi.go.id/id/statistik/indikator/target-inflasi.aspx)
- [BPS, inflasi Oktober 2026, 2 Nov 2026](https://www.bps.go.id/id/pressrelease/2026/11/02/170347/inflasi-year-on-year--y-on-y--pada-oktober-2026-sebesar-3-23-persen-.html)
- [detikFinance, tingkat bunga penjaminan LPS Okt 2026 sampai Jan 2027](https://finance.detik.com/moneter/d-8736955/lps-pertahankan-suku-bunga-penjaminan)
- [BAZNAS, zakat emas dan nisab](https://baznas.go.id/zakatemas)
