/* Benkashoes — serveur de la boutique.
   Zéro dépendance npm : uniquement la bibliothèque standard de Node.
   Sert le site, reçoit les commandes, protège l'espace atelier. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const {prixBlackFriday} = require('./src/scripts/02b-black-friday-prix.js');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '.data');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(DATA_DIR, 'boutique.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
/* On compare des empreintes de longueur fixe : comparer les chaînes elles-mêmes
   révélerait la longueur du mot de passe par le temps de réponse. */
const PW_HASH = ADMIN_PASSWORD ? crypto.createHash('sha256').update(ADMIN_PASSWORD).digest() : null;
/* Derrière un proxy (Railway, Cloudflare) l'adresse du client est dans
   x-forwarded-for ; ailleurs cet en-tête est écrit par le client lui-même et
   permettrait de remettre à zéro la limitation de débit à chaque requête. */
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DUREE_SESSION = 8 * 3600e3;
const sessions = new Map();

/* ---------- catalogue de référence : le serveur fait foi sur les prix ---------- */
const SIZES = [37, 38, 39, 40, 41];
const COLORS = ['camel','cognac','chocolat','noir','beige','marron','taupe','tabac','burgundy','gris','marine','bleu-marine'];
const SEED = {
  // Référence initiale AS du 22 novembre 2026, avant déduction des commandes.
  as: {price:299,colors:['camel','cognac','noir','chocolat'],stock:{camel:[6,6,6,6,6],cognac:[6,6,6,6,6],noir:[12,12,12,12,12],chocolat:[6,6,6,6,6]}},
  oslo: {price:299, sizes:[36,37,38,39,40], colors:['noir','gris','bleu-marine','burgundy','marron','tabac','beige','taupe'],
    stock:{noir:[10,10,10,10,10],gris:[5,5,5,5,5],'bleu-marine':[5,5,5,5,5],burgundy:[5,5,5,5,5],
      marron:[5,5,5,5,5],tabac:[5,5,5,5,5],beige:[5,5,5,4,4],taupe:[5,5,5,5,5]}},
  opus:    { price: 279, colors: ['burgundy','noir','beige','marron','taupe','tabac','gris','marine'], stock: [9,16,21,18,11] },
  stepy:   { price: 259, colors: ['beige','noir','marron','gris','marine'],                            stock: [7,13,17,14,8] },
  western: { price: 359, colors: ['noir'],                                                             stock: [4,7,9,8,5] },
};
const SHIP_FREE = 0, SHIP_COST = 0;
const STATUSES = ['nouvelle','confirmee','expediee','livree','annulee'];

/* ---------- stockage : un fichier JSON, écritures sérialisées ---------- */
let db = { orders: [], catalog: null, seq: 0 };
let writing = Promise.resolve();
let stockageIndisponible = false;

/* Le stock vit en grille « coloris -> une valeur par pointure ». SEED accepte
   une grille par coloris, ou une ancienne ligne commune à tous les coloris.
   Chaque ligne est copiée : une vente ne doit jamais modifier la référence
   initiale ni le stock d'un autre coloris. Les valeurs déjà en base priment. */
function grilleSeed(id) {
  const p = SEED[id], g = {};
  for (const c of p.colors) {
    const ligne = Array.isArray(p.stock) ? p.stock : p.stock[c];
    g[c] = Array.isArray(ligne) ? ligne.slice() : SIZES.map(() => 0);
  }
  return g;
}
/* La grille en vigueur pour un modèle, quelle que soit la forme trouvée en
   base : une base écrite avant ce changement contient un seul tableau, on le
   déplie plutôt que de repartir de zéro et d'effacer le travail de l'atelier. */
