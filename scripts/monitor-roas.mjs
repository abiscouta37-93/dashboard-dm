// Mengolah tab "rekap_monitor_roas": satu baris per tanggal, akun iklan, dan program.
// Hasilnya hanya angka gabungan (biaya iklan, donasi, jumlah purchase). Tidak ada data pribadi donatur.
const BLN = {jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,ags:8,agt:8,aug:8,sep:9,okt:10,oct:10,nov:11,des:12,dec:12};
const angka = s => Number(String(s ?? '').replace(/[, ]/g, '')) || 0;

// Terima "1 Dec 2026" maupun "2-Dec-2026"; hasilnya 2026-12-01.
export const tanggalMonitor = s => {
  const m = /^(\d{1,2})[\s-]+([A-Za-z]{3,})[\s-]+(\d{4})$/.exec(String(s || '').trim());
  const b = m && BLN[m[2].slice(0, 3).toLowerCase()];
  return b ? `${m[3]}-${String(b).padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
};

export function olahMonitor(baris) {
  const kepala = baris[0] || [];
  const kol = n => { const i = kepala.indexOf(n); if (i < 0) throw new Error(`Kolom "${n}" tidak ada di tab rekap_monitor_roas`); return i; };
  const [t, a, p, u, b, d] = ['Tanggal', 'Account name', 'Program', 'Purchase', 'Ads Spend', 'Total Donasi'].map(kol);
  const rows = baris.slice(1).map(r => {
    const tgl = tanggalMonitor(r[t]);
    if (!tgl || !(r[a] || '').trim()) return null;
    return {tgl, b: +tgl.slice(5, 7), akun: r[a].trim(), program: (r[p] || '').trim(), purchase: angka(r[u]), biaya: angka(r[b]), donasi: angka(r[d])};
  }).filter(Boolean).sort((x, y) => x.tgl.localeCompare(y.tgl) || x.akun.localeCompare(y.akun) || x.program.localeCompare(y.program));
  if (!rows.length) throw new Error('Tab rekap_monitor_roas tidak berisi baris yang bisa dibaca');
  return {sampai: rows.at(-1).tgl, baris: rows};
}
