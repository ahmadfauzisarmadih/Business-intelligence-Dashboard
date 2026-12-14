# Financial Analytics — Kecerdasan Bisnis

Aplikasi web **Business Intelligence & Financial Analytics** berbasis statis (*client-side*) yang menggabungkan integrasi dashboard interaktif **Tableau Public** dengan modul **Analytics Mandiri** untuk mengolah data transaksi keuangan pribadi langsung di browser dari file Excel/CSV.

---

## Fitur Utama

### 1. Dashboard Tableau Public (Embedded)
- **Dashboard 1 — Ringkasan Keuangan**: Visualisasi interaktif ringkasan arus kas yang disematkan melalui Tableau Embedding API v3.
- **Dashboard 2 — BI & Prediksi**: Visualisasi analitik lanjutan dan prediksi keuangan dari Tableau Public.
- Mendukung penyesuaian tata letak otomatis untuk tampilan *desktop* maupun *mobile*.

### 2. Analytics Mandiri (Input Excel / CSV)
Mengolah file `.xlsx`, `.xls`, atau `.csv` secara langsung di browser (tanpa unggah ke server) serta dilengkapi tombol **Data Contoh** dan **Template CSV**.

#### Tab Ringkasan Keuangan
- **Filter Periode Bulan**: Tampilkan seluruh bulan atau filter berdasarkan bulan tertentu.
- **Kartu KPI Utama**: Total Pemasukan (Kredit), Total Pengeluaran (Debit & rasio terhadap kredit), Total Sisa Saldo, dan Tabungan Terkumpul dengan target tabungan yang dapat diatur langsung.
- **Tren Harian (Tanggal 1–31)**: Grafik pergerakan pemasukan dan pengeluaran harian.
- **Sisa Saldo per Akun & Alokasi 50/30/20**: Pemetaan saldo ke kelompok akun (`M-Banking`, `Tunai`, `E-Wallet`) serta perbandingan alokasi **Needs / Wants / Savings** terhadap target 50/30/20.
- **Distribusi Kategori & Metode Bayar**: Grafik metode pembayaran (Debit), pengeluaran per kategori, dan pendapatan per kategori.

#### Tab BI & Prediksi
- **Evaluasi Metode Peramalan (HA vs WMA)**: Membandingkan **Historical Average (HA)** dan **Weighted Moving Average (WMA)** (bobot `0,2 • 0,3 • 0,5` untuk ≥3 bulan, `0,35 • 0,65` untuk 2 bulan) terhadap nilai aktual Debit dan Kredit yang dapat dimasukkan pengguna untuk menentukan metode paling relevan beserta selisih dan persentase akurasinya.
- **Prediksi Tabungan & Sisa Saldo**: Estimasi jumlah bulan untuk mencapai target tabungan serta rata-rata proyeksi sisa saldo per akun.
- **Adaptability Batas Pengeluaran & Anomali Harian**: Menghitung batas aman adaptif berbasis **WMA harian aktif** dan batas anomali statistik (**UCL `+1,5σ`**) yang ikut menyesuaikan skenario optimasi, mengklasifikasikan pengeluaran harian menjadi **Normal**, **Warning** (`> Batas Aman`), dan **Anomali** (`≥ UCL`), serta dilengkapi **Kesimpulan Adaptability** (status adaptabilitas & CV volatilitas).
- **Simulasi Optimasi Pengeluaran & Tabungan**:
  - Slider & input persentase **Pangkas Belanja** (`0%` – `50%`).
  - Input **Dana Darurat** dengan 3 mode pemotongan:
    - *Otomatis* (maksimal 50% dari tabungan, sisanya memangkas belanja),
    - *Prioritas Pangkas Belanja Dulu*,
    - *Potong Tabungan Saja (Stop Nabung)*.
  - Proyeksi dampak langsung ke pencapaian target tabungan dan alokasi pengeluaran per kategori.
- **Kesimpulan Keseluruhan & Rekomendasi BI**: Sintesis otomatis kondisi arus kas & alokasi 50/30/20, evaluasi metode peramalan, adaptability harian, serta rekomendasi tindakan eksekutif.

### 3. Ekspor Laporan PDF
Mengekspor tampilan dashboard menjadi dokumen **PDF A4 Landscape** dengan 3 pilihan cakupan:
- **Semua (2 Halaman)** — Ringkasan Keuangan + BI & Prediksi
- **Ringkasan Keuangan**
- **BI & Prediksi**

---

## Teknologi yang Digunakan

