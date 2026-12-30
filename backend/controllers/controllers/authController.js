const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
exports.login = async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password)
    return res.status(400).json({ message: 'Username dan password wajib diisi' });
  const user = await User.findOne({ username, deletedAt: null });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ message: 'Username atau password salah' });
  const token = jwt.sign({ id: user.id, role: user.role, wargaId: user.wargaId }, process.env.JWT_SECRET, { expiresIn: '2h' });
  res.cookie('token', token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
  res.json({ role: user.role });
};
exports.logout = (req, res) => res.clearCookie('token').json({ message: 'Berhasil logout' });
