// Mengolah tab "rekap_odoo_2026": rekap angka gabungan dari Odoo (per bulan dan status, program, metode).
// Tab ini hanya berisi angka gabungan, tanpa data pribadi donatur.
const angka = s => Number(String(s ?? '').replace(/[, ]/g, '')) || 0;
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

export function olahOdoo(v) {
  const sel = (r, i) => String((r || [])[i] ?? '').trim();
  const cari = awal => v.findIndex(r => sel(r, 0).startsWith(awal));
  const [i1, i2, i3] = ['1.', '2.', '3.'].map(cari);
  if ([i1, i2, i3].some(i => i < 0)) throw new Error('Tab rekap_odoo_2026: judul bagian 1, 2, atau 3 tidak ditemukan');
  const info = k => sel(v.find(r => sel(r, 0) === k), 1);
  const bagian = (dari, sampai) => v.slice(dari + 2, sampai).filter(r => sel(r, 0) && !sel(r, 0).startsWith('Catatan') && r.length > 1);
  const bulan = bagian(i1, i2).filter(r => BULAN.includes(sel(r, 0))).map(r => ({
    b: BULAN.indexOf(sel(r, 0)) + 1, ck_trx: angka(r[1]), ck: angka(r[2]), ex_trx: angka(r[3]), ex: angka(r[4]), pd_trx: angka(r[5]), pd: angka(r[6])}));
  const daftar = (a, z) => bagian(a, z).filter(r => !sel(r, 0).startsWith('Total')).map(r => ({nama: sel(r, 0), trx: angka(r[1]), nominal: angka(r[2])}));
  const program = daftar(i2, i3), metode = daftar(i3, v.length);
  if (!bulan.length || !program.length || !metode.length) throw new Error('Tab rekap_odoo_2026 tidak berisi baris yang bisa dibaca');
  return {sumber: info('Sumber'), diambil: info('Diambil'), kolom_tanggal: info('Kolom tanggal'), filter: info('Filter aktif'), awal: info('Tanggal paling awal'), akhir: info('Tanggal paling akhir'), catatan: info('Catatan'), bulan, program, metode};
}