function grille(id) {
  const v = db.catalog.stock[id];
  if (v && !Array.isArray(v)) return v;
  if (Array.isArray(v)) { const g = {}; for (const c of SEED[id].colors) g[c] = v.slice(); return g; }
  return grilleSeed(id);
}
function defaultCatalog() {
  const prices = {}, stock = {};
  for (const [id, p] of Object.entries(SEED)) { prices[id] = p.price; stock[id] = grilleSeed(id); }
  return { prices, stock };
}
async function load() {
  await fsp.mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  const emplacement = await fsp.realpath(DATA_DIR);
  const vitrine = await fsp.realpath(PUBLIC_DIR);
  if (emplacement === vitrine || emplacement.startsWith(vitrine + path.sep)) throw Error('Le stockage doit être hors du dossier public.');
  try {
    const raw = JSON.parse(await fsp.readFile(DB_FILE, 'utf8'));
    if (!Array.isArray(raw.orders) || !raw.catalog?.prices) throw Error('Format de stockage invalide.');
    db.orders = raw.orders;
    db.catalog = raw.catalog && raw.catalog.prices ? raw.catalog : defaultCatalog();
    db.catalog.stock ||= {};
    // L'ajout d'un modèle se fait une seule fois. Une quantité déjà à zéro reste à zéro.
    for (const [id, product] of Object.entries(SEED)) {
      if (!(id in db.catalog.prices)) db.catalog.prices[id] = product.price;
      if (!(id in db.catalog.stock)) db.catalog.stock[id] = grilleSeed(id);
    }
    db.seq = Number(raw.seq) || 0;
    console.log(`[benkashoes] base chargée : ${db.orders.length} commande(s)`);
  } catch (error) {
    // Une base illisible ne doit jamais être remplacée par une base vierge.
    if (error.code !== 'ENOENT') throw error;
    db.catalog = defaultCatalog();
    console.log('[benkashoes] nouvelle base créée');
  }
}
function save() {
  writing = writing.then(async () => {
    const tmp = DB_FILE + '.tmp';
    await fsp.writeFile(tmp, JSON.stringify(db), {encoding:'utf8', mode:0o600});
    await fsp.rename(tmp, DB_FILE);
  }).catch(e => {
    stockageIndisponible = true;
    throw e;
  });
  return writing;
}

/* ---------- jetons de session ---------- */
// Une session opaque par connexion, révocable côté serveur. La mémoire ne
// contient que son empreinte et son expiration, jamais le jeton réutilisable.
function cleSession(token) {
  return crypto.createHmac('sha256', SECRET).update(token).digest('base64url');
}
function makeToken() {
  const now = Date.now();
  for (const [key, expires] of sessions) if (expires <= now) sessions.delete(key);
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(cleSession(token), now + DUREE_SESSION);
  return token;
}
function isAdmin(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return false;
  const key = cleSession(h.slice(7));
  if (sessions.get(key) > Date.now()) return true;
  sessions.delete(key);
  return false;
}

/* ---------- limitation du débit ---------- */
const hits = new Map();
function tooMany(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter(expire => expire > now);
  if (arr.length >= max) return true;
  if (hits.size >= 5000 && !hits.has(key)) {
    for (const [k, v] of hits) if (v.at(-1) <= now) hits.delete(k);
    if (hits.size >= 5000) return true;
  }
  arr.push(now + windowMs); hits.set(key, arr);
  return false;
}
const ipOf = req => (TRUST_PROXY && (req.headers['x-forwarded-for'] || '').split(',')[0].trim())
  || req.socket.remoteAddress || 'inconnu';

/* ---------- utilitaires ---------- */
const str = (v, max) => typeof v === 'string'
  ? v.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').trim().slice(0, max) : '';
