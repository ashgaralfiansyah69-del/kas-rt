const pesan = document.getElementById('pesan'), daftar = document.getElementById('daftar');
function tampil(teks, tipe = 'success') { pesan.textContent = teks; pesan.className = 'alert alert-' + tipe; }

async function api(url, opsi) {
  const res = await fetch('/api' + url, opsi);
  if (res.status === 401) location.href = 'index.html';
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}

function el(tag, teks, kelas = '') {
  const e = document.createElement(tag); e.textContent = teks; e.className = kelas; return e;
}

async function muat() {
  const data = await api('/saya/tagihan');
  daftar.replaceChildren();
  for (const t of data) {
    const kartu = el('div', '', 'card card-body mb-2');
    kartu.append(el('strong', `${t.periode} - Rp ${t.nominal.toLocaleString('id-ID')}`),
      el('div', t.status + (t.alasan ? ': ' + t.alasan : '')));
    if (t.status === 'Belum Bayar' || t.status === 'Ditolak') {
      const input = el('input', '', 'form-control mt-2');
      input.type = 'file'; input.accept = 'image/png,image/jpeg';
      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        // validasi sisi client
        if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2 * 1024 * 1024)
          return tampil('File harus JPG/PNG, maksimal 2 MB', 'danger');
        input.disabled = true; tampil('Mengunggah...', 'info');
        try {
          await api(`/saya/tagihan/${t._id}/bukti`, { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
          await muat(); tampil('Bukti terkirim');
        } catch (err) { input.disabled = false; tampil(err.message, 'danger'); }
      };
      kartu.append(input);
    }
    daftar.append(kartu);
  }
}

document.getElementById('keluar').onclick = async () => {
  try { await api('/logout', { method: 'POST' }); location.href = 'index.html'; }
  catch (err) { tampil(err.message, 'danger'); }
};
muat().then(() => tampil(daftar.children.length ? 'Pilih file untuk mengunggah bukti transfer' : 'Belum ada tagihan', 'info'))
  .catch(err => tampil(err.message, 'danger'));
