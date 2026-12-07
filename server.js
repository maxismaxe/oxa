const http = require('http'), fs = require('fs');
const A = ['no', 'ad', 'sinif', 'tarih', 'suc', 'islem', 'ogretmen', 'aciklama'];
const pick = d => { const k = {}; A.forEach(a => k[a] = String(d[a] || '').slice(0, 500)); k.yildiz = Math.min(5, Math.max(0, +d.yildiz || 0)); return k; };

exports.baslat = (port, sifre, dosya) => {
  let db = []; try { db = JSON.parse(fs.readFileSync(dosya, 'utf8')); } catch {}
  const yaz = () => { fs.writeFileSync(dosya + '.tmp', JSON.stringify(db)); fs.renameSync(dosya + '.tmp', dosya); };
  const s = http.createServer((q, r) => {
    r.setHeader('Access-Control-Allow-Origin', '*');
    r.setHeader('Access-Control-Allow-Headers', 'content-type,x-sifre');
    r.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
    r.setHeader('Content-Type', 'application/json');
    if (q.method === 'OPTIONS') { r.writeHead(204); return r.end(); }
    if (q.headers['x-sifre'] !== sifre) { r.writeHead(401); return r.end('{}'); }
    const m = q.url.match(/^\/api\/kayit(?:\/(\d+))?$/);
    if (!m) { r.writeHead(404); return r.end('{}'); }
    let b = ''; q.on('data', c => { b += c; if (b.length > 1e6) q.destroy(); });
    q.on('end', () => {
      const id = m[1] && +m[1]; let d = {}; try { d = b ? JSON.parse(b) : {}; } catch {}
      if (q.method === 'GET') return r.end(JSON.stringify(db));
      if (q.method === 'POST') { const k = pick(d); k.id = db.reduce((x, y) => Math.max(x, y.id), 0) + 1; db.push(k); }
      else {
        const i = db.findIndex(x => x.id === id);
        if (i < 0) { r.writeHead(404); return r.end('{}'); }
        if (q.method === 'PUT') db[i] = { ...pick(d), id }; else db.splice(i, 1);
      }
      yaz(); r.end('{"ok":true}');
    });
  });
  s.on('error', e => console.error(e.message));
  return s.listen(port);
};

if (require.main === module) exports.baslat(process.env.PORT || 3000, process.env.SIFRE || 'degistir', process.env.DOSYA || 'veri.json');