function newRef() {
  const d = new Date();
  const y = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0');
  db.seq = (db.seq + 1) % 10000;
  const A = 'ACDEFHJKLMNPRTUVWXY34789';
  for (let essai = 0; essai < 50; essai++) {
    let r = ''; for (let i = 0; i < 5; i++) r += A[crypto.randomInt(A.length)];
    const ref = `BS-${y}-${r}`;
    if (!db.orders.some(o => o.ref === ref)) return ref;   // deux commandes ne partagent jamais une référence
  }
  return `BS-${y}-${Date.now().toString(36).toUpperCase()}`;
}
function json(res, code, body) {
  const s = JSON.stringify(body);
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(res.req && res.req.method === 'HEAD' ? undefined : s);
}
/* Le script de routage commun est signé lors de la génération des pages.
   L'atelier Node n'a besoin d'aucun domaine tiers. */
const page = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
const routage = page.match(/<script>([\s\S]*?)<\/script>/);
if (!routage) throw Error('Page non construite. Exécuter npm run build.');
const hashRoutage = crypto.createHash('sha256').update(routage[1]).digest('base64');
const CSP = [
  "default-src 'self'", "base-uri 'none'", "object-src 'none'", "frame-src 'none'",
  "worker-src 'none'", "frame-ancestors 'none'", "form-action 'none'",
  "script-src 'self' 'sha256-" + hashRoutage + "'", "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'", "font-src 'self'", "img-src 'self' data:",
  "connect-src 'self'",
].join('; ');
function durcir(res, chiffre) {
  res.setHeader('content-security-policy', chiffre ? CSP + '; upgrade-insecure-requests' : CSP);
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('referrer-policy', 'strict-origin');
  res.setHeader('permissions-policy', 'geolocation=(), camera=(), microphone=(), payment=(), usb=()');
  res.setHeader('cross-origin-opener-policy', 'same-origin');
  res.setHeader('cross-origin-resource-policy', 'same-origin');
  if (chiffre) res.setHeader('strict-transport-security', 'max-age=31536000; includeSubDomains');
}
function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => {
      n += c.length;
      if (n <= limit) chunks.push(c);
      else if (n - c.length <= limit) reject(new RangeError('trop volumineux'));
    });
    req.on('end', () => {
      if (n > limit) return;
      try {
        const data = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error();
        resolve(data);
      } catch { reject(new Error('json invalide')); }
    });
    req.on('error', reject);
  });
}

