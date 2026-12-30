require('dotenv').config();
const express = require('express');
const path = require('path');
const connect = require('./config/db');
const app = express();
app.use(express.json(), require('cookie-parser')());
app.use(express.static(path.join(__dirname, '../public'))); // Vercel melayani public/ sendiri
app.get('/', (req, res) => res.redirect('/index.html'));

// Sambungkan database sekali, lalu dipakai ulang
let koneksi;
app.use('/api', async (req, res, next) => {
  koneksi ||= connect().catch((e) => { koneksi = null; throw e; });
  await koneksi;
  next();
}, require('./routes'));

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Ukuran file maksimal 2 MB' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'ID tidak valid' });
  if (err.code === 11000) return res.status(409).json({ message: 'Data sudah ada' });
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan server' });
});
module.exports = app;
