"""Génère de vraies pages : seul le contenu de la route est livré dans son HTML."""
from pathlib import Path
import copy
import hashlib
import base64
import html
import json
import re
import subprocess
import sys
import datetime
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from minifier import css, js, main as minifier

PAGES={
 'home':('','L’édition de fin d’année | Benka Shoes','L’édition de fin d’année de Benka. Découvrez les mules en daim Opus, Oslo et AS by BENKA, notre atelier à Fès et le showroom.'),
 'collection':('collection/','Collection — Oslo, Opus et AS by BENKA | Benka Shoes','Découvrez Oslo, Opus et AS by BENKA. Trois Oslo à 799 DH, trois Opus à 699 DH ou trois AS à 799 DH. Trios mélangés dès 749 DH. Livraison offerte au Maroc.'),
 'showroom':('showroom/','Le riad de Fès — Le showroom Benka | Benka Shoes','Entrez dans le riad virtuel Benka. Architecture inspirée de Fès, zellige, cèdre et collection dans une visite immersive à votre rythme.'),
 'maison':('maison/','La maison — Notre atelier à Fès | Benka Shoes','Les matières et les gestes de l’atelier Benka : découvrez le daim, la coupe, le montage et les détails de nos mocassins-mules.'),
 'aide':('aide/','Aide — Pointures, livraison & commandes | Benka Shoes','Trouvez votre pointure du 36 au 41 selon le modèle, les informations de livraison et les réponses aux questions sur votre commande Benka.'),
 'confidentialite':('confidentialite/','Confidentialité et cookies | Benka Shoes','Quelles informations Benka Shoes utilise pour vos commandes et la mesure du site, avec qui elles sont partagées et comment exercer vos droits.')
}

def absolute_assets(content):
    return re.sub(r'(?<![/\w-])assets/', '/assets/', content)

def bundled_asset(extension, content, nom='boutique'):
    # Un nom dépendant du contenu permet de réutiliser le cache entre les pages.
    data = absolute_assets(content).encode('utf-8')
    digest = hashlib.sha256(data).hexdigest()[:12]
    file = Path('assets') / extension / f'{nom}-{digest}.{extension}'
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_bytes(data)
    return file

def ressources_signees(page):
    """Lier les fichiers locaux aux octets vérifiés pendant cet assemblage."""
    def empreinte(match):
        source = Path(match['fichier'])
        digest = base64.b64encode(hashlib.sha384(source.read_bytes()).digest()).decode('ascii')
        return match[0] + ' integrity="sha384-' + digest + '"'
    return re.sub(r'(?:(?:<script defer src)|(?:<link rel="stylesheet" href))="/(?P<fichier>assets/[\w/-]+\.(?:css|js))(?:\?[^"]*)?"', empreinte, page)

def photos_maison(body):
    # Un seul balisage source pour la photo différée et la version sans scripts.
    def photo(m):
        originale=m[2]
        repli=re.sub(r' id="[^"]+"', '', originale)
        return m[1]+'<template data-photo-maison>'+originale+'</template><noscript>'+repli+'</noscript></div>'
    return re.sub(r'(<div class="edition-recit-photo">)(.*?)</div>', photo, body, flags=re.S)

def home_image_preload(body):
    """Reprend les candidats de la première photo pour télécharger le même fichier que <picture>."""
    picture = re.search(r'<picture\b[^>]*>(.*?)</picture>', body, re.S)
    source = re.search(r'<source\b([^>]*)>', picture[1]) if picture else None
    attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', source[1])) if source else {}
    if attrs.get('type') != 'image/webp' or not attrs.get('srcset') or not attrs.get('sizes'):
        raise ValueError("La première photo de l'accueil doit fournir un srcset WebP et son attribut sizes.")
    return (f'<link rel="preload" as="image" type="image/webp" imagesrcset="{attrs["srcset"]}" '
            f'imagesizes="{attrs["sizes"]}" fetchpriority="high">')

def schema_for(source,route,url,title,description):
    graph=[]
    for item in source.get('@graph',[]):
        typ=item.get('@type')
        if typ=='Product' and route!='collection':continue
        if typ=='FAQPage' and route!='aide':continue
        graph.append(copy.deepcopy(item))
    page_id=url+'#page'
    graph.append({'@type':'WebPage','@id':page_id,'url':url,'name':title,'description':description,'inLanguage':'fr','isPartOf':{'@id':sys.argv[1].rstrip('/')+'/#site'}})
    if route!='home':graph.append({'@type':'BreadcrumbList','@id':url+'#fil','itemListElement':[{'@type':'ListItem','position':1,'name':'Accueil','item':sys.argv[1]},{'@type':'ListItem','position':2,'name':{'collection':'Collection','showroom':'Showroom','maison':'La maison','aide':'Aide','confidentialite':'Confidentialité'}[route],'item':url}]})
    return json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False,separators=(',',':'))

