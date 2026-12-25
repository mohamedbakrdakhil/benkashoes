# -*- coding: utf-8 -*-
"""Remplace @@CSP@@ dans le HTML construit par une politique de sécurité
du contenu où chaque script en ligne est désigné par son empreinte.

Depuis que les polices sont servies par le site lui-même, la page ne contacte
plus aucune origine extérieure : la politique se referme sur 'self'.

Un script injecté dans la page n'aurait alors ni la bonne empreinte pour
s'exécuter, ni le droit de se connecter ailleurs pour emporter ce qu'il a lu.
Appelé par build.sh ; si quelque chose cloche, on retombe sur une politique
sans empreintes plutôt que de livrer une page muette."""
import base64, hashlib, io, json, re, sys

CHEMIN = sys.argv[1]
h = io.open(CHEMIN, encoding='utf-8').read()
# Les autorisations du catalogue viennent du JS vraiment livré par ce build.
code = h if len(sys.argv) < 3 else io.open(sys.argv[2], encoding='utf-8').read()

# Un bloc application/ld+json n'est pas exécuté : le navigateur ne consulte
# jamais script-src pour lui. Le sceller ne protégeait rien et faisait changer
# la politique de sécurité à chaque retouche du catalogue.
DONNEES = re.compile(r'type\s*=\s*["\']application/(ld\+json|json)["\']', re.I)

empreintes = []
for m in re.finditer(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>', h, re.S):
    if DONNEES.search(m.group(1)):
        continue
    d = hashlib.sha256(m.group(2).encode('utf-8')).digest()
    empreintes.append("'sha256-" + base64.b64encode(d).decode('ascii') + "'")

if not empreintes:
    sys.exit("csp.py : aucun script en ligne trouvé")

script_src = "'self' " + ' '.join(empreintes)

# Le même tableau fournit les destinations JS, le repli sans JS et les autorisations CSP.
configuration = re.search(r'\bconst META_PIXELS\s*=\s*(\[[^\]]*\])', code)
pixels = json.loads(configuration.group(1)) if configuration else []
if any(not isinstance(p, str) or not re.fullmatch(r'[0-9]+', p) for p in pixels) or len(set(pixels)) != len(pixels):
    sys.exit('csp.py : identifiant de pixel Meta invalide ou en double')
images = ["'self'", 'data:']
if pixels:
    script_src += ' https://connect.facebook.net'
    images.append('https://www.facebook.com')
    secours = ''.join(
        f'<img height="1" width="1" alt="" hidden src="https://www.facebook.com/tr?id={p}&amp;ev=PageView&amp;noscript=1">'
        for p in pixels
    )
    h = h.replace('<body>', '<body>\n<noscript>' + secours + '</noscript>', 1)
    print(f'  pixels Meta : {len(pixels)} configurés')

# La page ne se connecte qu'à elle-même. Seule exception : si le tableur de
# l'atelier est configuré, on ouvre juste ce qu'il faut pour lui parler —
# Apps Script répond derrière une redirection, d'où les deux origines. Tant
# que SHOP.tableur est vide, la politique reste entièrement refermée.
outils = re.search(r'\bconst MESURE\s*=\s*(\{[^}]*\})', code)
outils = json.loads(re.sub(r'([{,])\s*(\w+)\s*:', r'\1"\2":', outils.group(1))) if outils else {}
FORMES = {'ga4': r'G-[A-Z0-9]{6,14}', 'clarity': r'[a-z0-9]{8,12}', 'tiktok': r'[A-Z0-9]{16,24}'}
for nom, valeur in outils.items():
    if nom not in FORMES or (valeur and not re.fullmatch(FORMES[nom], valeur)):
        sys.exit('csp.py : identifiant de mesure invalide : ' + nom)
# (script-src, img-src, connect-src) demandés par chaque outil, ouverts
# seulement quand son identifiant est rempli.
ORIGINES = {
    'ga4': ('https://*.googletagmanager.com',
            'https://*.google-analytics.com https://*.googletagmanager.com',
            'https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com'),
    'clarity': ('https://*.clarity.ms', 'https://*.clarity.ms https://c.bing.com', 'https://*.clarity.ms https://c.bing.com'),
    'tiktok': ('https://analytics.tiktok.com', 'https://analytics.tiktok.com', 'https://analytics.tiktok.com https://*.tiktokw.us'),
}
mesures = []
for nom, valeur in outils.items():
    if valeur:
        script_src += ' ' + ORIGINES[nom][0]
        images += ORIGINES[nom][1].split()
        mesures += ORIGINES[nom][2].split()
        print('  mesure ' + nom + ' : ouverte')

destinations = ["'self'"] + mesures
if re.search(r"tableur:\s*'https://script\.google\.com/[^']+'", code):
    destinations += ['https://script.google.com', 'https://script.googleusercontent.com']
    print('  tableur configuré : connect-src ouvert vers Apps Script')
if pixels:
    destinations += ['https://www.facebook.com', 'https://connect.facebook.net']

# Les pages qui proposent une vidéo servent leur média localement.
videos = bool(re.search(r'const VIDEOS=\{\s*\w', code))

politique = '; '.join([
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'none'",
    'script-src ' + script_src,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    'img-src ' + ' '.join(images),
    'connect-src ' + ' '.join(destinations),
    "media-src " + ("'self'" if videos else "'none'"),
    "worker-src 'none'",
    'upgrade-insecure-requests',
])

assert '@@CSP@@' in h, 'csp.py : repère @@CSP@@ absent du HTML'
io.open(CHEMIN, 'w', encoding='utf-8').write(h.replace('@@CSP@@', politique))
print('  politique de sécurité : %d script(s) en ligne scellé(s) par empreinte' % len(empreintes))
if videos:
    print('  média local déclaré : media-src limité au site lui-même')
