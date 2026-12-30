const { Tagihan, Pengeluaran, Pengaturan } = require('../models');

async function hitung() {
  const atur = await Pengaturan.findOne();
  const bayar = await Tagihan.find({ status: 'Terverifikasi', deletedAt: null }).lean();
  const daftar = await Pengeluaran.find({ deletedAt: null }).sort('-tanggal').lean();
  const jumlah = (a) => a.reduce((t, x) => t + x.nominal, 0);
  const saldoAwal = atur?.saldoAwal || 0, masuk = jumlah(bayar), keluar = jumlah(daftar);
  return { saldoAwal, masuk, keluar, saldo: saldoAwal + masuk - keluar, bayar, daftar };
}

exports.laporan = async (req, res) => {
  const { bayar, daftar, ...total } = await hitung();
  const bulan = {};
  const isi = (b) => bulan[b] ||= { bulan: b, masuk: 0, keluar: 0 };
  bayar.forEach(t => isi(t.periode).masuk += t.nominal);
  daftar.forEach(p => isi(p.tanggal.toISOString().slice(0, 7)).keluar += p.nominal);
  let saldo = total.saldoAwal;
  const bulanan = Object.values(bulan).sort((a, b) => a.bulan.localeCompare(b.bulan))
    .map(x => ({ ...x, saldo: saldo += x.masuk - x.keluar }));
  // Hanya ringkasan dan pengeluaran, tanpa data pribadi warga
  res.json({ role: req.user.role, ...total, bulanan, pengeluaran: daftar });
};

// Tambah (POST) dan ubah (PUT)
exports.simpan = async (req, res) => {
  const b = req.body || {};
  const data = { tanggal: new Date(b.tanggal), kategori: String(b.kategori || '').trim().slice(0, 50),
    nominal: b.nominal, keterangan: String(b.keterangan || '').trim().slice(0, 255) };
  if (isNaN(data.tanggal) || !data.kategori || !Number.isInteger(data.nominal) || data.nominal <= 0)
    return res.status(400).json({ message: 'Data pengeluaran tidak valid' });
  const lama = req.params.id && await Pengeluaran.findOne({ _id: req.params.id, deletedAt: null });
  if (req.params.id && !lama) return res.status(404).json({ message: 'Data tidak ditemukan' });
  const { saldo } = await hitung();
  if (data.nominal > saldo + (lama?.nominal || 0)) return res.status(400).json({ message: 'Pengeluaran melebihi saldo' });
  if (lama) await lama.set(data).save();
  else await Pengeluaran.create(data);
  res.status(lama ? 200 : 201).json({ message: 'Pengeluaran disimpan' });
};

exports.hapus = async (req, res) => {
  const r = await Pengeluaran.updateOne({ _id: req.params.id, deletedAt: null }, { deletedAt: new Date() });
  if (!r.matchedCount) return res.status(404).json({ message: 'Data tidak ditemukan' });
  res.json({ message: 'Pengeluaran dihapus' });
};

exports.saldoAwal = async (req, res) => {
  const n = req.body?.saldoAwal;
  if (!Number.isInteger(n) || n < 0) return res.status(400).json({ message: 'Saldo awal tidak valid' });
  const k = await hitung();
  if (n + k.masuk - k.keluar < 0) return res.status(400).json({ message: 'Saldo akhir akan menjadi minus' });
  await Pengaturan.updateOne({}, { saldoAwal: n }, { upsert: true });
  res.json({ message: 'Saldo awal disimpan' });
};
