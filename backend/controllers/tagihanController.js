const { Tagihan, Warga } = require('../models');
const PERIODE = /^\d{4}-(0[1-9]|1[0-2])$/;

exports.list = async (req, res) => {
  const { periode } = req.query;
  if (!PERIODE.test(periode)) return res.status(400).json({ message: 'Periode tidak valid' });
  const data = await Tagihan.find({ periode, deletedAt: null })
    .populate({ path: 'wargaId', match: { deletedAt: null }, select: 'blok nama_kk' }).lean();
  res.json(data.filter(t => t.wargaId));
};

// Membuat tagihan untuk semua warga aktif, tanpa duplikat
exports.generate = async (req, res) => {
  const { periode, nominal } = req.body || {};
  if (!PERIODE.test(periode) || !Number.isInteger(nominal) || nominal <= 0)
    return res.status(400).json({ message: 'Periode atau nominal tidak valid' });
  const warga = await Warga.find({ deletedAt: null });
  let jumlah = 0;
  for (const w of warga) {
    const r = await Tagihan.updateOne({ wargaId: w._id, periode },
      { $setOnInsert: { nominal, status: 'Belum Bayar' } }, { upsert: true });
    jumlah += r.upsertedCount;
  }
  res.status(201).json({ message: jumlah + ' tagihan baru dibuat' });
};

// Soft delete, hanya untuk tagihan yang belum dibayar
exports.remove = async (req, res) => {
  const r = await Tagihan.updateOne({ _id: req.params.id, status: 'Belum Bayar', deletedAt: null }, { deletedAt: new Date() });
  if (!r.matchedCount) return res.status(404).json({ message: 'Tagihan tidak bisa dihapus' });
  res.json({ message: 'Tagihan dihapus' });
};
