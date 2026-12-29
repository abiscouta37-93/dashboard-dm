// Mengambil data dari Google Sheet, menjumlahkannya, lalu menulis site/data/data.json.
// Hasilnya hanya angka gabungan. Kolom nama, nomor HP, email, dan ID transaksi tidak pernah diminta.
//
//   node scripts/ambil-data.mjs               -> dari Google Sheet (perlu GOOGLE_SERVICE_ACCOUNT dan SHEET_ID)
//   node scripts/ambil-data.mjs --dari x.json -> dari berkas lokal, untuk uji coba
import {createSign} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {olahMonitor} from './monitor-roas.mjs';

const RENTANG = {
  web: 'webdonol!H1:P', webtgl: 'webdonol!B1:B', crm: 'crm!E1:H',
  performa: "'Performance DM'!A5:H60", kategori: 'rekap!B2:C102',
  roas: 'rekap_monitor_roas!A1:G',
};
const ADV = 'advertiser!A3:F'; // tab ini opsional: bila tidak ada, tabel advertiser dikosongkan
const BATAS_WAJAR = 20_000_000; // transaksi tidak dibayar di atas ini dianggap salah input
const MIN_TRX = 5;              // program/metode dengan transaksi lebih sedikit digabung
const NAMA = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const BLN = {jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,ags:8,agt:8,aug:8,agst:8,sep:9,okt:10,oct:10,nov:11,nop:11,des:12,dec:12};
const bulan = s => { const t = String(s || '').trim().toLowerCase(); return BLN[t] || BLN[t.slice(0, 3)] || (t.startsWith('agst') ? 8 : 0); };
const angka = s => Number(String(s ?? '').replace(/[, ]/g, '')) || 0;
const jumlah = (a, k) => a.reduce((x, r) => x + (r[k] || 0), 0);

async function dariSheet() {
  const {GOOGLE_SERVICE_ACCOUNT, SHEET_ID} = process.env;
  if (!GOOGLE_SERVICE_ACCOUNT || !SHEET_ID) throw new Error('GOOGLE_SERVICE_ACCOUNT dan SHEET_ID belum diisi');
  const akun = JSON.parse(GOOGLE_SERVICE_ACCOUNT), kini = Math.floor(Date.now() / 1000);
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const isi = b64({alg: 'RS256', typ: 'JWT'}) + '.' + b64({
    iss: akun.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: kini, exp: kini + 600});
  const jwt = isi + '.' + createSign('RSA-SHA256').update(isi).sign(akun.private_key, 'base64url');
  const t = await fetch('https://oauth2.googleapis.com/token', {method: 'POST',
    body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt})});
  if (!t.ok) throw new Error('Login akun Google gagal: ' + t.status);
  const {access_token} = await t.json();
  const q = Object.values(RENTANG).map(r => 'ranges=' + encodeURIComponent(r)).join('&');
  const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values:batchGet?${q}`, {headers: {authorization: 'Bearer ' + access_token}});
  if (!r.ok) throw new Error('Sheet tidak bisa dibaca (' + r.status + '). Pastikan sheet dibagikan ke email akun robot.');
  const {valueRanges} = await r.json();
  const a = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent(ADV)}`, {headers: {authorization: 'Bearer ' + access_token}});
  const adv = a.ok ? (await a.json()).values || [] : [];
  return {...Object.fromEntries(Object.keys(RENTANG).map((k, i) => [k, valueRanges[i].values || []])), adv};
}

