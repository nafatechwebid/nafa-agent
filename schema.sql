-- Tabel draf konten. Jalankan sekali di Console database D1.
CREATE TABLE IF NOT EXISTS drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform TEXT NOT NULL DEFAULT 'Threads',   -- Threads / Instagram / TikTok / YouTube
  judul TEXT NOT NULL,
  isi TEXT NOT NULL,
  jadwal TEXT DEFAULT '',                      -- teks bebas dulu, contoh: Rab 14 Des 19:00
  status TEXT NOT NULL DEFAULT 'menunggu',     -- menunggu / revisi / disetujui / ditolak
  catatan TEXT DEFAULT '',                     -- catatan dari kamu saat revisi/tolak
  dibuat TEXT DEFAULT (datetime('now')),
  diubah TEXT DEFAULT (datetime('now'))
);

-- Dua draf contoh supaya halaman langsung ada isinya
INSERT INTO drafts (platform, judul, isi, jadwal) VALUES
('Threads', 'Template Ramadhan untuk toko online',
 'Ramadhan tinggal sebentar lagi. Toko online kamu sudah siap?\n\nAda 3 hal yang biasanya terlambat disiapkan: jadwal promo, ucapan untuk pelanggan, dan stok produk.\n\nTemplate siap edit mulai Rp25 ribu di nafadigitalstore.web.id',
 'Sabtu 19:00'),
('Instagram', 'Kenapa promo tanpa hitung margin bikin rugi',
 'Diskon besar terlihat ramai, tapi kalau margin tidak dihitung, untungnya habis.\n\nSwipe untuk contoh hitungan titik impas sederhana.\n\n#tokoonline #promoramadhan',
 'Minggu 10:00');
