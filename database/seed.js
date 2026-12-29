// Membuat akun bendahara pertama (password di-hash)
require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connect = require('../backend/config/db');
const { User } = require('../backend/models');
(async () => {
  if (!process.env.ADMIN_PASSWORD) throw new Error('Isi ADMIN_PASSWORD di .env');
  await connect();
  await User.create({ username: 'bendahara', role: 'bendahara', passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10) });
  console.log('Akun "bendahara" dibuat');
  await mongoose.disconnect();
})();
