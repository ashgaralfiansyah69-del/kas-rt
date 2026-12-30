const $ = (id) => document.getElementById(id);
const form = $('form'), formSaldo = $('formSaldo');
const rp = (n) => 'Rp ' + n.toLocaleString('id-ID');
let editId = null, grafik;
function tampil(teks, tipe = 'success') { $('pesan').textContent = teks; $('pesan').className = 'alert alert-' + tipe; }

async function api(url, method = 'GET', body) {
  const res = await fetch('/api' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  if (res.status === 401) location.href = 'index.html';
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}
const aman = (fn) => async (e) => { e?.preventDefault(); try { await fn(); } catch (err) { tampil(err.message, 'danger'); } };

async function muat() {
  const d = await api('/laporan');
  const admin = d.role === 'bendahara';
  $('kelola').classList.toggle('d-none', !admin);
  $('ringkasan').replaceChildren(...[['Saldo Awal', d.saldoAwal], ['Pemasukan', d.masuk], ['Pengeluaran', d.keluar], ['Saldo Akhir', d.saldo]].map(([label, n]) => {
    const e = document.createElement('div'); e.className = 'col-6 col-md-3';
    const k = document.createElement('div'); k.className = 'card card-body'; k.textContent = label + ': ' + rp(n);
    e.append(k); return e;
  }));
  grafik?.destroy();
  grafik = new Chart($('grafik'), {
    type: 'bar',
    data: {
      labels: d.bulanan.map(b => b.bulan),
      datasets: [['Pemasukan', 'masuk'], ['Pengeluaran', 'keluar'], ['Saldo', 'saldo']].map(([label, k]) => ({ label, data: d.bulanan.map(b => b[k]) }))
    }
  });
  $('daftar').replaceChildren();
  d.pengeluaran.forEach(p => {
    const tr = $('daftar').insertRow();
    [p.tanggal.slice(0, 10), p.kategori, rp(p.nominal), p.keterangan || '-'].forEach(v => tr.insertCell().textContent = v);
    if (!admin) return;
    const td = tr.insertCell();
    const tombol = (label, warna, aksi) => {
      const b = document.createElement('button'); b.textContent = label; b.className = `btn btn-sm btn-${warna} me-1`;
      b.onclick = aman(aksi); td.append(b);
    };
    tombol('Ubah', 'warning', () => {
      editId = p._id;
      ['kategori', 'nominal', 'keterangan'].forEach(k => form.elements[k].value = p[k] || '');
      form.tanggal.value = p.tanggal.slice(0, 10);
    });
    tombol('Hapus', 'danger', async () => {
      if (!confirm('Hapus pengeluaran ini?')) return;
      await api('/pengeluaran/' + p._id, 'DELETE'); await muat(); tampil('Pengeluaran dihapus');
    });
  });
}

form.onsubmit = aman(async () => {
  const data = Object.fromEntries(new FormData(form));
  data.nominal = Number(data.nominal);
  await api(editId ? '/pengeluaran/' + editId : '/pengeluaran', editId ? 'PUT' : 'POST', data);
  form.reset(); await muat(); tampil('Pengeluaran disimpan');
});
form.onreset = () => { editId = null; };
formSaldo.onsubmit = aman(async () => {
  await api('/saldo-awal', 'PUT', { saldoAwal: Number(formSaldo.saldoAwal.value) });
  formSaldo.reset(); await muat(); tampil('Saldo awal disimpan');
});
aman(async () => { await muat(); tampil('Data terbaru', 'info'); })();
api('/libur')
  .then(d => $('libur').textContent = 'Libur terdekat: ' + d.map(h => `${h.tanggal} ${h.nama}`).join(', '))
  .catch(err => $('libur').textContent = err.message);
