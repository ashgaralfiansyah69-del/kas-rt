require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
app.use(express.json(), require('cookie-parser')());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/api', require('./routes'));
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Ukuran file maksimal 2 MB' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'ID tidak valid' });
  if (err.code === 11000) return res.status(409).json({ message: 'Data sudah ada' });
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan server' });
});
require('./config/db')()
  .then(() => app.listen(process.env.PORT || 3000, () => console.log('Server berjalan')))
  .catch((e) => { console.error('Gagal konek MongoDB:', e.message); process.exit(1); });
