const $ = (id) => document.getElementById(id);
const formWarga = $('formWarga'), formTagihan = $('formTagihan');
let editId = null;

function tampil(teks, tipe = 'success') { $('pesan').textContent = teks; $('pesan').className = 'alert alert-' + tipe; }

async function api(url, method = 'GET', body) {
  $('loading').classList.remove('d-none');
  try {
    const res = await fetch('/api' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    if (res.status === 401 || res.status === 403) location.href = 'index.html';
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    return data;
  } finally { $('loading').classList.add('d-none'); }
}

// Menjalankan aksi dan menampilkan error bila gagal
const aman = (fn) => async (e) => { e?.preventDefault(); try { await fn(); } catch (err) { tampil(err.message, 'danger'); } };

// textContent dipakai agar aman dari XSS
function baris(tbody, isi, tombol) {
  const tr = tbody.insertRow();
  isi.forEach(v => tr.insertCell().textContent = v);
  const td = tr.insertCell();
  tombol.forEach(([label, warna, aksi]) => {
    const b = document.createElement('button');
    b.textContent = label; b.className = `btn btn-sm btn-${warna} me-1`; b.onclick = aman(aksi);
    td.append(b);
  });
}

async function muatWarga() {
  const data = await api('/warga');
  $('warga').replaceChildren();
  data.forEach(w => baris($('warga'), [w.blok, w.nama_kk, w.telepon || '-'], [
    ['Ubah', 'warning', () => {
      editId = w._id;
      ['blok', 'nama_kk', 'telepon'].forEach(k => formWarga.elements[k].value = w[k] || '');
    }],
    ['Akun', 'info', async () => {
      const password = prompt('Password akun ' + w.blok + ' (minimal 8 karakter)');
      if (password) tampil((await api('/warga/' + w._id + '/akun', 'POST', { password })).message);
    }],
    ['Hapus', 'danger', async () => {
      if (!confirm('Hapus ' + w.nama_kk + '?')) return;
      await api('/warga/' + w._id, 'DELETE'); tampil('Warga dihapus'); await muatSemua();
    }]
  ]));
}

function tombolVerifikasi(t) {
  const kirim = async (setuju, alasan) => {
    tampil((await api('/tagihan/' + t._id + '/verifikasi', 'PATCH', { setuju, alasan })).message); await muatTagihan();
  };
  return [
    ['Bukti', 'primary', () => window.open('/api/tagihan/' + t._id + '/bukti')],
    ['Setujui', 'success', () => kirim(true)],
    ['Tolak', 'danger', async () => { const a = prompt('Alasan penolakan'); if (a) await kirim(false, a); }]
  ];
}

async function muatTagihan() {
  const data = await api('/tagihan?periode=' + formTagihan.periode.value);
  $('tagihan').replaceChildren();
  const kata = $('cari').value.toLowerCase(), status = $('status').value;
  data.filter(t => (!status || t.status === status) && `${t.wargaId.blok} ${t.wargaId.nama_kk}`.toLowerCase().includes(kata))
    .forEach(t => baris($('tagihan'), [t.wargaId.blok, t.wargaId.nama_kk, 'Rp ' + t.nominal.toLocaleString('id-ID'), t.status],
    t.status === 'Belum Bayar' ? [['Hapus', 'danger', async () => {
      if (!confirm('Hapus tagihan ini?')) return;
      await api('/tagihan/' + t._id, 'DELETE'); tampil('Tagihan dihapus'); await muatTagihan();
    }]] : t.status === 'Menunggu Verifikasi' ? tombolVerifikasi(t) : []));
}

const muatSemua = async () => { await muatWarga(); await muatTagihan(); };

formWarga.onsubmit = aman(async () => {
  const data = Object.fromEntries(new FormData(formWarga));
  const hasil = await api(editId ? '/warga/' + editId : '/warga', editId ? 'PUT' : 'POST', data);
  formWarga.reset(); tampil(hasil.message); await muatSemua();
});
formWarga.onreset = () => { editId = null; };
formTagihan.onsubmit = aman(async () => {
  const hasil = await api('/tagihan', 'POST', { periode: formTagihan.periode.value, nominal: Number(formTagihan.nominal.value) });
  tampil(hasil.message); await muatTagihan();
});
formTagihan.periode.onchange = $('status').onchange = $('cari').onchange = aman(muatTagihan);
$('keluar').onclick = aman(async () => { await api('/logout', 'POST'); location.href = 'index.html'; });

formTagihan.periode.value = new Date().toISOString().slice(0, 7);
aman(muatSemua)();