/* ---------- validation d'une commande ---------- */
function buildOrder(input, source) {
  const rawItems = Array.isArray(input?.items) ? input.items : [];
  if (rawItems.length > 40) return {error:'Trop de lignes dans la commande.'};
  if (!rawItems.length) return { error: 'Aucun article dans la commande.' };
  let items = [];
  for (const it of rawItems) {
    if (typeof it?.id !== 'string' || !Object.hasOwn(SEED,it.id)) return {error:'Modèle inconnu.'};
    const p = SEED[it.id];
    const unit = db.catalog.prices[it.id] ?? p.price;
    if (!Number.isFinite(unit) || unit <= 0) return {error:'Ce modèle est en présentation. Les commandes ouvriront prochainement.'};
    const colorKey = COLORS.includes(it.colorKey) && p.colors.includes(it.colorKey) ? it.colorKey : null;
    if (!colorKey) return { error: 'Couleur indisponible pour ce modèle.' };
    const size = Number(it.size);
    if (!(p.sizes || SIZES).includes(size)) return { error: 'Pointure invalide.' };
    const q = Number(it.q);
    if (!Number.isInteger(q) || q < 1 || q > 10) return { error: 'Quantité invalide.' };
    items.push({ id: it.id, name: str(it.name, 40) || it.id, color: str(it.color, 40), colorKey, size, q,
                 unit });
  }
  // stock
  const need = {};
  // La clé porte le coloris : deux cuirs de la même pointure ne puisent plus
  // dans le même tas.
  for (const it of items) { const k = it.id + ':' + it.colorKey + ':' + it.size; need[k] = (need[k] || 0) + it.q; }
  for (const [k, q] of Object.entries(need)) {
    const [id, colorKey, size] = k.split(':');
    const have = (grille(id)[colorKey] || [])[(SEED[id].sizes || SIZES).indexOf(Number(size))] ?? 0;
    if (have < q) return { error: `Stock insuffisant : ${id} ${colorKey} en pointure ${size}.` };
  }
  const c = input.customer || {};
  const customer = { name: str(c.name, 80), phone: str(c.phone, 40), email: str(c.email, 120),
                     addr: str(c.addr, 200), zip: str(c.zip, 20), city: str(c.city, 80), country: str(c.country, 60) || 'Maroc' };
  if (!customer.name) return { error: 'Le nom du client est obligatoire.' };
  if (source === 'boutique') {
    for (const k of ['phone', 'addr', 'city']) if (!customer[k]) return { error: 'Coordonnées de livraison incomplètes.' };
    if (customer.country !== 'Maroc') return {error:'Adresse de livraison hors Maroc.'};
    if (!/^[0-9+().\s-]+$/.test(customer.phone) || !/^\d{8,15}$/.test(customer.phone.replace(/\D/g,''))) return {error:'Téléphone invalide.'};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(customer.email)) return { error: 'Adresse e-mail invalide.' };
  }
  const pricing = prixBlackFriday(items, source === 'boutique');
  items = pricing.items;
  const sub = pricing.sub;
  const ship = pricing.packs || sub >= SHIP_FREE ? 0 : SHIP_COST;
  if (input.expectedTotal !== undefined && Number(input.expectedTotal) !== sub + ship)
    return { error: 'Le montant a changé. Actualisez votre panier avant de commander.' };
  // décrément du stock
  for (const [k, q] of Object.entries(need)) {
    const [id, colorKey, size] = k.split(':');
    const g = grille(id), n = {};
    for (const c of SEED[id].colors) {
      const initial = SEED[id].stock;
      const repli = Array.isArray(initial) ? initial : initial[c];
      n[c] = (Array.isArray(g[c]) ? g[c] : Array.isArray(repli) ? repli : SIZES.map(() => 0)).slice();
    }
    const ix = (SEED[id].sizes || SIZES).indexOf(Number(size));
    n[colorKey][ix] = Math.max(0, (n[colorKey][ix] ?? 0) - q);
    db.catalog.stock[id] = n;
  }
  return { order: { ref: newRef(), createdAt: new Date().toISOString(),
    status: source === 'atelier' ? 'confirmee' : 'nouvelle', source, items, customer,
    note: str(input.note, 500), discount: pricing.discount, packs: pricing.packs, sub, ship, total: sub + ship, currency: 'MAD', stockDeducted: true } };
}

/* ---------- fichiers statiques ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.avif':'image/avif', '.woff2':'font/woff2', '.csv':'text/csv; charset=utf-8',
  '.mp3': 'audio/mpeg', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8' };
function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname).replace(/\\+/g, '/'); }
  catch (_) { res.writeHead(400).end('Chemin invalide'); return; }
  if (rel.endsWith('/')) rel += 'index.html';
  if (rel.includes('\u0000')) { res.writeHead(400).end('Chemin invalide'); return; }
  const file = path.resolve(PUBLIC_DIR, '.' + path.posix.normalize('/' + rel));
  // startsWith(PUBLIC_DIR) seul laisserait passer un dossier voisin nommé
  // « public-sauvegarde » : on exige le séparateur.
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403).end('Interdit'); return; }
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory() && !pathname.endsWith('/')) {
      const query=new URL(req.url,'http://local').search;
      res.writeHead(308, {location:pathname+'/'+query}).end();return;
    }
    if (err || !st.isFile()) {
      // Un fichier manquant répond 404 ; seule une adresse sans extension
      // retombe sur la page, sinon les moteurs indexeraient des pages fantômes.
      if (/\.[a-z0-9]{1,8}$/i.test(rel) && !rel.endsWith('.html')) { res.writeHead(404).end('Introuvable'); return; }
      const idx = path.join(PUBLIC_DIR, 'index.html');
      return fs.createReadStream(idx).on('error', () => res.writeHead(404).end('Introuvable'))
        .once('open', () => res.writeHead(404, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' })).pipe(res);
    }
    const ext = path.extname(file).toLowerCase();
    const cache = ext === '.html' ? 'no-cache' : 'public, max-age=3600';
    const headers = { 'content-type': TYPES[ext] || 'application/octet-stream',
      'content-length': st.size, 'cache-control': cache };
    let range;
    if (ext === '.mp3') {
      headers['accept-ranges'] = 'bytes';
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (match && (match[1] || match[2])) {
        const start = match[1] ? Number(match[1]) : Math.max(0, st.size - Number(match[2]));
        const end = match[1] && match[2] ? Math.min(Number(match[2]), st.size - 1) : st.size - 1;
        if (start > end) {
          res.writeHead(416, { 'content-range': 'bytes */' + st.size }).end();
          return;
        }
        range = { start, end };
        headers['content-range'] = `bytes ${start}-${end}/${st.size}`;
        headers['content-length'] = end - start + 1;
      }
    }
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file, range).pipe(res);
  });
}

