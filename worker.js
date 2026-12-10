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
    setTimeout(function () { el.style.display = 'none'; }, 2500);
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

// ---------- Pintu masuk Worker ----------
export default {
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
