const { Schema, model } = require('mongoose');
// deletedAt: null berarti data masih aktif (soft delete)
const buat = (nama, fields) => model(nama, new Schema({ ...fields, deletedAt: { type: Date, default: null } }, { timestamps: true }));
const ref = (nama) => ({ type: Schema.Types.ObjectId, ref: nama });
const wajib = (type, extra = {}) => ({ type, required: true, ...extra });

exports.Warga = buat('Warga', {
  blok: wajib(String, { unique: true, maxlength: 10 }),
  nama_kk: wajib(String, { maxlength: 100 }),
  telepon: String,
  status_hunian: { type: String, enum: ['Dihuni', 'Kosong'], default: 'Dihuni' }
});
exports.User = buat('User', {
  username: wajib(String, { unique: true }),
  passwordHash: wajib(String),
  role: wajib(String, { enum: ['bendahara', 'warga'] }),
  wargaId: ref('Warga')
});
const tagihan = new Schema({
  wargaId: { ...ref('Warga'), required: true },
  periode: wajib(String), // contoh: 2026-12
  nominal: wajib(Number, { min: 1 }),
  status: { type: String, enum: ['Belum Bayar', 'Menunggu Verifikasi', 'Terverifikasi', 'Ditolak'], default: 'Belum Bayar' },
  deletedAt: { type: Date, default: null }
}, { timestamps: true });
tagihan.index({ wargaId: 1, periode: 1 }, { unique: true }); // cegah tagihan ganda
exports.Tagihan = model('Tagihan', tagihan);
exports.Pembayaran = buat('Pembayaran', { tagihanId: { ...ref('Tagihan'), required: true }, bukti: wajib(Buffer), tipe: wajib(String), alasanTolak: String });
exports.Pengeluaran = buat('Pengeluaran', { tanggal: wajib(Date), kategori: wajib(String), nominal: wajib(Number, { min: 1 }), keterangan: String });
exports.Pengaturan = model('Pengaturan', new Schema({ saldoAwal: { type: Number, default: 0 } }));
