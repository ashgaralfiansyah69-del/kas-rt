const jwt = require('jsonwebtoken');
// Cek login (401) lalu cek peran (403)
module.exports = (role) => (req, res, next) => {
  try { req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET); }
  catch { return res.status(401).json({ message: 'Silakan login dulu' }); }
  if (role && req.user.role !== role) return res.status(403).json({ message: 'Akses ditolak' });
  next();
};
