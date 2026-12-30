const form = document.getElementById('form');
const pesan = document.getElementById('pesan');
const tombol = form.querySelector('button');
function tampil(teks, tipe) { pesan.textContent = teks; pesan.className = 'alert alert-' + tipe; }
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;            // validasi sisi client
  tombol.disabled = true; tombol.textContent = 'Memproses...';  // loading state
  try {
    const res = await fetch('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    if (data.role === 'bendahara') location.href = 'dashboard.html';
    else location.href = 'warga.html';
  } catch (err) { tampil(err.message, 'danger'); } // error state
  finally { tombol.disabled = false; tombol.textContent = 'Masuk'; }
});
