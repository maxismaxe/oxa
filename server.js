const http = require('http'), fs = require('fs'), path = require('path');
const A = ['no', 'ad', 'sinif', 'tarih', 'suc', 'islem', 'ogretmen', 'aciklama'];
const pick = d => { const k = {}; A.forEach(a => k[a] = String(d[a] || '').slice(0, 500)); k.yildiz = Math.min(5, Math.max(0, +d.yildiz || 0)); return k; };
const pickE = d => { const k = {}; ['no', 'ad', 'etkinlik', 'tarih', 'aciklama'].forEach(a => k[a] = String(d[a] || '').slice(0, 300)); return k; };
const ad = s => String(s).replace(/[^\w.-]/g, '').slice(0, 40);

exports.baslat = (port, sifre, dosya) => {
  const fdir = path.join(path.dirname(dosya), 'foto'); fs.mkdirSync(fdir, { recursive: true });
  const oku = d => { try { return JSON.parse(fs.readFileSync(d, 'utf8')); } catch { return []; } };
  const yaz = (d, v) => { fs.writeFileSync(d + '.tmp', JSON.stringify(v)); fs.renameSync(d + '.tmp', d); };
  let db = oku(dosya), og = oku(dosya + '.og'), et = oku(dosya + '.et');
  const s = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x');
    r.setHeader('Access-Control-Allow-Origin', '*');
    r.setHeader('Access-Control-Allow-Headers', 'content-type,x-sifre');
    r.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
    r.setHeader('Content-Type', 'application/json');
    if (q.method === 'OPTIONS') { r.writeHead(204); return r.end(); }
    if ((q.headers['x-sifre'] ?? u.searchParams.get('s')) !== sifre) { r.writeHead(401); return r.end('{}'); }
    const m = u.pathname.match(/^\/api\/(kayit|ogrenci|foto|etkinlik)(?:\/([^/]+))?$/);
    if (!m) { r.writeHead(404); return r.end('{}'); }
    const kol = m[1], id = m[2] && decodeURIComponent(m[2]);
    if (kol === 'foto' && q.method === 'GET') {
      const f = path.join(fdir, ad(id) + '.jpg');
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.setHeader('Content-Type', 'image/jpeg'); return fs.createReadStream(f).pipe(r);
    }
    let b = ''; q.on('data', c => { b += c; if (b.length > 1e6) q.destroy(); });
    q.on('end', () => {
      try {
        let d = {}; try { d = b ? JSON.parse(b) : {}; } catch {}
        const yok = () => { r.writeHead(404); r.end('{}'); };
        if (kol === 'ogrenci') {
          if (q.method === 'DELETE') {
            const i = og.findIndex(x => x.no === id);
            if (i < 0) return yok();
            og.splice(i, 1); try { fs.unlinkSync(path.join(fdir, ad(id) + '.jpg')); } catch {}
            yaz(dosya + '.og', og); return r.end('{"ok":true}');
          }
          if (q.method === 'POST') {
            (Array.isArray(d.liste) ? d.liste : []).slice(0, 5000).forEach(x => {
              const no = String(x.no || '').slice(0, 40), a = String(x.ad || '').slice(0, 120), sinif = String(x.sinif || '').slice(0, 20);
              if (!no || !a) return;
              if (x.oto && og.some(y => y.ad.toLocaleLowerCase('tr') === a.toLocaleLowerCase('tr'))) return;
              const o = og.find(y => y.no === no);
              if (o) { o.ad = a; o.sinif = sinif; } else og.push({ no, ad: a, sinif, foto: 0 });
            });
            yaz(dosya + '.og', og); return r.end('{"ok":true}');
          }
          return r.end(JSON.stringify(og));
        }
        if (kol === 'foto') {
          const o = og.find(x => x.no === id);
          if (q.method !== 'PUT' || !o) return yok();
          fs.writeFileSync(path.join(fdir, ad(id) + '.jpg'), Buffer.from(String(d.data || '').replace(/^data:image\/\w+;base64,/, ''), 'base64'));
          o.foto = Date.now(); yaz(dosya + '.og', og); return r.end('{"ok":true}');
        }
        const nid = id && +id;
        if (kol === 'etkinlik') {
          if (q.method === 'GET') return r.end(JSON.stringify(et));
          if (q.method === 'POST') { const k = pickE(d); k.id = et.reduce((x, y) => Math.max(x, y.id), 0) + 1; et.push(k); }
          else { const i = et.findIndex(x => x.id === nid); if (i < 0) return yok(); et.splice(i, 1); }
          yaz(dosya + '.et', et); return r.end('{"ok":true}');
        }
        if (q.method === 'GET') return r.end(JSON.stringify(db));
        if (q.method === 'POST') { const k = pick(d); k.id = db.reduce((x, y) => Math.max(x, y.id), 0) + 1; k.eklenme = new Date().toISOString(); db.push(k); }
        else {
          const i = db.findIndex(x => x.id === nid);
          if (i < 0) return yok();
          if (q.method === 'PUT') db[i] = { ...pick(d), id: nid, eklenme: db[i].eklenme }; else db.splice(i, 1);
        }
        yaz(dosya, db); r.end('{"ok":true}');
      } catch (e) { r.writeHead(500); r.end('{}'); }
    });
  });
  s.on('error', e => console.error(e.message));
  return s.listen(port);
};

if (require.main === module) exports.baslat(process.env.PORT || 3000, process.env.SIFRE || 'degistir', process.env.DOSYA || 'veri.json');
