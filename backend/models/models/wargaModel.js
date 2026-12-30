const { Warga } = require('./index');
const data = ([blok, nama_kk, telepon]) => ({ blok, nama_kk, telepon });
const ubah = async (id, isi) => {
  const r = await Warga.updateOne({ _id: id, deletedAt: null }, isi, { runValidators: true });
  return { affectedRows: r.matchedCount };
};
exports.all = () => Warga.find({ deletedAt: null }).sort('blok').select('blok nama_kk telepon').lean();
exports.create = (w) => Warga.create(data(w));
exports.update = (id, w) => ubah(id, data(w));
exports.softDelete = (id) => ubah(id, { deletedAt: new Date() });
