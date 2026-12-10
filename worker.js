// =====================================================
// NAFA Agent - Langkah 1: Meja Approval
// Satu file ini berisi: halaman web (HTML) + API + akses database D1.
// Belum ada AI di sini. Tujuannya supaya kamu bisa lihat dulu
// tampilan approve/revisi/tolak di HP. AI ditambahkan di Langkah 2.
// =====================================================

// ---------- Halaman web (yang dibuka di browser HP) ----------
// Catatan: di dalam teks HTML di bawah, sengaja TIDAK memakai tanda backtick,
// supaya tidak bentrok dengan template string JavaScript ini.
const HALAMAN = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meja Approval - NAFA Agent</title>
<style>
  :root {
    --krem: #f6f1e7; --kertas: #fffdf8; --navy: #14264a; --oranye: #e8672a;
    --hijau: #2f7d4f; --merah: #b3392f; --abu: #6b7280; --garis: #e4dccb;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--krem); color: var(--navy);
         font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { background: var(--navy); color: #fff; padding: 16px; }
  header h1 { margin: 0; font-size: 20px; }
  header p { margin: 2px 0 0; font-size: 13px; opacity: .75; }
  main { max-width: 640px; margin: 0 auto; padding: 12px; }
  .kerja { width: 100%; background: var(--oranye); color: #fff; border: 0; border-radius: 10px;
           padding: 14px; font-size: 16px; font-weight: 700; margin-bottom: 12px; }
  .kerja:disabled { opacity: .6; }
  .tab { display: flex; gap: 8px; overflow-x: auto; padding: 4px 0 12px; }
  .tab button { flex: none; border: 1px solid var(--garis); background: var(--kertas);
                color: var(--navy); padding: 8px 14px; border-radius: 999px; font-size: 14px; }
  .tab button.aktif { background: var(--navy); color: #fff; border-color: var(--navy); }
  .kartu { background: var(--kertas); border: 1px solid var(--garis);
           border-radius: 10px; padding: 14px; margin-bottom: 12px; }
  .atas { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--abu); }
  .platform { font-weight: 700; color: var(--oranye); }
  .judul { font-weight: 700; margin: 6px 0; font-size: 17px; }
  .isi { white-space: pre-wrap; margin: 0 0 10px; }
  textarea.catatan { width: 100%; border: 1px solid var(--garis); border-radius: 8px;
                     padding: 8px; font: inherit; min-height: 48px; margin-bottom: 10px; }
  .aksi { display: flex; gap: 8px; }
  .aksi button { flex: 1; border: 0; padding: 12px 6px; border-radius: 8px;
                 font-weight: 700; font-size: 15px; color: #fff; }
  .ok { background: var(--hijau); } .rev { background: var(--oranye); } .no { background: var(--merah); }
  .status { font-size: 13px; font-weight: 700; }
  .kosong { text-align: center; color: var(--abu); padding: 32px 12px; }
  .tambah { background: var(--kertas); border: 1px dashed var(--garis); border-radius: 10px; padding: 12px; margin-top: 20px; }
  .tambah summary { cursor: pointer; font-weight: 700; }
  .tambah input, .tambah select, .tambah textarea { width: 100%; margin: 6px 0; padding: 8px;
       border: 1px solid var(--garis); border-radius: 8px; font: inherit; background: #fff; }
  .tambah button { background: var(--navy); color: #fff; border: 0; padding: 10px 16px; border-radius: 8px; font-weight: 700; }
  #pesan { position: fixed; left: 12px; right: 12px; bottom: 12px; background: var(--navy);
           color: #fff; padding: 12px; border-radius: 8px; display: none; text-align: center; }
</style>
</head>
<body>
<header>
  <h1>Meja Approval</h1>
  <p>Draf konten dari tim AI menunggu keputusanmu</p>
</header>
<main>
  <button class="kerja" id="kerja" onclick="jalankan()">Minta tim bekerja sekarang</button>
  <div class="tab" id="tab"></div>
  <div id="daftar"></div>

  <details class="tambah">
    <summary>Tambah draf contoh (untuk uji coba)</summary>
    <select id="f-platform">
      <option>Threads</option><option>Instagram</option><option>TikTok</option><option>YouTube</option>
    </select>
    <input id="f-judul" placeholder="Judul singkat">
    <textarea id="f-isi" rows="4" placeholder="Isi draf / caption"></textarea>
    <input id="f-jadwal" placeholder="Jadwal, contoh: Rab 14 Des 19:00">
    <button onclick="tambahDraf()">Simpan draf</button>
  </details>
</main>
<div id="pesan"></div>

<script>
  // Daftar status. "kunci" = nilai di database, "nama" = tulisan di tombol tab.
  var TAB = [
    { kunci: 'menunggu',  nama: 'Menunggu' },
    { kunci: 'revisi',    nama: 'Revisi' },
    { kunci: 'disetujui', nama: 'Disetujui' },
    { kunci: 'ditolak',   nama: 'Ditolak' }
  ];
  var tabAktif = 'menunggu';

  // Password disimpan di browser HP supaya tidak tanya terus.
  function ambilPassword() {
    var p = localStorage.getItem('nafa_pass');
    if (!p) {
      p = prompt('Masukkan password admin:');
      if (p) localStorage.setItem('nafa_pass', p);
    }
    return p || '';
  }

  function tampilPesan(teks) {
    var el = document.getElementById('pesan');
    el.textContent = teks;
    el.style.display = 'block';
    setTimeout(function () { el.style.display = 'none'; }, 6000);
  }

  // Tombol untuk menyuruh tim AI bekerja sekarang (tanpa menunggu jadwal otomatis).
  async function jalankan() {
    var b = document.getElementById('kerja');
    b.disabled = true;
    b.textContent = 'Tim sedang bekerja... (bisa 1 menit)';
    try {
      var r = await api('/api/jalankan', 'POST', {});
      tampilPesan(r.pesan || 'Selesai');
    } catch (e) {
      tampilPesan('Gagal menjalankan tim. Coba lagi sebentar.');
    }
    b.disabled = false;
    b.textContent = 'Minta tim bekerja sekarang';
    tabAktif = 'menunggu';
    muat();
  }

  // Fungsi bantu untuk memanggil API di Worker ini.
  async function api(path, metode, isi) {
    var res = await fetch(path, {
      method: metode || 'GET',
      headers: { 'content-type': 'application/json', 'x-pass': ambilPassword() },
      body: isi ? JSON.stringify(isi) : undefined
    });
    if (res.status === 401) {
      localStorage.removeItem('nafa_pass');
      tampilPesan('Password salah, coba muat ulang halaman.');
      throw new Error('401');
    }
    return res.json();
  }

  function gambarTab() {
    var kotak = document.getElementById('tab');
    kotak.textContent = '';
    TAB.forEach(function (t) {
      var b = document.createElement('button');
      b.textContent = t.nama;
      if (t.kunci === tabAktif) b.className = 'aktif';
      b.onclick = function () { tabAktif = t.kunci; muat(); };
      kotak.appendChild(b);
    });
  }

  async function muat() {
    gambarTab();
    var data = await api('/api/drafts?status=' + tabAktif);
    var kotak = document.getElementById('daftar');
    kotak.textContent = '';
    if (!data.drafts || data.drafts.length === 0) {
      var k = document.createElement('div');
      k.className = 'kosong';
      k.textContent = 'Belum ada draf di tab ini.';
      kotak.appendChild(k);
      return;
    }
    data.drafts.forEach(function (d) { kotak.appendChild(buatKartu(d)); });
  }

  function buatKartu(d) {
    var kartu = document.createElement('div');
    kartu.className = 'kartu';

    var atas = document.createElement('div');
    atas.className = 'atas';
    var p = document.createElement('span');
    p.className = 'platform';
    p.textContent = d.platform;
    var j = document.createElement('span');
    j.textContent = d.jadwal || 'Belum dijadwalkan';
    atas.appendChild(p); atas.appendChild(j);

    var judul = document.createElement('div');
    judul.className = 'judul';
    judul.textContent = d.judul;

    var isi = document.createElement('p');
    isi.className = 'isi';
    isi.textContent = d.isi;

    kartu.appendChild(atas); kartu.appendChild(judul); kartu.appendChild(isi);

    if (d.catatan) {
      var c = document.createElement('p');
      c.className = 'status';
      c.textContent = 'Catatan: ' + d.catatan;
      kartu.appendChild(c);
    }

    // Tombol hanya muncul untuk draf yang masih menunggu atau minta revisi.
    if (d.status === 'menunggu' || d.status === 'revisi') {
      var area = document.createElement('textarea');
      area.className = 'catatan';
      area.placeholder = 'Catatan untuk tim (wajib diisi kalau Revisi)';
      kartu.appendChild(area);

      var aksi = document.createElement('div');
      aksi.className = 'aksi';
      aksi.appendChild(tombol('Setujui', 'ok', function () { ubah(d.id, 'disetujui', area.value); }));
      aksi.appendChild(tombol('Revisi', 'rev', function () {
        if (!area.value.trim()) { tampilPesan('Isi catatan dulu untuk revisi.'); return; }
        ubah(d.id, 'revisi', area.value);
      }));
      aksi.appendChild(tombol('Tolak', 'no', function () { ubah(d.id, 'ditolak', area.value); }));
      kartu.appendChild(aksi);
    }
    return kartu;
  }

  function tombol(teks, kelas, klik) {
    var b = document.createElement('button');
    b.className = kelas;
    b.textContent = teks;
    b.onclick = klik;
    return b;
  }

  async function ubah(id, status, catatan) {
    await api('/api/drafts/' + id, 'POST', { status: status, catatan: catatan });
    tampilPesan('Tersimpan: ' + status);
    muat();
  }

  async function tambahDraf() {
    var isi = {
      platform: document.getElementById('f-platform').value,
      judul: document.getElementById('f-judul').value,
      isi: document.getElementById('f-isi').value,
      jadwal: document.getElementById('f-jadwal').value
    };
    if (!isi.judul || !isi.isi) { tampilPesan('Judul dan isi wajib diisi.'); return; }
    await api('/api/drafts', 'POST', isi);
    document.getElementById('f-judul').value = '';
    document.getElementById('f-isi').value = '';
    document.getElementById('f-jadwal').value = '';
    tampilPesan('Draf ditambahkan');
    tabAktif = 'menunggu';
    muat();
  }

  muat();
</script>
</body>
</html>`;

// ---------- Fungsi bantu ----------
function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8' }
  });
}

const STATUS_BOLEH = ['menunggu', 'revisi', 'disetujui', 'ditolak'];

// =====================================================
// KARYAWAN AI (Langkah 2)
// Dua peran: "Riset ide" (Sari) dan "Penulis" (Raka).
// Mereka memanggil AI lewat API yang kompatibel dengan OpenAI.
// Alamat API dan daftar model bisa diganti lewat Variable di Cloudflare:
//   BASE_URL  (default: OpenRouter)
//   MODELS    (daftar model dipisah koma, dicoba berurutan)
// =====================================================

// EDIT BAGIAN INI kalau info usahamu berubah. Ini yang dibaca AI sebagai bahan.
const PROFIL_USAHA = `
Nama usaha: Nafa Digital (nafadigitalstore.web.id).
Jual: produk digital siap pakai untuk pelaku UMKM dan kreator, sekitar 50 produk, harga mulai Rp25 ribu.
Ada artikel/panduan di website, termasuk tema persiapan Ramadhan untuk toko online.
Audiens: pemilik toko online kecil, UMKM, kreator pemula di Indonesia.
Tujuan konten: memberi tips yang berguna, lalu mengajak orang melihat produk di nafadigitalstore.web.id.
`;

const ATURAN_TULIS = `
Aturan wajib:
- Bahasa Indonesia santai, jelas, tidak lebay.
- Jangan mengarang testimoni, angka penjualan, diskon, atau nama produk yang tidak ada di profil.
- Jangan menjanjikan hasil atau penghasilan tertentu.
- Satu ajakan di akhir: lihat produk di nafadigitalstore.web.id.
- Threads: maksimal 450 karakter. Instagram: caption pendek + 3 sampai 5 hashtag. TikTok: naskah video singkat maksimal 100 kata.
`;

// Model gratis yang dicoba berurutan. Daftar model gratis sering berganti,
// jadi kalau semua gagal, kode akan mencari model ':free' lain secara otomatis.
const MODEL_BAWAAN = [
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'baidu/ernie-5.5-flash-preview:free'
];

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const PLATFORM_BOLEH = ['Threads', 'Instagram', 'TikTok'];

// Jadwal otomatis: mulai besok, jam 19:00 / 12:00 / 19:00 (WIB).
function jadwalKe(urutan) {
  const d = new Date(Date.now() + 7 * 3600 * 1000 + (urutan + 1) * 86400 * 1000);
  const jam = ['19:00', '12:00', '19:00'][urutan % 3];
  return HARI[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + jam;
}

// Satu kali panggilan ke satu model.
async function cobaModel(env, base, model, pesan) {
  const res = await fetch(base + '/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': 'Bearer ' + env.OPENROUTER_API_KEY,
      'HTTP-Referer': 'https://nafadigitalstore.web.id',
      'X-Title': 'NAFA Agent'
    },
    body: JSON.stringify({ model: model, messages: pesan, temperature: 0.8, max_tokens: 1800 })
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(model + ' -> HTTP ' + res.status + ' ' + t.slice(0, 120));
  }
  const data = await res.json();
  const teks = data && data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content : '';
  if (!teks || !String(teks).trim()) throw new Error(model + ' -> jawaban kosong');
  // Buang blok <think>...</think> kalau modelnya menulis proses berpikir.
  return String(teks).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

// Mencoba beberapa model berurutan sampai ada yang berhasil.
async function panggilAI(env, pesan, validasi) {
  if (!env.OPENROUTER_API_KEY) throw new Error('Secret OPENROUTER_API_KEY belum dipasang');
  const base = (env.BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/$/, '');
  const daftar = (env.MODELS ? env.MODELS.split(',') : MODEL_BAWAAN)
    .map(function (s) { return s.trim(); }).filter(Boolean);
  const galat = [];
  let sudahCari = false;

  for (let i = 0; i < daftar.length && i < 6; i++) {
    try {
      const teks = await cobaModel(env, base, daftar[i], pesan);
      return validasi ? validasi(teks) : teks;
    } catch (e) {
      galat.push(String(e.message || e).slice(0, 160));
    }
    // Kalau semua model di daftar gagal, cari model gratis lain dari katalog.
    if (i === daftar.length - 1 && !sudahCari) {
      sudahCari = true;
      try {
        const kat = await (await fetch(base + '/models')).json();
        const tambahan = (kat.data || [])
          .map(function (m) { return m.id; })
          .filter(function (id) {
            return id && id.endsWith(':free') && !daftar.includes(id) && !/vl|vision|embed|image/i.test(id);
          })
          .slice(0, 3);
        tambahan.forEach(function (id) { daftar.push(id); });
      } catch (e) { /* abaikan, lanjut ke hasil galat */ }
    }
  }
  throw new Error('Semua model gagal. ' + galat.join(' | '));
}

// Mengambil array JSON dari jawaban AI (kadang dibungkus teks lain).
function ambilArray(teks) {
  const a = teks.indexOf('[');
  const b = teks.lastIndexOf(']');
  if (a === -1 || b === -1) throw new Error('jawaban bukan JSON');
  const arr = JSON.parse(teks.slice(a, b + 1));
  if (!Array.isArray(arr) || arr.length === 0) throw new Error('JSON kosong');
  return arr;
}

// ---- Karyawan 1: Sari, Riset ide ----
async function risetIde(env, judulLama) {
  const pesan = [
    { role: 'system', content: 'Kamu Sari, periset ide konten media sosial. ' + PROFIL_USAHA },
    { role: 'user', content:
      'Buat 3 ide konten baru untuk minggu ini. Hindari tema yang mirip dengan judul lama ini:\n' +
      (judulLama.length ? judulLama.join('\n') : '(belum ada)') + '\n\n' +
      'Platform yang boleh dipilih: Threads, Instagram, TikTok. Campur platformnya.\n' +
      'Balas HANYA dengan array JSON tanpa teks lain, format:\n' +
      '[{"platform":"Threads","topik":"...","sudut":"satu kalimat sudut pandang"}]' }
  ];
  return panggilAI(env, pesan, ambilArray);
}

// ---- Karyawan 2: Raka, Penulis ----
async function tulisDraf(env, ide) {
  const pesan = [
    { role: 'system', content: 'Kamu Raka, penulis konten media sosial. ' + PROFIL_USAHA + ATURAN_TULIS },
    { role: 'user', content:
      'Tulis satu draf untuk setiap ide berikut:\n' + JSON.stringify(ide) + '\n\n' +
      'Balas HANYA dengan array JSON tanpa teks lain, urutannya sama, format:\n' +
      '[{"platform":"Threads","judul":"judul singkat untuk admin","isi":"isi lengkap siap posting"}]' }
  ];
  return panggilAI(env, pesan, ambilArray);
}

// ---- Raka menulis ulang draf sesuai catatan revisi ----
async function revisiDraf(env, draf) {
  const pesan = [
    { role: 'system', content: 'Kamu Raka, penulis konten media sosial. ' + PROFIL_USAHA + ATURAN_TULIS },
    { role: 'user', content:
      'Tulis ulang draf ' + draf.platform + ' ini sesuai catatan dari bos.\n\n' +
      'DRAF LAMA:\n' + draf.isi + '\n\nCATATAN BOS:\n' + draf.catatan + '\n\n' +
      'Balas HANYA dengan teks draf barunya, tanpa pembuka atau penjelasan.' }
  ];
  return panggilAI(env, pesan, function (t) { return t.replace(/^```\w*\n?|```$/g, '').trim(); });
}

// ---- Alur kerja tim: dipanggil oleh jadwal otomatis atau tombol ----
async function jalankanTim(env) {
  const h = { revisi: 0, baru: 0, galat: [], dilewati: false };

  // 1) Draf yang minta revisi ditulis ulang lebih dulu (maksimal 3 per putaran).
  const rev = await env.DB
    .prepare("SELECT * FROM drafts WHERE status = 'revisi' AND catatan != '' ORDER BY id LIMIT 3")
    .all();
  for (const d of rev.results) {
    try {
      const isiBaru = await revisiDraf(env, d);
      await env.DB
        .prepare("UPDATE drafts SET isi = ?, status = 'menunggu', catatan = ?, diubah = datetime('now') WHERE id = ?")
        .bind(isiBaru, 'Sudah direvisi sesuai: ' + d.catatan, d.id)
        .run();
      h.revisi++;
    } catch (e) {
      h.galat.push('Revisi #' + d.id + ': ' + String(e.message || e).slice(0, 200));
    }
  }

  // 2) Buat draf baru, tapi hanya kalau antrean belum menumpuk.
  const antre = await env.DB.prepare("SELECT COUNT(*) AS n FROM drafts WHERE status = 'menunggu'").first();
  if (antre && antre.n >= 6) {
    h.dilewati = true;
  } else {
    try {
      const lama = await env.DB.prepare('SELECT judul FROM drafts ORDER BY id DESC LIMIT 20').all();
      const ide = await risetIde(env, lama.results.map(function (r) { return r.judul; }));
      const draf = await tulisDraf(env, ide.slice(0, 3));
      for (let i = 0; i < draf.length && i < 3; i++) {
        const x = draf[i] || {};
        if (!x.isi) continue;
        const platform = PLATFORM_BOLEH.includes(x.platform) ? x.platform : 'Threads';
        await env.DB
          .prepare('INSERT INTO drafts (platform, judul, isi, jadwal) VALUES (?, ?, ?, ?)')
          .bind(platform, String(x.judul || 'Tanpa judul').slice(0, 120), String(x.isi), jadwalKe(i))
          .run();
        h.baru++;
      }
    } catch (e) {
      h.galat.push('Draf baru: ' + String(e.message || e).slice(0, 300));
    }
  }
  return h;
}

function ringkas(h) {
  let t = h.baru + ' draf baru, ' + h.revisi + ' revisi selesai.';
  if (h.dilewati) t += ' Draf baru dilewati karena antrean menunggu sudah 6 atau lebih.';
  if (h.galat.length) t += ' Ada masalah: ' + h.galat[0];
  return t;
}

// ---------- Pintu masuk Worker ----------
export default {
  // Dijalankan otomatis oleh jadwal Cron (lihat wrangler.toml)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      jalankanTim(env).then(function (h) { console.log(ringkas(h)); })
    );
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // 1) Halaman utama
    if (request.method === 'GET' && path === '/') {
      return new Response(HALAMAN, {
        headers: { 'content-type': 'text/html; charset=utf-8' }
      });
    }

    // 2) Semua yang diawali /api/ wajib pakai password
    if (path.startsWith('/api/')) {
      if (!env.ADMIN_PASSWORD || request.headers.get('x-pass') !== env.ADMIN_PASSWORD) {
        return json({ error: 'Password salah' }, 401);
      }

      // Ambil daftar draf (bisa disaring dengan ?status=menunggu)
      if (request.method === 'GET' && path === '/api/drafts') {
        const status = url.searchParams.get('status') || 'menunggu';
        const hasil = await env.DB
          .prepare('SELECT * FROM drafts WHERE status = ? ORDER BY id DESC LIMIT 100')
          .bind(status)
          .all();
        return json({ drafts: hasil.results });
      }

      // Tambah draf baru (nanti dipakai juga oleh karyawan AI)
      if (request.method === 'POST' && path === '/api/drafts') {
        const b = await request.json();
        await env.DB
          .prepare('INSERT INTO drafts (platform, judul, isi, jadwal) VALUES (?, ?, ?, ?)')
          .bind(b.platform || 'Threads', b.judul || '', b.isi || '', b.jadwal || '')
          .run();
        return json({ ok: true });
      }

      // Menyuruh tim AI bekerja sekarang (tombol di halaman)
      if (request.method === 'POST' && path === '/api/jalankan') {
        const h = await jalankanTim(env);
        return json({ pesan: ringkas(h), detail: h });
      }

      // Ubah status draf: /api/drafts/12
      const cocok = path.match(/^\/api\/drafts\/(\d+)$/);
      if (request.method === 'POST' && cocok) {
        const b = await request.json();
        if (!STATUS_BOLEH.includes(b.status)) {
          return json({ error: 'Status tidak dikenal' }, 400);
        }
        await env.DB
          .prepare("UPDATE drafts SET status = ?, catatan = ?, diubah = datetime('now') WHERE id = ?")
          .bind(b.status, b.catatan || '', Number(cocok[1]))
          .run();
        return json({ ok: true });
      }
    }

    return new Response('Tidak ditemukan', { status: 404 });
  }
};
