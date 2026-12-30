// Titik masuk aplikasi (dipakai di laptop dan di Vercel)
require('express');
const app = require('./backend/server');
if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 3000, () => console.log('Server berjalan'));
}
module.exports = app;