Proyek ini berjalan sepenuhnya di sisi klien (*zero build step*) dengan pustaka berikut melalui CDN:
- **HTML5, CSS3 & Vanilla JavaScript**
- **[Tailwind CSS](https://tailwindcss.com/)** — Styling antarmuka responsif
- **[Tableau Embedding API v3](https://help.tableau.com/current/api/embedding_api/en-us/index.html)** — Integrasi dashboard Tableau Public
- **[SheetJS (xlsx)](https://sheetjs.com/)** — Pembacaan file `.xlsx`, `.xls`, dan `.csv`
- **[Chart.js](https://www.chartjs.org/)** — Render grafik interaktif
- **[html2canvas](https://html2canvas.hertzen.com/) & [jsPDF](https://parallax.github.io/jsPDF/)** — Pengambilan tangkapan layar dan pembuatan file PDF

---

## Struktur Proyek

```text
.
├── assets/
│   └── favicon.ico      # Ikon aplikasi
├── index.html           # Struktur halaman utama & layout dashboard
├── style.css            # Gaya kustom, skala viewport Tableau, dan kontrol UI
├── app.js               # Logika navigasi, parser Excel/CSV, analitik BI/prediksi, & ekspor PDF
├── robots.txt           # Pengaturan crawler (Disallow: /)
└── README.md            # Dokumentasi proyek
```

---

## Format Dataset (Excel / CSV)

Untuk menggunakan fitur **Analytics Mandiri**, siapkan file `.xlsx`, `.xls`, atau `.csv` dengan kolom utama berikut (pencocokan nama kolom bersifat *case-insensitive*):

| Kolom | Wajib | Keterangan / Contoh Nilai |
| :--- | :---: | :--- |
| `Tanggal` | Ya | Format tanggal standar Excel, `YYYY-MM-DD`, atau `DD/MM/YYYY` |
| `Jenis Transaksi` | Ya | `Kredit` (atau `Masuk`/`Income`) dan `Debit` |
| `Kategori` | Ya | Contoh: `Uang Saku`, `Sisa Saldo`, `Konsumsi`, `BBM`, `Internet`, `Tabungan` |
| `Metode Pembayaran` | Ya | Contoh: `Tunai`, `Transfer`, `Qris`, `E-Wallet` |
| `Nominal` | Ya | Angka nominal transaksi (misal `50000` atau `Rp 50.000`) |
| `Saldo` / `Akun` | Opsional | Nama akun/dompet (`M-Banking`, `Tunai`, `E-Wallet`); jika kosong akan dipetakan otomatis dari metode pembayaran |
| `Kelompok` / `Alokasi` | Opsional | Klasifikasi manual `Needs`, `Wants`, atau `Savings` untuk analisis 50/30/20 |
| `Keterangan` | Opsional | Catatan tambahan transaksi |

Contoh isi CSV (tersedia juga melalui tombol **Template CSV** di aplikasi):

```csv
Tanggal,Jenis Transaksi,Kategori,Metode Pembayaran,Nominal,Keterangan
2026-09-01,Kredit,Sisa Saldo,Tunai,93000,Sisa saldo bulan agustus
2026-09-01,Kredit,Uang Saku,Transfer,140000,Uang saku
2026-09-01,Debit,Service & Part,Qris,45000,Pembelian sparepart rem kendaraan
2026-09-01,Debit,BBM,Tunai,35000,Pembelian BBM
2026-09-01,Debit,Konsumsi,Tunai,16000,Pembelian makan siang
```

---

## Cara Menjalankan Secara Lokal

Karena aplikasi ini bersifat statis tanpa proses *build*, Anda dapat langsung menjalankannya menggunakan web server lokal agar seluruh modul JavaScript dan aset dimuat dengan benar:

1. **Clone repositori**
   ```bash
   git clone https://github.com/ahmadfauzisarmadih/Business-intelligence-Dashboard.git
   cd Business-intelligence-Dashboard
   ```

2. **Jalankan server statis lokal** (pilih salah satu):
   - Menggunakan Python:
     ```bash
     python -m http.server 8080
     ```
   - Menggunakan Node.js (`serve`):
     ```bash
     npx serve .
     ```
   - Atau gunakan ekstensi **Live Server** di VS Code pada file `index.html`.

3. **Buka di browser** melalui `http://localhost:8080` (atau port sesuai server yang dijalankan).

> **Catatan:** Koneksi internet diperlukan saat pertama kali memuat halaman karena pustaka UI, grafik, Tableau Embedding API, dan font dimuat melalui CDN.

---

## Penulis

**Ahmad Fauzi Sarmadih**  
Universitas Pamulang
