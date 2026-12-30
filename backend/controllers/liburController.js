// External API publik: Nager.Date (tanpa API key)
async function ambil(tahun) {
  const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${tahun}/ID`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error('API libur gagal: ' + res.status);
  return res.json();
}

exports.libur = async (req, res) => {
  try {
    // Waktu Indonesia (WIB)
    const hariIni = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const tahun = Number(hariIni.slice(0, 4));
    const hasil = await Promise.all([ambil(tahun), ambil(tahun + 1)]);
    res.json(hasil.flat().filter(h => h.date >= hariIni).slice(0, 3)
      .map(h => ({ tanggal: h.date, nama: h.localName })));
  } catch (err) {
    console.error(err.message);
    res.status(502).json({ message: 'Info hari libur sedang tidak tersedia' });
  }
};
