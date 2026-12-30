const Warga = require('../models/wargaModel');
// Validasi sisi server
function validasi(body = {}) {
  const data = [body.blok, body.nama_kk, body.telepon || ''].map(v => String(v ?? '').trim());
  const [blok, nama, telp] = data;
  if (!blok || blok.length > 10 || !nama || nama.length > 100 || !/^[0-9+]{0,20}$/.test(telp)) return null;
  return data;
}
const salah = (res) => res.status(400).json({ message: 'Data tidak valid' });
const hasil = (res, r) => r.affectedRows ? res.json({ message: 'Berhasil' }) : res.status(404).json({ message: 'Data tidak ditemukan' });
exports.list = async (req, res) => res.json(await Warga.all());
exports.create = async (req, res) => {
  const d = validasi(req.body); if (!d) return salah(res);
  await Warga.create(d); res.status(201).json({ message: 'Warga ditambahkan' });
};
exports.update = async (req, res) => {
  const d = validasi(req.body); if (!d) return salah(res);
  hasil(res, await Warga.update(req.params.id, d));
};
exports.remove = async (req, res) => hasil(res, await Warga.softDelete(req.params.id));
