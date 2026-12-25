#!/usr/bin/env node
// Après la construction du site, lancer npm run benka:apercu -- /collection/
// NODE_PATH peut viser une installation temporaire. CHROME_PATH est facultatif.
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {once} = require('node:events');

const root = fs.realpathSync(path.resolve(__dirname, '..'));
const pages = new Set(['/', '/collection/', '/showroom/', '/maison/', '/aide/', '/confidentialite/']);
const mime = new Map(Object.entries({
  css:'text/css', js:'text/javascript', png:'image/png', webp:'image/webp',
  jpg:'image/jpeg', jpeg:'image/jpeg', avif:'image/avif', svg:'image/svg+xml',
  woff2:'font/woff2', mp4:'video/mp4'
}));

function servir(req, res) {
  const refuser = status => { res.writeHead(status); res.end(); };
  if (req.method !== 'GET') return refuser(405);
  if (req.headers.host !== '127.0.0.1:' + req.socket.localPort) return refuser(403);
  const route = req.url.split('?')[0];
  const page = pages.has(route);
  const config = route === '/pilotage/config.json';
  const type = config ? 'application/json' : page ? 'text/html; charset=utf-8' : mime.get(path.extname(route).slice(1));
  if (!page && !config && (!type || !/^\/assets\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)+$/.test(route))) return refuser(404);
  const file = path.join(root, route, page ? 'index.html' : '');
  try {
    // Aucune redirection par lien symbolique, même à l’intérieur du dépôt.
    if (fs.realpathSync(file) !== file || !fs.statSync(file).isFile()) return refuser(404);
    const body = fs.readFileSync(file);
    res.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
    res.end(body);
  } catch { refuser(404); }
}

async function main() {
  const cible = process.argv[2] || '/';
  const route = cible.split(/[?#]/)[0];
  if (!pages.has(route) || process.argv.length > 3) throw Error('Page attendue : ' + [...pages].join(', '));
  const tmp = fs.realpathSync(os.tmpdir());
  if (tmp === root || tmp.startsWith(root + path.sep)) throw Error('Choisir un TMPDIR hors du dépôt.');
  let pw;
  try { pw = require('playwright'); }
  catch { pw = require('playwright-core'); }
  const server = http.createServer(servir);
  let browser;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await pw.chromium.launch({
      executablePath: process.env.CHROME_PATH || undefined,
      args:['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
    });
    const ctx = await browser.newContext({
      ...pw.devices['iPhone 15 Pro Max'], viewport:{width:440,height:956}, screen:{width:440,height:956},
      isMobile:true, hasTouch:true, deviceScaleFactor:3, locale:'fr-FR',
      reducedMotion:'reduce', serviceWorkers:'block', acceptDownloads:false
    });
    const erreurs = new Set();
    const local = url => new URL(url).origin === origin;
    // Installer les barrières avant la première navigation, y compris pour les fenêtres secondaires.
    await ctx.route('**/*', route => {
      const r = route.request();
      if (r.method() !== 'GET') erreurs.add('Méthode bloquée : ' + r.method());
      return r.method() === 'GET' && local(r.url()) ? route.continue() : route.abort('blockedbyclient');
    });
    await ctx.routeWebSocket('**/*', ws => ws.close());
    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror', e => erreurs.add(e.message));
    page.on('response', r => {
      if (local(r.url()) && r.status() >= 400) erreurs.add(r.status() + ' ' + new URL(r.url()).pathname);
    });
    page.on('requestfailed', r => {
      if (local(r.url()) && r.failure()?.errorText !== 'net::ERR_ABORTED') erreurs.add('Échec local : ' + new URL(r.url()).pathname);
    });
    await page.goto(origin + cible, {waitUntil:'load'});
    const refus = page.getByRole('button', {name:/^(?:tout refuser|refuser(?: tout| les cookies)?)$/i});
    if (await refus.isVisible()) await refus.click();
    const bilan = await page.evaluate(async () => {
      await document.fonts.ready;
      const visible = el => el && el.getBoundingClientRect().height > 0 &&
        el.checkVisibility({opacityProperty:true, visibilityProperty:true});
      const dansVue = el => {
        const r = el.getBoundingClientRect();
        return visible(el) && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0;
      };
      const images = [...document.images].filter(dansVue);
      await Promise.allSettled(images.map(img => img.decode()));
      const h1 = document.querySelector('#shopview main h1');
      const problemes = [];
      if (!visible(h1) || !h1.innerText.trim() || !dansVue(document.querySelector('#shopview main')))
        problemes.push('Contenu principal non visible');
      if (!document.querySelector('link[rel="stylesheet"]')?.sheet || document.documentElement.classList.contains('degrade'))
        problemes.push('Styles absents ou affichage dégradé');
      if (images.some(img => !img.naturalWidth)) problemes.push('Image visible non chargée');
      const largeur = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
      if (largeur > innerWidth || innerWidth !== 440) problemes.push('Largeur ' + largeur + ' px pour une vue de ' + innerWidth + ' px');
      return {titre:document.title, problemes};
    });
    bilan.problemes.forEach(m => erreurs.add(m));
    const capture = path.join(fs.mkdtempSync(path.join(tmp, 'benka-mobile-')), 'iphone.png');
    await page.screenshot({path:capture, animations:'disabled', timeout:12000});
    console.log(bilan.titre + ' · 440 × 956 · Chromium\n' + capture);
    if (erreurs.size) throw Error([...erreurs].join('\n'));
  } finally {
    server.close();
    server.closeAllConnections();
    if (browser) await browser.close();
  }
}

main().catch(e => {console.error(e.message); process.exitCode = 1;});
