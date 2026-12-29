const PANJANG=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const num=(x,d=0)=>x.toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
const rp=x=>x>=1e9?`Rp${num(x/1e9,2)} M`:x>=1e6?`Rp${num(x/1e6,1)} jt`:x>=1e3?`Rp${num(x/1e3)} rb`:`Rp${num(x)}`;
const pct=x=>num(x*100,x<.1?1:0)+'%',kali=x=>num(x<1?Math.min(x,.99):x,2)+'×';
const tgl=s=>`${+s.slice(8)} ${PANJANG[+s.slice(5,7)-1]} ${s.slice(0,4)}`;
let D=null,B=0;
const kecil=matchMedia('(max-width:820px)'),body=document.body;

// Menu samping
function menu(buka){body.classList.toggle('tutup',!buka);$('#buka').setAttribute('aria-expanded',buka);}
menu(!kecil.matches);
kecil.addEventListener('change',()=>menu(!kecil.matches));
$('#buka').onclick=()=>{const b=body.classList.contains('tutup');menu(b);if(b&&kecil.matches)($('.sisi [aria-current]')||$('.sisi a')).focus();};
$('#tirai').onclick=()=>menu(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&kecil.matches&&!body.classList.contains('tutup')){menu(false);$('#buka').focus();}});
$$('.sisi a').forEach(a=>a.addEventListener('click',()=>{if(kecil.matches)menu(false);}));
function halaman(){
  const id=location.hash.slice(1),ada=$$('main section').some(s=>s.id==='s-'+id)?id:'ringkasan';
  $$('main section').forEach(s=>{s.hidden=s.id!=='s-'+ada;if(!s.hidden)$('#judul').textContent=s.dataset.judul;});
  $$('.sisi a').forEach(a=>a.hash==='#'+ada?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  scrollTo(0,0);gambar();
}
addEventListener('hashchange',halaman);

// Mode terang dan gelap
const gelap=matchMedia('(prefers-color-scheme:dark)'),akar=document.documentElement;
function mode(){const m=akar.dataset.mode||(gelap.matches?'dark':'light');$$('[data-mode-pilih]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modePilih===m));}
$$('[data-mode-pilih]').forEach(b=>b.onclick=()=>{akar.dataset.mode=b.dataset.modePilih;try{localStorage.setItem('dm-mode',b.dataset.modePilih);}catch{}mode();});
gelap.addEventListener('change',mode);mode();

// Periode
['Semua bulan',...PANJANG].forEach((n,i)=>$('#periode').add(new Option(n,i)));
function pilih(b){B=b;KT='';$('#periode').value=b;isi();isiProg();gambar();}
$('#periode').onchange=e=>pilih(+e.target.value);

// Angka utama
function isi(){
  const r=D.periode[B].ringkas,t=D.periode[0].ringkas.total,p=D.bulanan.reduce((a,x)=>x.total>a.total?x:a);
  const W={sampai:tgl(D.sampai),tahun:rp(t),puncak:PANJANG[p.b-1],porsi:pct(p.total/t),batas:'Rp'+num(D.batas_wajar/1e6)+' jt',diperbarui:new Date(D.diperbarui).toLocaleString('id-ID',{dateStyle:'long',timeStyle:'short'})};
  $$('[data-isi]').forEach(e=>{e.textContent=W[e.dataset.isi];});
  const kartu=[
    ['Total himpunan',rp(r.total),`Web ${rp(r.web)}, CRM ${rp(r.crm)}`,r.perubahan],
    ['Capaian target',r.capaian===null?'—':pct(r.capaian),r.target?`Target ${rp(r.target)}, periode ${r.periode_target}`:'Target belum diisi',null,r.target?{maju:r.capaian,teks:r.capaian<1?`Kurang ${rp(r.target*(1-r.capaian))}`:'Target tercapai'}:null],
    ['ROAS (donasi web per Rp1 iklan)',r.roas===null?'—':kali(r.roas),r.biaya?`Biaya iklan ${rp(r.biaya)}, ${r.periode_biaya}`:'Biaya iklan belum diisi',null,r.roas!==null&&r.roas<1?{rugi:1}:null],
    ['Transaksi web yang dibayar',r.trx?pct(r.dibayar/r.trx):'—',`${num(r.dibayar)} dari ${num(r.trx)} transaksi`],
    ['Rata-rata donasi web',r.rata===null?'—':rp(r.rata),r.median===null?'':`Median ${rp(r.median)}`],
    ['Donasi web tidak dibayar',rp(r.tak_dibayar),r.tak_wajar?`Di luar ${r.tak_wajar} transaksi di atas ${W.batas}`:'Transaksi kedaluwarsa atau belum selesai']];
  $('#lgPutus').hidden=!D.bulanan.some(x=>x.sebagian);
  $('#kpi').replaceChildren(...kartu.map(([k,v,s,u,x])=>{const d=document.createElement('div'),e=(n,t,c)=>{const x=document.createElement(n);x.textContent=t;if(c)x.className=c;d.append(x);};
    e('h3',k);e('strong',v,x&&x.rugi?'rugi':'');
    if(x&&x.maju!==undefined){const m=document.createElement('div'),i=document.createElement('i');m.className='maju';i.style.width=Math.min(100,x.maju*100)+'%';m.append(i);d.append(m);e('p',x.teks);}
    e('p',s);
    if(typeof u==='number'){const dari=r.pembanding||'bulan sebelumnya';e('p',(r.pembanding?'Web ':'')+(u>9?`${num(u+1)}× ${dari}`:`${u<0?'▼ −':'▲ +'}${pct(Math.abs(u))} dari ${dari}`),u<0?'turun':'naik');}return d;}));
}

// Tabel. Tiap kolom: judul, nilai, format angka atau kelas teks, nilai untuk mengurutkan bila berbeda
const N=v=>num(v),bln=r=>PANJANG[r.b-1],bagi=(a,b)=>b?a/b:null,T={
  target:[()=>D.bulanan,[['Bulan',bln,'ki',r=>r.b],['Target (Rp)',r=>r.target,N],['Web (Rp)',r=>r.web,N],['CRM (Rp)',r=>r.crm,N],['Himpunan (Rp)',r=>r.total,N],['Capaian',r=>r.capaian,pct]]],
  iklan:[()=>D.bulanan,[['Bulan',bln,'ki',r=>r.b],['Periode iklan',r=>r.periode||'—','ki',r=>r.b],['Biaya iklan (Rp)',r=>r.biaya,N],['Donasi web (Rp)',r=>r.web_periode,N],['ROAS',r=>r.roas,kali],['ROAS klaim Ads',r=>r.roas_ads,kali]]],
  program:[()=>progBaris(),[['Program',r=>r.program,'ki lebar'],['Kategori',r=>r.kategori,'ki'],['Web (Rp)',r=>r.web,N],['CRM (Rp)',r=>r.crm,N],['Total (Rp)',r=>r.total,N],['Web dibayar',r=>bagi(r.dibayar,r.trx),pct]]],
  metode:[()=>D.periode[B].metode,[['Metode',r=>r.metode,'ki'],['Donasi (Rp)',r=>r.donasi,N],['Transaksi dibayar',r=>r.dibayar,N],['Semua transaksi',r=>r.trx,N],['Dibayar',r=>bagi(r.dibayar,r.trx),pct]]],
  // Dua ini hanya untuk unduhan
  hari:[()=>hariTampil(),[['Tanggal',r=>r.tgl,'ki'],['Donasi web (Rp)',r=>r.donasi,N]]]};
// Tab Kategori: jumlah transaksi web yang dibayar, dijumlahkan dari data per program
let KT='';
const WARNA=['Palestina','Sehat','Ramadhan','Lansia','Bencana','Wash','Stunting','Akomodasi'], // warna tetap per kategori, sisanya abu-abu
  warnaKat=k=>{const i=WARNA.indexOf(k);return i<0?'var(--netral)':`var(--k${i+1})`;},
  katDibayar=()=>d3.sum(D.periode[B].program,r=>r.dibayar),
  katBaris=()=>D.periode[B].kategori.map(k=>{const p=D.periode[B].program.filter(r=>r.kategori===k.kategori&&r.dibayar);return{...k,dibayar:d3.sum(p,r=>r.dibayar),program:p.filter(r=>!r.program.startsWith('Program lain (')).length||null};}),
  katProgram=()=>D.periode[B].program.filter(r=>r.dibayar&&(!KT||r.kategori===KT));
Object.assign(T,{
  kategori:[katBaris,[['Kategori',r=>r.kategori,'ki'],['Program',r=>r.program,N],['Transaksi dibayar',r=>r.dibayar,N],['Porsi',r=>bagi(r.dibayar,katDibayar()),pct],['Himpunan (Rp)',r=>r.total,N]]],
  katprogram:[katProgram,[['Program',r=>r.program,'ki lebar'],['Transaksi dibayar',r=>r.dibayar,N],['Porsi',r=>bagi(r.dibayar,katDibayar()),pct],['Kategori',r=>r.kategori,'ki']]]});
function pilihKat(k){KT=k;isiKat();$$('#s-kategori [data-tabel]').forEach(e=>tabel(e));$$('#s-kategori .iris').forEach(p=>p.classList.toggle('pucat',!!KT&&p.dataset.kat!==KT));}
function isiKat(){const s=$('#katPilih'),a=katBaris().filter(r=>r.dibayar).sort((x,y)=>y.dibayar-x.dibayar).map(r=>r.kategori);if(!a.includes(KT))KT='';s.replaceChildren(new Option('Semua kategori',''),...a.map(n=>new Option(n,n)));s.value=KT;s.onchange=e=>pilihKat(e.target.value);}
const hariTampil=()=>D.harian.filter(r=>!B||+r.tgl.slice(5,7)===B);
const urut={target:[0,1],iklan:[0,1],program:[4,-1],metode:[1,-1],kategori:[2,-1],katprogram:[1,-1]}; // [kolom, arah]

// Monitor ROAS: baris dari tab rekap_monitor_roas, disaring menurut periode
let AK='';
const monAkunBaris=()=>D.monitor?D.monitor.baris.filter(r=>!AK||r.akun===AK):[],
  monBaris=()=>monAkunBaris().filter(r=>!B||r.b===B);
function isiAkun(){const sel=$('#akun'),a=D.monitor?[...new Set(D.monitor.baris.map(r=>r.akun))].sort():[];sel.replaceChildren(new Option('Semua akun',''),...a.map(n=>new Option(n,n)));sel.value=AK;$('#s-monitor .saring').hidden=!a.length;sel.onchange=e=>{AK=e.target.value;gambar();};}
// Halaman Program: saringan kategori sendiri, tetap dipakai saat periode diganti selama kategorinya ada
let PK='';
const progBaris=()=>D.periode[B].program.filter(r=>!PK||r.kategori===PK);
function isiProg(){const s=$('#progPilih'),a=[...d3.rollup(D.periode[B].program,v=>d3.sum(v,r=>r.total),r=>r.kategori)].sort((x,y)=>y[1]-x[1]).map(x=>x[0]);if(!a.includes(PK))PK='';
  s.replaceChildren(new Option('Semua kategori',''),...a.map(n=>new Option(n,n)));s.value=PK;s.onchange=e=>{PK=e.target.value;jumlahProg();tabel($('[data-tabel=program]'));};jumlahProg();}
function jumlahProg(){const r=progBaris();const t=document.createElement('strong');t.textContent=`Rp${num(d3.sum(r,x=>x.total))}`;$('#progJumlah').replaceChildren(`${num(r.length)} baris, total `,t);}
function kelompok(rows,kunci,isi){const m=new Map();rows.forEach(r=>{const k=kunci(r),o=m.get(k)||{...isi(r),biaya:0,donasi:0,purchase:0};o.biaya+=r.biaya;o.donasi+=r.donasi;o.purchase+=r.purchase;m.set(k,o);});return [...m.values()];}
const monAkun=()=>kelompok(monBaris(),r=>r.akun,r=>({akun:r.akun})),
  monProgram=()=>kelompok(monBaris(),r=>r.akun+'|'+r.program,r=>({akun:r.akun,program:r.program})),
  monHari=()=>kelompok(monBaris(),r=>r.tgl,r=>({tgl:r.tgl}));
Object.assign(T,{
  monakun:[monAkun,[['Akun iklan',r=>r.akun,'ki'],['Biaya iklan (Rp)',r=>r.biaya,N],['Donasi (Rp)',r=>r.donasi,N],['Purchase Meta',r=>r.purchase,N],['ROAS',r=>bagi(r.donasi,r.biaya),kali]]],
  monprogram:[monProgram,[['Akun iklan',r=>r.akun,'ki'],['Program',r=>r.program,'ki lebar'],['Biaya iklan (Rp)',r=>r.biaya,N],['Donasi (Rp)',r=>r.donasi,N],['Purchase Meta',r=>r.purchase,N],['ROAS',r=>bagi(r.donasi,r.biaya),kali]]],
  monhari:[monHari,[['Tanggal',r=>tgl(r.tgl),'ki',r=>r.tgl],['Biaya iklan (Rp)',r=>r.biaya,N],['Donasi (Rp)',r=>r.donasi,N],['Purchase Meta',r=>r.purchase,N],['ROAS',r=>bagi(r.donasi,r.biaya),kali]]]});
Object.assign(urut,{monakun:[1,-1],monprogram:[2,-1],monhari:[0,-1]});
function baris(nama){
  const [ambil,kol]=T[nama],rows=[...ambil()];if(!urut[nama])return rows;
  const [i,arah]=urut[nama],nilai=kol[i][3]||kol[i][1];
  return rows.sort((a,b)=>{const x=nilai(a),y=nilai(b);if(x===null||y===null)return (x===null)-(y===null);return arah*(typeof x==='string'?x.localeCompare(y,'id'):x-y);});
}
// Perpindahan isi tabel: angka di baris yang sama berganti halus; baris baru atau yang pindah memudar masuk bertahap dengan geseran pendek supaya teks tidak bertumpuk
const isiLama=new WeakMap();
function tabel(el,gerak=true,masuk=false){
  const [,kol]=T[el.dataset.tabel],wadah=el.closest('.gulir'),lalu=isiLama.get(el),diam=!gerak||matchMedia('(prefers-reduced-motion:reduce)').matches,
    atas=el.getBoundingClientRect().top,tinggi=wadah.getBoundingClientRect().height,y=new Map();
  if(!diam&&!masuk&&lalu)lalu.kunci.forEach((k,i)=>{const r=lalu.baris[i];if(r)y.set(k,r.getBoundingClientRect().top-atas);});
  if(lalu)lalu.selesai();
  wadah.getAnimations().forEach(a=>a.cancel());isiTabel(el);
  const data=baris(el.dataset.tabel),nilai=data.map(r=>kol.map(k=>k[1](r))),kunci=nilai.map(v=>v.filter((_,i)=>typeof kol[i][2]==='string').join('|')),
    trs=data.length?[...el.tBodies[0].rows]:[],kini={kunci,baris:trs,nilai:new Map(kunci.map((k,i)=>[k,nilai[i]])),selesai(){}};
  isiLama.set(el,kini);if(diam)return;
  const halus='cubic-bezier(.2,.7,.2,1)',dasar=el.getBoundingClientRect().top,tinggiBaru=wadah.getBoundingClientRect().height,hitung=[];let baru=0;
  if(!masuk&&lalu&&Math.abs(tinggi-tinggiBaru)>1)wadah.animate([{height:tinggi+'px',overflowY:'hidden'},{height:tinggiBaru+'px',overflowY:'hidden'}],{duration:380,easing:halus});
  if(!trs.length){el.animate([{opacity:0},{opacity:1}],{duration:300});return;}
  // Baca semua posisi dulu, baru jalankan geraknya
  const letak=trs.map(r=>r.getBoundingClientRect().top),lebar=[...el.tHead.rows[0].cells].map(c=>c.getBoundingClientRect().width),lebarTabel=el.getBoundingClientRect().width;
  trs.forEach((tr,i)=>{const dulu=y.get(kunci[i]),dekat=letak[i]<innerHeight+200||(dulu!==undefined&&dulu+atas<innerHeight+200);if(!dekat)return;
    if(dulu===undefined){tr.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:340,delay:Math.min(baru++,14)*18,easing:halus,fill:'backwards'});return;}
    const d=dulu-(letak[i]-dasar);if(Math.abs(d)>1)tr.animate([{opacity:0,transform:`translateY(${Math.max(-12,Math.min(12,d))}px)`},{opacity:1,transform:'none'}],{duration:360,delay:Math.min(baru++,14)*18,easing:halus,fill:'backwards'});
    const v=lalu.nilai.get(kunci[i]);kol.forEach(([,,f],j)=>{const p=v[j],q=nilai[i][j];if(typeof f==='function'&&typeof p==='number'&&typeof q==='number'&&p!==q)hitung.push([tr.cells[j],f,p,q,tr.cells[j].textContent]);});});
  if(!hitung.length)return;
  // Lebar kolom dikunci selama angka berjalan supaya tabel tidak bergoyang
  [...el.tHead.rows[0].cells].forEach((c,i)=>{c.style.width=lebar[i]+'px';c.style.boxSizing='border-box';});el.style.width=lebarTabel+'px';el.style.tableLayout='fixed';
  let id,tamat=false;const mulai=performance.now();
  kini.selesai=()=>{if(tamat)return;tamat=true;cancelAnimationFrame(id);clearTimeout(jaga);hitung.forEach(([td,,,,akhir])=>{td.textContent=akhir;});if(el.tHead)[...el.tHead.rows[0].cells].forEach(c=>{c.style.width=c.style.boxSizing='';});el.style.width=el.style.tableLayout='';};
  const jaga=setTimeout(()=>kini.selesai(),900),langkah=t=>{const x=Math.min(1,Math.max(0,(t-mulai)/450));if(x===1){kini.selesai();return;}const e=1-(1-x)**3;
    hitung.forEach(([td,f,p,q])=>{const n=p+(q-p)*e;td.textContent=f(Number.isInteger(p)&&Number.isInteger(q)?Math.round(n):n);});id=requestAnimationFrame(langkah);};
  langkah(mulai);
}
function isiTabel(el){
  const nama=el.dataset.tabel,kol=T[nama][1],rows=baris(nama);el.replaceChildren();
  if(!rows.length){el.createCaption().textContent='Tidak ada data untuk bulan ini.';el.caption.className='kosong ki';return;}
  const h=el.createTHead().insertRow(),b=el.createTBody(),[iu,arah]=urut[nama];
  kol.forEach(([n,,c],i)=>{const th=document.createElement('th'),t=document.createElement('button');th.scope='col';t.type='button';t.textContent=n;
    if(typeof c==='string')th.className='ki';
    if(i===iu){th.setAttribute('aria-sort',arah>0?'ascending':'descending');const p=document.createElement('span');p.setAttribute('aria-hidden','true');p.textContent=arah>0?' ↑':' ↓';t.append(p);}
    t.onclick=()=>{urut[nama]=[i,i===iu?-arah:typeof c==='string'?1:-1];tabel(el);$$('th button',el)[i].focus();};
    th.append(t);h.append(th);});
  rows.forEach(r=>{const tr=b.insertRow();if(B&&r.b===B)tr.className='pilih';
    kol.forEach(([nm,k,c],i)=>{const td=tr.insertCell(),v=k(r);
      if(typeof c==='string')td.className=c;
      const teks=v===null?'—':typeof c==='string'?v:c(v);
      td.textContent=teks;
      if(nm==='Kategori'&&nama!=='program'){td.classList.add('titik');td.style.setProperty('--w',warnaKat(v));if(nama==='kategori'&&KT&&v===KT)tr.className='pilih';}
      if(nm.startsWith('ROAS')&&v!==null&&v<1)td.classList.add('rugi');});});
}

// Unduhan CSV: titik koma dan koma desimal, supaya langsung rapi di Excel berbahasa Indonesia
function csv(nama){
  const sel=v=>{if(v===null)return'';if(typeof v==='number')return String(Math.round(v*1e4)/1e4).replace('.',',');
    const s=/^[=+\-@\t\r]/.test(v)?"'"+v:v;return /[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  const kol=T[nama][1];return '\ufeff'+[kol.map(k=>k[0]),...baris(nama).map(r=>kol.map(k=>k[1](r)))].map(r=>r.map(sel).join(';')).join('\r\n');
}
[...$$('[data-tabel]').map(e=>[e,e.dataset.tabel]),[$('#s-tren .grafik'),'hari']].forEach(([el,nama])=>{
  const t=document.createElement('button');t.type='button';t.className='unduh';t.dataset.unduh=nama;t.textContent='Unduh CSV';
  t.onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv(nama)],{type:'text/csv;charset=utf-8'}));
    const perTahun=nama==='target'||nama==='iklan';a.href=u;a.download=`dashboard-dm-${nama}-${nama==='program'&&PK?PK.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-':''}${B&&!perTahun?PANJANG[B-1].toLowerCase():'semua-bulan'}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
  el.closest('.kartu').prepend(t);
});

// Grafik
function kanvas(el,h,label){
  const fokus=el.contains(document.activeElement);el.replaceChildren();
  const W=el.clientWidth,svg=d3.select(el).append('svg').attr('width',W).attr('height',h).attr('role','img').attr('aria-label',label),tip=d3.select(el).append('div').attr('class','tip');
  const taruh=(x,y,t)=>{const n=tip.text(t).style('opacity',1).node();tip.style('left',Math.max(0,Math.min(x+12,W-n.offsetWidth))+'px').style('top',Math.max(0,y-n.offsetHeight-10)+'px');};
  const hapus=e=>{if(!e||e.pointerType!=='touch')tip.style('opacity',0);};
  return {W,svg,hapus,tampil(e,t){const [x,y]=d3.pointer(e,el);taruh(x,y,t);},
    // Papan ketik: panah memindahkan tanda, Home/End ke ujung, Enter memilih, Esc menutup
    kunci(n,info,enter,guna='memilih bulan'){
      const tanda=svg.append('rect').attr('class','tanda').attr('rx',4).style('display','none');
      const ke=i=>{el._i=Math.max(0,Math.min(n-1,i));const q=info(el._i);tanda.style('display',null).attr('x',q.x).attr('y',q.y).attr('width',q.w).attr('height',q.h);taruh(q.x+q.w/2,q.y+Math.min(q.h,90),q.t);$('#siar').textContent=q.t.replace(/\n/g,', ');};
      const tutup=()=>{tanda.style('display','none');hapus();};
      svg.attr('tabindex',0).attr('aria-label',label+'. Pakai tombol panah untuk membaca tiap angka'+(enter?`, Enter untuk ${guna}.`:'.'))
        .on('focus',()=>{if(svg.node().matches(':focus-visible'))ke(el._i||0);}).on('blur',tutup)
        .on('keydown',e=>{const i=el._i||0,j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:n-1}[e.key];
          if(j!==undefined){e.preventDefault();ke(j);}else if(e.key==='Escape')tutup();else if(e.key==='Enter'&&enter){e.preventDefault();enter(i);}});
      if(fokus)svg.node().focus();
    }};
}
const batang=(x,y,w,h)=>{if(h<=0||w<=0)return'';const r=Math.min(4,w/2,h);return`M${x},${y+h}v${r-h}q0,${-r} ${r},${-r}h${w-2*r}q${r},0 ${r},${r}v${h-r}z`;};
const juta=v=>v?num(v/1e6,v%1e6?1:0)+' jt':'0';
// Tinggi grafik mengisi sisa layar; bila kartu lain tersusun di bawahnya, tetap 280.
const lebar2=matchMedia('(min-width:1300px)');
function sisa(el){const s=el.closest('section');if(kecil.matches||(s.classList.contains('dua')&&!lebar2.matches))return 0;return innerHeight-(el.getBoundingClientRect().top+scrollY)-46;}
const tinggi=el=>Math.round(Math.max(280,Math.min(900,sisa(el))));
const at=20,ba=26,ki=54;
function sumbu(c,y,f){c.svg.append('g').selectAll('g').data(y.ticks(4)).join('g').attr('transform',v=>`translate(0,${y(v)})`).each(function(v){const g=d3.select(this);g.append('line').attr('x1',ki).attr('x2',c.W);g.append('text').attr('x',ki-8).attr('dy','.32em').attr('text-anchor','end').text(f(v));});}
function perBulan(el,rows,label,maks,f,lukis,tip){
  if(!rows.length)return;const H=tinggi(el),c=kanvas(el,H,label),x=d3.scaleBand(rows.map(r=>r.nama),[ki,c.W]).padding(.2),y=d3.scaleLinear([0,d3.max(rows,maks)||1],[H-ba,at]).nice(4);
  sumbu(c,y,f);const g=c.svg.append('g').selectAll('g').data(rows).join('g'),isi=g.append('g').style('opacity',r=>B&&r.b!==B?.35:1);
  lukis(isi,r=>x(r.nama)+x.bandwidth()/2,y,x.bandwidth());
  const lewat=x.step()<28?2:1;g.append('text').attr('x',r=>x(r.nama)+x.bandwidth()/2).attr('y',H-6).attr('text-anchor','middle').style('font-weight',r=>r.b===B?600:null).text((r,i)=>i%lewat?'':r.nama);
  g.append('rect').attr('x',r=>x(r.nama)-x.step()*.1).attr('width',x.step()).attr('height',H).style('fill','transparent').style('cursor','pointer').on('pointermove pointerdown',(e,r)=>c.tampil(e,tip(r))).on('pointerleave',c.hapus).on('click',(e,r)=>pilih(B===r.b?0:r.b));
  c.kunci(rows.length,i=>({x:x(rows[i].nama)-x.step()*.1,y:1,w:x.step(),h:H-2,t:tip(rows[i])}),i=>pilih(B===rows[i].b?0:rows[i].b));
}
// Bulan yang belum penuh digambar pucat bergaris putus
const isian=(s,w)=>s.style('fill',w).filter(r=>r.sebagian).style('fill-opacity',r=>r.b===B?.6:.25).style('stroke',w).style('stroke-dasharray','3 2');
const G={
  bulan:el=>perBulan(el,D.bulanan,'Himpunan web dan CRM per bulan',r=>r.total,juta,(g,x,y,bw)=>{const w=Math.min(36,bw);
    g.append('path').attr('d',r=>r.crm&&y(r.web)-y(r.total)>3?`M${x(r)-w/2},${y(0)}V${y(r.web)}h${w}V${y(0)}z`:batang(x(r)-w/2,y(r.web),w,y(0)-y(r.web))).call(isian,'var(--c1)');
    g.append('path').attr('d',r=>batang(x(r)-w/2,y(r.total),w,y(r.web)-y(r.total)-2)).call(isian,'var(--c2)');},
    r=>`${PANJANG[r.b-1]}${r.sebagian?` (sampai tanggal ${r.sebagian})`:''}\nWeb ${rp(r.web)}\nCRM ${rp(r.crm)}\nTotal ${rp(r.total)}`),
  capaian:el=>perBulan(el,D.bulanan.filter(r=>r.target),'Capaian target per bulan',r=>r.capaian,v=>num(v*100)+'%',(g,x,y,bw)=>{const w=Math.min(36,bw);
    g.append('path').attr('d',r=>batang(x(r)-w/2,y(r.capaian),w,y(0)-y(r.capaian))).style('fill','var(--c1)');
    g.append('text').attr('x',x).attr('y',r=>y(r.capaian)-6).attr('text-anchor','middle').text(r=>num(r.capaian*100)+'%');},
    r=>`${PANJANG[r.b-1]}\nTarget ${rp(r.target)}\nHimpunan ${rp(r.total)}\nCapaian ${pct(r.capaian)}`),
  iklan:el=>perBulan(el,D.bulanan.filter(r=>r.biaya),'Biaya iklan dan donasi web per bulan',r=>Math.max(r.biaya,r.web_periode),juta,(g,x,y,bw)=>{const w=Math.min(30,bw/2-1);
    g.append('path').attr('d',r=>batang(x(r)-w-1,y(r.biaya),w,y(0)-y(r.biaya))).style('fill','var(--netral)');
    g.append('path').attr('d',r=>batang(x(r)+1,y(r.web_periode),w,y(0)-y(r.web_periode))).style('fill','var(--c1)');
    g.append('text').attr('x',x).attr('y',r=>y(Math.max(r.biaya,r.web_periode))-6).attr('text-anchor','middle').style('fill',r=>r.roas<1?'var(--buruk)':null).style('font-weight',600).text(r=>bw<44?(r.roas<1?'▼':''):(r.roas<1?'▼ ':'')+kali(r.roas));},
    r=>`${r.periode}\nBiaya iklan ${rp(r.biaya)}\nDonasi web ${rp(r.web_periode)}\nROAS ${kali(r.roas)}`),
  hari(el){const rows=hariTampil();if(!rows.length){kosong(el);return;}
    const H=tinggi(el),c=kanvas(el,H,'Donasi web per hari'),x=d3.scaleBand(rows.map(r=>r.tgl),[ki,c.W]).paddingInner(rows.length>40?.1:.25),y=d3.scaleLinear([0,d3.max(rows,r=>r.donasi)||1],[H-ba,at]).nice(4),w=Math.min(36,x.bandwidth());
    sumbu(c,y,juta);c.svg.append('g').selectAll('path').data(rows).join('path').attr('d',r=>batang(x(r.tgl)+(x.bandwidth()-w)/2,y(r.donasi),w,y(0)-y(r.donasi))).style('fill','var(--c1)');
    const lewat=B?(c.W<520?7:3):(c.W<520?2:1);
    c.svg.append('g').selectAll('text').data(rows.filter(r=>B?(+r.tgl.slice(8)-1)%lewat===0:r.tgl.endsWith('-01')&&(+r.tgl.slice(5,7)-1)%lewat===0)).join('text').attr('x',r=>x(r.tgl)+(B?x.bandwidth()/2:0)).attr('y',H-6).attr('text-anchor',B?'middle':'start').text(r=>B?+r.tgl.slice(8):D.bulanan[+r.tgl.slice(5,7)-1].nama);
    c.svg.append('rect').attr('x',ki).attr('width',Math.max(0,c.W-ki)).attr('height',H).style('fill','transparent').on('pointermove pointerdown',e=>{const r=rows[Math.max(0,Math.min(rows.length-1,Math.floor((d3.pointer(e)[0]-ki)/x.step())))];c.tampil(e,`${tgl(r.tgl)}\n${rp(r.donasi)}`);}).on('pointerleave',c.hapus);
    c.kunci(rows.length,i=>({x:x(rows[i].tgl)-1,y:1,w:x.bandwidth()+2,h:H-2,t:`${tgl(rows[i].tgl)}\n${rp(rows[i].donasi)}`}));},
  kategori(el){const rows=D.periode[B].kategori;if(!rows.length){kosong(el);return;}const t=d3.sum(rows,r=>r.total),isiTip=r=>`${r.kategori}\nRp${num(r.total)}\n${pct(r.total/t)} dari himpunan`,b=Math.max(34,Math.min(90,Math.floor(sisa(el)/rows.length))),tb=Math.min(36,b-14),c=kanvas(el,rows.length*b,'Himpunan per kategori program');
    const teks=f=>c.svg.append('g').selectAll('text').data(rows).join('text').attr('y',(r,i)=>i*b+b/2).attr('dy','.32em').text(f),lebar=s=>d3.max(s.nodes(),n=>n.getComputedTextLength());
    const l=teks(r=>r.kategori),v=teks(r=>rp(r.total)),x0=lebar(l)+12,x=d3.scaleLinear([0,rows[0].total],[1,Math.max(20,c.W-x0-lebar(v)-10)]);
    v.attr('x',r=>x0+x(r.total)+8);
    c.svg.append('g').selectAll('path').data(rows).join('path').attr('d',(r,i)=>{const w=x(r.total),y=i*b+(b-tb)/2,h=tb,q=Math.min(4,w);return`M${x0},${y}h${w-q}q${q},0 ${q},${q}v${h-2*q}q0,${q} ${-q},${q}h${q-w}z`;}).style('fill','var(--c1)');
    c.svg.append('g').selectAll('rect').data(rows).join('rect').attr('y',(r,i)=>i*b).attr('height',b).attr('width',c.W).style('fill','transparent').on('pointermove pointerdown',(e,r)=>c.tampil(e,isiTip(r))).on('pointerleave',c.hapus);
    c.kunci(rows.length,i=>({x:1,y:i*b+1,w:c.W-2,h:b-2,t:isiTip(rows[i])}));}
};
G.monitor=el=>{const rows=monHari().sort((a,b)=>a.tgl.localeCompare(b.tgl));if(!rows.length){kosong(el);return;}
  const H=tinggi(el),c=kanvas(el,H,'Biaya iklan dan donasi per hari'),x=d3.scaleBand(rows.map(r=>r.tgl),[ki,c.W]).paddingInner(.2),
    y=d3.scaleLinear([0,d3.max(rows,r=>Math.max(r.biaya,r.donasi))||1],[H-ba,at]).nice(4),w=Math.max(1,Math.min(18,x.bandwidth()/2-1)),
    tip=r=>`${tgl(r.tgl)}\nBiaya iklan ${rp(r.biaya)}\nDonasi ${rp(r.donasi)}\nROAS ${r.biaya?kali(r.donasi/r.biaya):'—'}`;
  sumbu(c,y,juta);const g=c.svg.append('g').selectAll('g').data(rows).join('g'),tengah=r=>x(r.tgl)+x.bandwidth()/2;
  g.append('path').attr('d',r=>batang(tengah(r)-w-1,y(r.biaya),w,y(0)-y(r.biaya))).style('fill','var(--netral)');
  g.append('path').attr('d',r=>batang(tengah(r)+1,y(r.donasi),w,y(0)-y(r.donasi))).style('fill','var(--c1)');
  g.filter(r=>r.biaya&&r.donasi<r.biaya).append('text').attr('x',tengah).attr('y',r=>y(Math.max(r.biaya,r.donasi))-5).attr('text-anchor','middle').style('fill','var(--buruk)').style('font-size','10px').text('▼');
  const lewat=Math.ceil(26/x.step());c.svg.append('g').selectAll('text').data(rows.filter((r,i)=>i%lewat===0)).join('text').attr('x',tengah).attr('y',H-6).attr('text-anchor','middle').text(r=>+r.tgl.slice(8));
  c.svg.append('rect').attr('x',ki).attr('width',Math.max(0,c.W-ki)).attr('height',H).style('fill','transparent').on('pointermove pointerdown',e=>{const r=rows[Math.max(0,Math.min(rows.length-1,Math.floor((d3.pointer(e)[0]-ki)/x.step())))];c.tampil(e,tip(r));}).on('pointerleave',c.hapus);
  c.kunci(rows.length,i=>({x:x(rows[i].tgl)-1,y:1,w:x.bandwidth()+2,h:H-2,t:tip(rows[i])}));};

// Kartu angka untuk tab Monitor ROAS
function kpiMon(){
  const rows=monBaris(),m=D.monitor,rasio=(d,b)=>b?d/b:null,jml=(a,k)=>a.reduce((s,r)=>s+r[k],0);
  $('#kpiMon').hidden=$('#monPembuka').hidden=!rows.length;
  if(!rows.length){return;}
  const biaya=jml(rows,'biaya'),donasi=jml(rows,'donasi'),purchase=jml(rows,'purchase'),roas=rasio(donasi,biaya),hari=new Set(rows.map(r=>r.tgl)).size;
  const awal=rows.reduce((a,r)=>r.tgl<a?r.tgl:a,rows[0].tgl),akhir=rows.reduce((a,r)=>r.tgl>a?r.tgl:a,rows[0].tgl);
  const prog=monProgram().filter(r=>r.biaya>0),rugi=prog.filter(r=>r.donasi<r.biaya),biayaRugi=jml(rugi,'biaya');
  // Tujuh hari terakhir dibanding tujuh hari sebelumnya, dihitung dari tanggal terakhir data
  const t=Date.parse(m.sampai),hariKe=r=>Math.floor((t-Date.parse(r.tgl))/864e5),semua=monAkunBaris(),
    a7=semua.filter(r=>hariKe(r)<7),b7=semua.filter(r=>hariKe(r)>=7&&hariKe(r)<14),r7=rasio(jml(a7,'donasi'),jml(a7,'biaya')),rb=rasio(jml(b7,'donasi'),jml(b7,'biaya'));
  $('#monPembuka').textContent=`Biaya iklan ${rp(biaya)} menghasilkan donasi ${rp(donasi)} pada ${tgl(awal)}${awal===akhir?'':' sampai '+tgl(akhir)} (${num(hari)} hari). ROAS gabungan ${roas===null?'—':kali(roas)}.${AK?` Hanya akun ${AK}.`:''}`;
  const kartu=[
    ['Biaya iklan',rp(biaya),`${num(hari)} hari, ${num(new Set(rows.map(r=>r.akun)).size)} akun iklan`],
    ['Donasi',rp(donasi),`${num(purchase)} purchase tercatat di Meta`],
    ['ROAS gabungan',roas===null?'—':kali(roas),'Donasi per Rp1 biaya iklan',roas!==null&&roas<1],
    ['ROAS 7 hari terakhir',r7===null?'—':kali(r7),rb===null?`Sampai ${tgl(m.sampai)}`:`7 hari sebelumnya ${kali(rb)}`,r7!==null&&r7<1],
    ['Program di bawah ROAS 1',`${num(rugi.length)} dari ${num(prog.length)}`,rugi.length?`${rp(biayaRugi)} biaya iklan (${pct(biayaRugi/biaya)})`:'Tidak ada',false],
    ['Biaya per purchase Meta',purchase?rp(biaya/purchase):'—','Bukan donasi yang masuk']];
  $('#kpiMon').replaceChildren(...kartu.map(([k,v,s,r])=>{const d=document.createElement('div'),e=(n,x,c)=>{const o=document.createElement(n);o.textContent=x;if(c)o.className=c;d.append(o);};e('h3',k);e('strong',v,r?'rugi':'');e('p',s);return d;}));
}
// Pai transaksi dibayar. Irisan memakai kelas iris, bukan gaya fill, supaya tidak ikut efek batang
G.pai=el=>{isiKat();const rows=katBaris().filter(r=>r.dibayar).sort((a,b)=>b.dibayar-a.dibayar);if(!rows.length){kosong(el);return;}
  const t=katDibayar(),sempit=el.clientWidth<440,H=sempit?Math.min(360,el.clientWidth+20):Math.max(340,Math.min(400,sisa(el))),c=kanvas(el,H,'Transaksi web yang dibayar per kategori'),
    R=Math.max(90,Math.min(H/2-26,c.W/2-(sempit?16:108))),cx=c.W/2,cy=H/2,a=d3.pie().sort(null).value(r=>r.dibayar)(rows),arc=d3.arc().innerRadius(0).outerRadius(R),
    tip=r=>`${r.kategori}\n${num(r.dibayar)} transaksi dibayar (${pct(r.dibayar/t)})${r.program?`\n${num(r.program)} program`:''}`,klik=r=>pilihKat(KT===r.kategori?'':r.kategori),
    g=c.svg.append('g').attr('transform',`translate(${cx},${cy})`);
  g.selectAll('path').data(a).join('path').attr('class','iris').attr('d',arc).attr('data-kat',d=>d.data.kategori).classed('pucat',d=>!!KT&&d.data.kategori!==KT).style('--w',d=>warnaKat(d.data.kategori))
    .on('pointermove pointerdown',(e,d)=>c.tampil(e,tip(d.data))).on('pointerleave',c.hapus).on('click',(e,d)=>klik(d.data));
  // Label hanya untuk irisan yang cukup besar; sisanya ada di tabel dan tooltip
  const tengah=d=>(d.startAngle+d.endAngle)/2,besar=a.filter(d=>d.data.dibayar/t>=.03),dalam=besar.filter(d=>d.data.dibayar/t>=.1);
  // Label di sisi yang sama diberi jarak minimal 18 supaya tidak bertumpuk
  const yL=new Map(besar.map(d=>[d,-Math.cos(tengah(d))*(R+14)]));[1,-1].forEach(s=>{const u=besar.filter(d=>Math.sin(tengah(d))*s>0).sort((p,q)=>yL.get(q)-yL.get(p));u.forEach((d,i)=>{if(i)yL.set(d,Math.min(yL.get(d),yL.get(u[i-1])-18));});});
  if(!sempit)g.append('g').selectAll('text').data(besar).join('text').attr('class','label-iris').attr('x',d=>Math.sin(tengah(d))*(R+14)).attr('y',d=>yL.get(d)).attr('text-anchor',d=>Math.abs(Math.sin(tengah(d)))<.12?'middle':Math.sin(tengah(d))>0?'start':'end').attr('dy','.32em').text(d=>`${d.data.kategori} ${num(d.data.dibayar)}`);
  g.append('g').selectAll('text').data(dalam).join('text').attr('class',d=>'angka-iris'+(['Palestina','Sehat','Ramadhan','Bencana','Wash','Stunting','Akomodasi'].includes(d.data.kategori)?'':' gelap')).attr('x',d=>arc.centroid(d)[0]*1.2).attr('y',d=>arc.centroid(d)[1]*1.2).attr('text-anchor','middle').attr('dy','.32em').text(d=>pct(d.data.dibayar/t));
  c.kunci(rows.length,i=>{const [x,y]=arc.centroid(a[i]).map(v=>v*1.5);return{x:cx+x-13,y:cy+y-13,w:26,h:26,t:tip(rows[i])};},i=>klik(rows[i]),'melihat programnya');};
// Batang per metode: bagian pucat adalah transaksi yang tidak dibayar
G.metode=el=>{const rows=[...D.periode[B].metode].sort((a,b)=>b.dibayar-a.dibayar||b.trx-a.trx);if(!rows.length){kosong(el);return;}
  const b=Math.max(34,Math.min(44,Math.floor(sisa(el)/rows.length))),tb=Math.min(22,b-12),c=kanvas(el,rows.length*b,'Transaksi dibayar dan tidak dibayar per metode pembayaran'),
    tip=r=>`${r.metode}\nDibayar ${num(r.dibayar)} dari ${num(r.trx)} transaksi (${pct(r.dibayar/r.trx)})\nDonasi Rp${num(r.donasi)}`,
    teks=f=>c.svg.append('g').selectAll('text').data(rows).join('text').attr('y',(r,i)=>i*b+b/2).attr('dy','.32em').text(f),lebar=s=>d3.max(s.nodes(),n=>n.getComputedTextLength()),
    l=teks(r=>r.metode),v=teks(r=>`${num(r.dibayar)} (${pct(r.dibayar/r.trx)})`),x0=lebar(l)+12,x=d3.scaleLinear([0,d3.max(rows,r=>r.trx)],[0,Math.max(20,c.W-x0-lebar(v)-10)]),
    d=(p,q,i)=>{const w=q-p,y=i*b+(b-tb)/2,k=Math.min(4,w);return w<=0?'':`M${x0+p},${y}h${w-k}q${k},0 ${k},${k}v${tb-2*k}q0,${k} ${-k},${k}h${k-w}z`;};
  v.attr('x',r=>x0+x(r.trx)+8);
  c.svg.append('g').selectAll('path').data(rows).join('path').attr('d',(r,i)=>d(0,x(r.dibayar),i)).style('fill','var(--c1)');
  c.svg.append('g').selectAll('path').data(rows).join('path').attr('d',(r,i)=>r.trx>r.dibayar?d(r.dibayar?x(r.dibayar)+2:0,x(r.trx),i):'').style('fill','var(--c1p)');
  c.svg.append('g').selectAll('rect').data(rows).join('rect').attr('y',(r,i)=>i*b).attr('height',b).attr('width',c.W).style('fill','transparent').on('pointermove pointerdown',(e,r)=>c.tampil(e,tip(r))).on('pointerleave',c.hapus);
  c.kunci(rows.length,i=>({x:1,y:i*b+1,w:c.W-2,h:b-2,t:tip(rows[i])}));};

// Rekap Odoo: angka gabungan dari tab rekap_odoo_2026 (tanpa data pribadi)
const SBULAN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
Object.assign(T,{
  odoobulan:[()=>D.odoo?D.odoo.bulan:[],[['Bulan',bln,'ki',r=>r.b],['Checkout (trx)',r=>r.ck_trx,N],['Expired (trx)',r=>r.ex_trx,N],['Expired (Rp)',r=>r.ex,N],['Paid (trx)',r=>r.pd_trx,N],['Paid (Rp)',r=>r.pd,N]]],
  odooprogram:[()=>D.odoo?D.odoo.program:[],[['Program',r=>r.nama,'ki lebar'],['Transaksi',r=>r.trx,N],['Nominal (Rp)',r=>r.nominal,N]]],
  odoometode:[()=>D.odoo?D.odoo.metode:[],[['Metode',r=>r.nama,'ki'],['Transaksi',r=>r.trx,N],['Nominal (Rp)',r=>r.nominal,N]]]});
Object.assign(urut,{odoobulan:[0,1],odooprogram:[2,-1],odoometode:[2,-1]});
G.odoo=el=>{const rows=D.odoo?D.odoo.bulan:[];if(!rows.length){kosong(el);return;}
  const H=tinggi(el),c=kanvas(el,H,'Donasi Paid per bulan dari Odoo'),x=d3.scaleBand(rows.map(r=>r.b),[ki,c.W]).paddingInner(.25),
    y=d3.scaleLinear([0,d3.max(rows,r=>r.pd)||1],[H-ba,at]).nice(4),w=Math.min(36,x.bandwidth()),
    tip=r=>`${PANJANG[r.b-1]}\nPaid ${rp(r.pd)}\n${num(r.pd_trx)} transaksi`;
  sumbu(c,y,juta);c.svg.append('g').selectAll('path').data(rows).join('path').attr('d',r=>batang(x(r.b)+(x.bandwidth()-w)/2,y(r.pd),w,y(0)-y(r.pd))).style('fill','var(--c1)');
  c.svg.append('g').selectAll('text').data(rows).join('text').attr('x',r=>x(r.b)+x.bandwidth()/2).attr('y',H-6).attr('text-anchor','middle').text(r=>SBULAN[r.b-1]);
  c.svg.append('rect').attr('x',ki).attr('width',Math.max(0,c.W-ki)).attr('height',H).style('fill','transparent').on('pointermove pointerdown',e=>{const r=rows[Math.max(0,Math.min(rows.length-1,Math.floor((d3.pointer(e)[0]-ki)/x.step())))];c.tampil(e,tip(r));}).on('pointerleave',c.hapus);
  c.kunci(rows.length,i=>({x:x(rows[i].b)-1,y:1,w:x.bandwidth()+2,h:H-2,t:tip(rows[i])}));};
function kpiOdoo(){const o=D.odoo;$('#kpiOdoo').hidden=$('#odooPembuka').hidden=!o;if(!o)return;
  const t=(a,k)=>d3.sum(o.bulan,r=>r[k]),pd=t(0,'pd'),pt=t(0,'pd_trx'),semua=pt+t(0,'ex_trx')+t(0,'ck_trx'),ex=t(0,'ex');
  $('#odooPembuka').textContent=`Odoo mencatat donasi Paid ${rp(pd)} dari ${num(pt)} transaksi pada ${o.awal} sampai ${o.akhir}. Nominal Expired tidak wajar dan tidak dipakai sebagai donasi.`;
  const kartu=[['Donasi Paid',rp(pd),`${num(pt)} transaksi`],['Rata-rata per transaksi',rp(pd/pt),'Donasi Paid dibagi transaksi Paid'],['Transaksi Paid',pct(pt/semua),`${num(pt)} dari ${num(semua)} transaksi`],['Nominal Expired',rp(ex),'Tidak wajar, bukan potensi donasi',1],['Program ber-donasi',num(o.program.length),'Program dengan transaksi Paid'],['Metode pembayaran',num(o.metode.length),'Metode dengan transaksi Paid']];
  $('#kpiOdoo').replaceChildren(...kartu.map(([k,v,s,r])=>{const d=document.createElement('div'),e=(n,x,c)=>{const q=document.createElement(n);q.textContent=x;if(c)q.className=c;d.append(q);};e('h3',k);e('strong',v,r?'rugi':'');e('p',s);return d;}));}
function kosong(el){const p=document.createElement('p');p.className='kosong';p.textContent='Tidak ada data untuk bulan ini.';el.replaceChildren(p);}
function animasi(s){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;$$('[data-grafik]',s).forEach(e=>{const h=['kategori','metode'].includes(e.dataset.grafik);$$('svg path[style*="fill"]',e).forEach((p,i)=>{p.style.setProperty('--i',Math.min(i,40));p.classList.add('bar-anim');if(h)p.classList.add('mendatar');});$$('svg text',e).forEach(t=>{if(t.closest('g')&&!t.closest('.sumbu'))t.classList.add('teks-anim');});});}
function gambar(a=true){if(!D)return;const s=$('main section:not([hidden])');$$('[data-grafik]',s).forEach(e=>G[e.dataset.grafik](e));if(a)animasi(s);lebarLama=$('main').clientWidth;$$('[data-tabel]',s).forEach(e=>tabel(e,a,s!==bagianLalu));bagianLalu=s;$$('[data-unduh]',s).forEach(t=>{t.hidden=!T[t.dataset.unduh][0]().length;});if(s.id==='s-monitor')kpiMon();if(s.id==='s-odoo')kpiOdoo();}
new ResizeObserver(()=>{const w=$('main').clientWidth;if(w!==lebarLama){lebarLama=w;gambar(false);}}).observe($('main'));
let bagianLalu=null,lebarLama=0,tungguUbah;addEventListener('resize',()=>{clearTimeout(tungguUbah);tungguUbah=setTimeout(()=>gambar(false),120);});

document.body.classList.add('muat');
fetch('data/data.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json();}).then(d=>{D=d;document.body.classList.remove('muat');isi();isiAkun();isiProg();halaman();}).catch(e=>{document.body.classList.remove('muat');console.error(e);$('#gagal').hidden=false;});
halaman();

// Sorot batang yang dilewati kursor atau jari (hanya efek tampilan; tooltip tetap dari grafik)
(()=>{const cache=new WeakMap();let akhir=null;
  const ambil=svg=>{let c=cache.get(svg);if(!c){const h=!!svg.querySelector('path.mendatar')||svg.closest('[data-grafik=kategori],[data-grafik=metode]')!==null;c={h,b:[...svg.querySelectorAll('path[style*="fill"]')].map(p=>{const k=p.getBBox();return{p,m:h?k.y+k.height/2:k.x+k.width/2,t:h?k.height:k.width};})};cache.set(svg,c);}return c;};
  const bersih=()=>{if(akhir){akhir.classList.remove('ada-sorot');akhir.querySelectorAll('path.sorot').forEach(p=>p.classList.remove('sorot'));akhir=null;}};
  document.addEventListener('pointermove',e=>{const svg=e.target.closest&&e.target.closest('.grafik svg');if(!svg){bersih();return;}
    const r=svg.getBoundingClientRect(),c=ambil(svg);if(!c.b.length)return;const q=c.h?e.clientY-r.top:e.clientX-r.left;
    let min=1e9;c.b.forEach(o=>min=Math.min(min,Math.abs(o.m-q)));
    let n=0;c.b.forEach(o=>{const on=Math.abs(o.m-q)<=min+(c.h?2:6);o.p.classList.toggle('sorot',on);if(on)n++;});
    if(akhir&&akhir!==svg)bersih();akhir=svg;svg.classList.toggle('ada-sorot',n>0);},{passive:true});
  document.addEventListener('pointerleave',bersih);addEventListener('blur',bersih);
  new MutationObserver(()=>{akhir=null;}).observe(document.querySelector('main'),{childList:true,subtree:true});
})();