def size_rows():
    """Livrer le tableau dès le HTML, avec les mêmes mesures que la fiche."""
    catalogue = Path('src/scripts/02-catalogue.js').read_text()
    measures = subprocess.check_output(
        ['node', '-'], text=True,
        input=catalogue + '\nconsole.log(JSON.stringify(SIZES.map(s => [s, ...footRangeMM(s)])));')
    return ''.join(
        f'<tr data-eu="{size}"><th scope="row">{size}</th><td>{low} – {high}</td>'
        f'<td>{low + 13}</td><td>{round(low * .372)}</td><td>{round(low * .405)}</td></tr>'
        for size, low, high in json.loads(measures))

def main():
    origin=sys.argv[1].rstrip('/')+'/'
    template=Path('index.html').read_text()
    assert '@@PAGE@@' in template and '@@ROUTE@@' in template
    stylesheet = bundled_asset('css', css(Path('.build/site.css').read_text()))
    script = bundled_asset('js', js(Path('.build/site.js').read_text()))
    carrousel = bundled_asset('js', js(Path('assets/js/carrousel-accueil.js').read_text()), 'carrousel')
    template = template.replace('@@CSS_BOUTIQUE@@', '/' + stylesheet.as_posix())
    template = template.replace('@@JS_BOUTIQUE@@', '/' + script.as_posix())
    template = template.replace('@@ROUTAGE@@', Path('src/scripts/00b-pages.js').read_text())
    seo=json.loads(Path('.build/seo.json').read_text())
    for route,(path,title,desc) in PAGES.items():
        body=Path('src/pages/'+route+'.html').read_text()
        if route == 'home':
            body = photos_maison(body)
        if route == 'aide':
            body = body.replace('@@POINTURES@@', size_rows())
        body=body.replace('@@CATALOGUE@@',Path('.build/catalogue-repli.html').read_text())
        page=template.replace('@@PAGE@@',body).replace('@@ROUTE@@',route)
        page=re.sub(r'<title>.*?</title>','<title>'+html.escape(title)+'</title>',page,count=1)
        for key,val in [('name="description"',desc),('property="og:title"',title),('name="twitter:title"',title),('property="og:description"',desc),('name="twitter:description"',desc),('property="og:url"',origin+path)]:
            page=re.sub(r'(<meta '+key+r' content=")[^"]*(")',lambda m:m[1]+html.escape(val,quote=True)+m[2],page,count=1)
        page=re.sub(r'<link rel="canonical" href="[^"]*">','<link rel="canonical" href="'+origin+path+'">',page,count=1)
        page=re.sub(r'<script type="application/ld\+json">.*?</script>',lambda m:'<script type="application/ld+json">'+schema_for(seo,route,origin+path,title,desc)+'</script>',page,count=1,flags=re.S)
        page=page.replace('@@PRELOAD_IMAGE@@',home_image_preload(body) if route=='home' else '')
        page=page.replace('@@CARROUSEL@@', '/' + carrousel.as_posix())
        page=ressources_signees(absolute_assets(page))
        out=Path(path)/'index.html';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(page)
        minifier(str(out))
        subprocess.run([sys.executable,'csp.py',str(out),str(script)],check=True,stdout=subprocess.DEVNULL)
        public=Path('public')/path/'index.html';public.parent.mkdir(parents=True,exist_ok=True)
        # Le serveur renvoie la directive de mise à niveau dans son en-tête HTTPS.
        # Une visite locale en HTTP doit aussi fonctionner sous WebKit.
        interne = out.read_text().replace('; upgrade-insecure-requests"', '"', 1)
        public.write_text(interne.replace('<meta name="referrer"','<meta name="benka-api" content="oui">\n<meta name="referrer"',1))
        print('  page '+(path or '/')+' : '+str(out.stat().st_size//1024)+' Ko')
    today=datetime.date.today().isoformat()
    entries=''.join('<url><loc>'+origin+path+'</loc><lastmod>'+today+'</lastmod></url>' for path,_,_ in PAGES.values())
    Path('sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries+'</urlset>\n')

if __name__=='__main__':main()