export function olah(S) {
  const kolom = (tab, baris, nama) => nama.map(n => { const i = (baris || []).indexOf(n); if (i < 0) throw new Error(`Kolom "${n}" tidak ada di tab ${tab}`); return i; });
  const [wa, wm, wp, ws, wb, wk] = kolom('webdonol', S.web[0], ['Amount','Payment','Program','State','Bln','Claim']);
  const [ca, cp, cb] = kolom('crm', S.crm[0], ['Amount','Program','Bln']);
  kolom('webdonol', S.webtgl[0], ['Tgl']);
  kolom('Performance DM', S.performa[0], ['TIM','TARGET','BIAYA IKLAN']);
  if (S.adv?.length) kolom('advertiser', S.adv[0], ['Bulan','Advertiser','Campaign','Capaian','Biaya Iklan']);

  const tanggal = r => { const m = /^(\d+)-(\w{3})-(\d{4})$/.exec(String(r?.[0] || '').trim()); return m ? `${m[3]}-${String(bulan(m[2])).padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  const web = S.web.map((r, i) => i && r[ws] ? {n: angka(r[wa]), metode: r[wm] || 'Tidak diisi', program: (r[wp] || '').trim(), dibayar: r[ws] === 'Paid', b: bulan(r[wb]), ads: r[wk] === 'Ads', tgl: tanggal(S.webtgl[i])} : null).filter(Boolean);
  const crm = S.crm.map((r, i) => i && r[ca] && r[cb] ? {n: angka(r[ca]), program: (r[cp] || '').trim(), b: bulan(r[cb])} : null).filter(Boolean);
  const paid = web.filter(r => r.dibayar);
  if (!paid.length) throw new Error('Tidak ada transaksi Paid di sheet');

  // Bulan terakhir dianggap belum penuh bila datanya belum sampai akhir bulan.
  const sampai = web.reduce((a, r) => r.tgl > a ? r.tgl : a, '');
  const [thn, blnAkhir, hariAkhir] = sampai.split('-').map(Number);
  const sebagian = b => b === blnAkhir && hariAkhir < new Date(Date.UTC(thn, blnAkhir, 0)).getUTCDate() ? hariAkhir : null;

  // Per bulan: target, biaya iklan, dan ROAS pada tanggal yang sama dengan biaya iklannya.
  const bulanan = NAMA.map((nama, i) => {
    const b = i + 1, w = web.filter(r => r.b === b), p = w.filter(r => r.dibayar);
    const o = {b, nama, sebagian: sebagian(b), web: jumlah(p, 'n'), crm: jumlah(crm.filter(r => r.b === b), 'n'), trx: w.length, dibayar: p.length,
      target: null, biaya: null, periode: '', web_periode: null, roas: null, roas_ads: null, capaian: null};
    o.total = o.web + o.crm;
    for (const r of S.performa) {
      const m = /^(\d+)\s*-\s*(\d+)\s+([A-Za-z]+)\s+\d{4}$/.exec(String(r[0] || '').trim());
      if (!m || bulan(m[3]) !== b) continue;
      if (r[1] === 'TOTAL' && angka(r[2])) o.target = angka(r[2]);
      if (r[1] === 'ADS' && angka(r[5])) {
        const s = p.filter(x => +x.tgl.slice(8) >= +m[1] && +x.tgl.slice(8) <= +m[2]);
        o.biaya = angka(r[5]); o.awal = +m[1]; o.akhir = +m[2]; o.periode = `${m[1]}–${m[2]} ${nama}`;
        o.web_periode = jumlah(s, 'n'); o.roas = o.web_periode / o.biaya; o.roas_ads = jumlah(s.filter(x => x.ads), 'n') / o.biaya;
      }
    }
    if (o.target) o.capaian = o.total / o.target;
    return o;
  });

  // Per hari: jumlah saja.
  const h = new Map();
  for (let t = Date.parse(sampai.slice(0, 4) + '-01-01'); t <= Date.parse(sampai); t += 864e5) h.set(new Date(t).toISOString().slice(0, 10), 0);
  paid.forEach(r => h.has(r.tgl) && h.set(r.tgl, h.get(r.tgl) + r.n));

  // Program dan metode yang transaksinya sangat sedikit digabung, supaya donasi satu orang tidak terbaca.
  const hitung = (rows, f) => rows.reduce((m, r) => m.set(f(r), (m.get(f(r)) || 0) + 1), new Map());
  const kp = r => r.program.toLowerCase(), np = hitung([...paid, ...crm], kp);
  const samaMetode = m => /^shopee ?pay$/i.test(m) ? 'ShopeePay' : m, nm = hitung(paid, r => samaMetode(r.metode));
  const kat = new Map(); S.kategori.forEach(r => { const k = (r[0] || '').trim().toLowerCase(); if (k && r[1] && !kat.has(k)) kat.set(k, r[1].trim()); });
  const ejaan = new Map(); [...web, ...crm].forEach(r => ejaan.has(kp(r)) || ejaan.set(kp(r), r.program));

  const adv = (S.adv || []).slice(1).filter(r => r[0] && r[1] && r[2]).map(r => ({b: bulan(r[0]), advertiser: r[1].trim(), program: r[2].trim(), capaian: angka(r[3]), biaya: angka(r[4])}));

  const periode = {};
  for (let b = 0; b <= 12; b++) {
    const f = r => !b || r.b === b, w = web.filter(f), p = w.filter(r => r.dibayar), c = crm.filter(f), s = bulanan.filter(f);
    const st = s.filter(r => r.target), sb = s.filter(r => r.biaya), un = w.filter(r => !r.dibayar), u = p.map(r => r.n).sort((x, y) => x - y), t = u.length >> 1;
    const total = jumlah(s, 'total'), hari = sebagian(b);
    // Bulan yang belum penuh dibandingkan pada tanggal yang sama. Transfer CRM tidak dipakai karena tanggalnya tidak diambil.
    const lalu = b < 2 ? 0 : hari ? jumlah(paid.filter(r => r.b === b - 1 && +r.tgl.slice(8) <= hari), 'n') : bulanan[b - 2].total;
    const kini = hari ? jumlah(p, 'n') : total;
    const P = {}, M = {}, A = {}, K = {};
    const prog = r => { const k = np.get(kp(r)) >= MIN_TRX ? kp(r) : ''; return P[k] ||= {program: k ? ejaan.get(k) : `Program lain (di bawah ${MIN_TRX} transaksi)`, kategori: k ? kat.get(k) || 'Belum dikategorikan' : 'Lainnya', web: 0, crm: 0, trx: 0, dibayar: 0}; };
    w.forEach(r => { const o = prog(r); o.trx++; if (r.dibayar) { o.dibayar++; o.web += r.n; }
      const n = samaMetode(r.metode), k = nm.get(n) >= MIN_TRX ? n : 'Metode lain', m = M[k] ||= {metode: k, donasi: 0, trx: 0, dibayar: 0}; m.trx++; if (r.dibayar) { m.dibayar++; m.donasi += r.n; } });
    c.forEach(r => { prog(r).crm += r.n; });
    const program = Object.values(P).map(o => ({...o, total: o.web + o.crm})).filter(o => o.total).sort((x, y) => y.total - x.total);
    program.forEach(o => { K[o.kategori] = (K[o.kategori] || 0) + o.total; });
    adv.filter(f).forEach(r => { const o = A[r.advertiser + '|' + r.program] ||= {advertiser: r.advertiser, program: r.program, capaian: 0, biaya: 0}; o.capaian += r.capaian; o.biaya += r.biaya; });
    const rentang = a => !a.length ? '' : a.length === 1 ? a[0].nama : a[0].nama + '–' + a.at(-1).nama;
    periode[b] = {
      ringkas: {total, web: jumlah(p, 'n'), crm: jumlah(c, 'n'), perubahan: lalu && kini ? kini / lalu - 1 : null, pembanding: hari && b > 1 ? `1–${hari} ${NAMA[b - 2]}` : '',
        target: st.length ? jumlah(st, 'target') : null, capaian: st.length ? jumlah(st, 'total') / jumlah(st, 'target') : null, periode_target: rentang(st),
        biaya: sb.length ? jumlah(sb, 'biaya') : null, roas: sb.length ? jumlah(sb, 'web_periode') / jumlah(sb, 'biaya') : null,
        periode_biaya: !sb.length ? '' : sb.length === 1 ? sb[0].periode : `${sb[0].awal} ${sb[0].nama} – ${sb.at(-1).akhir} ${sb.at(-1).nama}`,
        trx: w.length, dibayar: p.length, rata: p.length ? jumlah(p, 'n') / p.length : null,
        median: u.length ? (u.length % 2 ? u[t] : (u[t - 1] + u[t]) / 2) : null,
        tak_dibayar: jumlah(un.filter(r => r.n <= BATAS_WAJAR), 'n'), tak_wajar: un.filter(r => r.n > BATAS_WAJAR).length},
      program, metode: Object.values(M).sort((x, y) => y.donasi - x.donasi),
      kategori: Object.entries(K).map(([kategori, total]) => ({kategori, total})).sort((x, y) => y.total - x.total),
      advertiser: Object.values(A).sort((x, y) => y.biaya - x.biaya),
    };
  }
  return {diperbarui: new Date().toISOString(), sampai, batas_wajar: BATAS_WAJAR, monitor: S.roas?.length ? olahMonitor(S.roas) : null, bulanan, harian: [...h].map(([tgl, donasi]) => ({tgl, donasi})), periode};
}

const i = process.argv.indexOf('--dari');
const hasil = olah(i > 0 ? JSON.parse(readFileSync(process.argv[i + 1], 'utf8')) : await dariSheet());
writeFileSync(new URL('../site/data/data.json', import.meta.url), JSON.stringify(hasil));
console.log('Data sampai', hasil.sampai, '- selesai.');