/* ---------- serveur ---------- */
const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); }
  catch { return json(res, 400, {error:'Adresse invalide.'}); }
  const p = url.pathname;
  // Railway et Cloudflare terminent le TLS en amont : l'en-tête dit si le
  // client, lui, était bien en HTTPS. Sans cela on promettrait HSTS en clair.
  durcir(res, TRUST_PROXY ? req.headers['x-forwarded-proto'] === 'https' : !!req.socket.encrypted);

  if (!p.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Méthode non autorisée' });
    return serveStatic(req, res, p);
  }

  try {
    if (stockageIndisponible) return json(res, 503, {error:'Service temporairement indisponible.'});
    if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, {error:'Origine refusée.'});
    if (['POST','PUT','PATCH'].includes(req.method) && !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
      return json(res, 415, {error:'Format JSON attendu.'});
    /* ouvert à tous : le catalogue */
    if (p === '/api/catalog' && req.method === 'GET') {
      return json(res, 200, { prices: db.catalog.prices, stock: db.catalog.stock, protege: !!ADMIN_PASSWORD });
    }

    /* ouvert à tous : passer commande */
    if (p === '/api/orders' && req.method === 'POST') {
      if (tooMany('cmd:' + ipOf(req), 10, 3600e3)) return json(res, 429, { error: 'Trop de commandes envoyées. Réessayez dans une heure.' });
      const body = await readBody(req);
      const r = buildOrder(body, 'boutique');
      if (r.error) return json(res, 400, { error: r.error });
      db.orders.unshift(r.order); await save();
      console.log(`[benkashoes] commande ${r.order.ref} — ${r.order.total} DH`);
      return json(res, 201, { order: r.order });
    }

    /* connexion à l'espace atelier */
    if (p === '/api/login' && req.method === 'POST') {
      if (tooMany('log:' + ipOf(req), 8, 900e3)) return json(res, 429, { error: 'Trop de tentatives. Réessayez dans 15 minutes.' });
      if (!PW_HASH) return json(res, 503, { error: "Aucun mot de passe n'est configuré sur le serveur." });
      const { password } = await readBody(req, 4096);
      const a = crypto.createHash('sha256').update(String(password || '')).digest();
      const ok = crypto.timingSafeEqual(a, PW_HASH);
      if (!ok) { await new Promise(r => setTimeout(r, 400)); return json(res, 401, { error: 'Mot de passe incorrect.' }); }
      return json(res, 200, { token: makeToken() });
    }

    /* tout le reste est réservé à l'atelier */
    if (!isAdmin(req)) return json(res, 401, { error: 'Connexion requise.' });

    if (p === '/api/logout' && req.method === 'POST') {
      sessions.delete(cleSession(req.headers.authorization.slice(7)));
      return json(res, 200, {ok:true});
    }
    if (p === '/api/session' && req.method === 'GET') return json(res, 200, { ok: true });

    if (p === '/api/orders' && req.method === 'GET') return json(res, 200, { orders: db.orders });

    if (p === '/api/orders' && req.method === 'PUT') { // saisie manuelle
      const body = await readBody(req);
      const r = buildOrder(body, 'atelier');
      if (r.error) return json(res, 400, { error: r.error });
      db.orders.unshift(r.order); await save();
      return json(res, 201, { order: r.order });
    }

    const m = p.match(/^\/api\/orders\/([A-Za-z0-9-]{1,24})$/);
    if (m) {
      const i = db.orders.findIndex(o => o.ref === m[1]);
      if (i < 0) return json(res, 404, { error: 'Commande introuvable.' });
      if (req.method === 'PATCH') {
        const body = await readBody(req, 8192);
        if (body.status && !STATUSES.includes(body.status)) return json(res, 400, { error: 'Statut inconnu.' });
        if (body.status) db.orders[i].status = body.status;
        if (typeof body.note === 'string') db.orders[i].note = str(body.note, 500);
        await save();
        return json(res, 200, { order: db.orders[i] });
      }
      if (req.method === 'DELETE') { db.orders.splice(i, 1); await save(); return json(res, 200, { ok: true }); }
    }

    if (p === '/api/catalog' && req.method === 'PUT') {
      const body = await readBody(req);
      const prices = {}, stock = {};
      for (const id of Object.keys(SEED)) {
        const pr = Number(body.prices?.[id]);
        prices[id] = Number.isFinite(pr) && pr > 0 && pr <= 100000 ? Math.round(pr) : db.catalog.prices[id];
        /* Le stock est une grille « coloris -> [une valeur par pointure] ».
           L'ancienne forme — un seul tableau pour tous les coloris — est
           encore acceptée et dépliée sur chaque coloris : une base écrite
           avant ce changement ne doit pas remettre la boutique à zéro. */
        const borne = v => { const n = Math.round(Number(v));
          return Number.isFinite(n) && n >= 0 ? Math.min(n, 99999) : 0; };
        const ligne = a => Array.isArray(a) && a.length === SIZES.length ? a.map(borne) : null;
        const brut = body.stock?.[id];
        const recu = {};
        if (ligne(brut)) { for (const c of SEED[id].colors) recu[c] = ligne(brut); }
        else if (brut && typeof brut === 'object') {
          for (const c of SEED[id].colors) { const l = ligne(brut[c]); if (l) recu[c] = l; }
        }
        stock[id] = {...grille(id), ...recu};
      }
      db.catalog = { prices, stock }; await save();
      return json(res, 200, { prices, stock });
    }

    return json(res, 404, { error: 'Route inconnue.' });
  } catch (e) {
    if (stockageIndisponible) {
      console.error('[benkashoes] stockage indisponible, vérification requise');
      return json(res, 503, {error:'Enregistrement non confirmé.'});
    }
    if (e instanceof RangeError) return json(res, 413, {error:'Envoi trop volumineux.'});
    return json(res, 400, { error: 'Requête invalide.' });
  }
});

server.headersTimeout = 10000;
server.requestTimeout = 20000;
server.keepAliveTimeout = 5000;
server.maxHeadersCount = 60;

load().then(() => server.listen(PORT, process.env.BIND_ADDRESS || undefined, () => {
  console.log(`[benkashoes] en écoute sur le port ${server.address().port}`);
  if (!ADMIN_PASSWORD) console.warn('[benkashoes] ATTENTION : ADMIN_PASSWORD non défini — espace atelier inaccessible.');

  if (!TRUST_PROXY) console.warn('[benkashoes] TRUST_PROXY non défini — derrière un proxy, posez TRUST_PROXY=1 pour que la limitation de débit voie la vraie adresse.');
})).catch(()=>{
  console.error('[benkashoes] démarrage suspendu, vérifier le stockage et les droits du répertoire.');
  process.exitCode=1;
});
