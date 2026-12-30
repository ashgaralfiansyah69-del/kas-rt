const bcrypt = require('bcrypt');
const { Warga, User, Tagihan, Pembayaran } = require('../models');

// Bendahara membuat/mengganti akun warga (username = blok)
exports.buatAkun = async (req, res) => {
  const { password } = req.body || {};
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ message: 'Password minimal 8 karakter' });
  const w = await Warga.findOne({ _id: req.params.id, deletedAt: null });
  if (!w) return res.status(404).json({ message: 'Warga tidak ditemukan' });
  const username = w.blok.toLowerCase();
  await User.updateOne({ username, role: 'warga' },
    { passwordHash: await bcrypt.hash(password, 10), wargaId: w._id, deletedAt: null }, { upsert: true });
  res.json({ message: 'Akun siap. Username: ' + username });
};

const aktif = (req) => Warga.exists({ _id: req.user.wargaId, deletedAt: null });

exports.tagihanSaya = async (req, res) => {
  if (!await aktif(req)) return res.status(403).json({ message: 'Akun tidak aktif' });
  const data = await Tagihan.find({ wargaId: req.user.wargaId, deletedAt: null }).sort('-periode').lean();
  for (const t of data) {
    if (t.status !== 'Ditolak') continue;
    const p = await Pembayaran.findOne({ tagihanId: t._id }).sort('-createdAt').select('alasanTolak');
    t.alasan = p?.alasanTolak;
  }
  res.json(data);
};

// Cek isi file (bukan hanya namanya): PNG atau JPG
const jenis = (b) => b.subarray(0, 4).toString('hex') === '89504e47' ? 'image/png'
  : b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'image/jpeg' : null;

exports.unggah = async (req, res) => {
  const tipe = Buffer.isBuffer(req.body) && jenis(req.body);
  if (!tipe) return res.status(400).json({ message: 'File harus JPG atau PNG' });
  if (!await aktif(req)) return res.status(403).json({ message: 'Akun tidak aktif' });
  // Filter wargaId mencegah warga mengisi tagihan milik orang lain
  const t = await Tagihan.findOneAndUpdate(
    { _id: req.params.id, wargaId: req.user.wargaId, deletedAt: null, status: { $in: ['Belum Bayar', 'Ditolak'] } },
    { status: 'Menunggu Verifikasi' });
  if (!t) return res.status(409).json({ message: 'Tagihan tidak bisa dibayar' });
  await Pembayaran.create({ tagihanId: t._id, bukti: req.body, tipe });
  res.status(201).json({ message: 'Bukti terkirim' });
};

exports.lihatBukti = async (req, res) => {
  const p = await Pembayaran.findOne({ tagihanId: req.params.id, deletedAt: null }).sort('-createdAt');
  if (!p) return res.status(404).json({ message: 'Bukti tidak ada' });
  res.type(p.tipe).send(p.bukti);
};

exports.verifikasi = async (req, res) => {
  const setuju = req.body?.setuju === true;
  const alasan = String(req.body?.alasan || '').trim().slice(0, 200);
  if (!setuju && !alasan) return res.status(400).json({ message: 'Alasan penolakan wajib diisi' });
  const t = await Tagihan.findOneAndUpdate({ _id: req.params.id, status: 'Menunggu Verifikasi', deletedAt: null },
    { status: setuju ? 'Terverifikasi' : 'Ditolak' });
  if (!t) return res.status(409).json({ message: 'Tagihan tidak menunggu verifikasi' });
  if (!setuju) await Pembayaran.findOneAndUpdate({ tagihanId: t._id }, { alasanTolak: alasan }, { sort: { createdAt: -1 } });
  res.json({ message: setuju ? 'Pembayaran disetujui' : 'Pembayaran ditolak' });
};
