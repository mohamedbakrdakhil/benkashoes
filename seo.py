# -*- coding: utf-8 -*-
"""Les données structurées, fabriquées depuis le catalogue du site.

Deux raisons de les générer plutôt que de les écrire à la main :

1. Un prix recopié dans un bloc JSON-LD vieillit en silence. Google continue
   d'annoncer 299 DH longtemps après que la boutique est passée à 320, et
   c'est le genre d'écart qui fait retirer les résultats enrichis. Ici le prix
   vient de la même ligne que celui affiché sur la page.

2. Les variantes du nom (benka, benka shoes, benkashoes…) doivent être
   déclarées au même endroit que le reste, sinon on en oublie une.

Lu depuis src/scripts/02-catalogue.js et 01-reglages.js, écrit dans
.build/seo.json, injecté par build.sh.
"""
import io, json, re, sys, datetime

from catalogue_build import lire_catalogue, photo_principale

URL = 'https://www.benkashoes.ma/'
ORG = URL + '#organisation'

# Les façons dont on écrit la marque. Ce ne sont pas des mots-clés jetés en
# vrac : ce sont les orthographes réelles sous lesquelles une cliente peut
# chercher l'atelier, et c'est ce qui permet à Google de les rattacher toutes
# à la même entité.
NOMS = ['Benka', 'benka', 'Benka Shoes', 'BenkaShoes', 'Benkashoes Maroc',
        'Atelier Benkashoes', 'Benka chaussures', 'Benka Fès']


def lire_reglages(p='src/scripts/01-reglages.js'):
    s = io.open(p, encoding='utf-8').read()
    def champ(n):
        m = re.search(n + r":\s*'([^']*)'", s)
        return m.group(1) if m else ''
    # Les réseaux sociaux, quand ils existent, sont le signal le plus fort
    # pour rattacher le site à la marque. Déclarés dans SHOP.reseaux.
    res = re.search(r'reseaux:\s*\[([^\]]*)\]', s)
    res = re.findall(r"'([^']+)'", res.group(1)) if res else []
    return champ('email'), champ('phone'), res


def graphe(produits, faq, liv, email, tel, reseaux, desc):
    fin = (datetime.date.today() + datetime.timedelta(days=365)).isoformat()

    org = {
        '@type': 'Organization', '@id': ORG,
        'name': 'Benkashoes', 'alternateName': NOMS, 'url': URL,
        'description': desc,
        # Le logo, et non l'image de partage : Google veut ici la marque sur
        # fond plein, et c'est elle qu'il montre dans l'encadré à droite des
        # résultats. L'image de partage, qui est une photo, reste en og:image.
        'logo': {'@type': 'ImageObject',
                 'url': URL + 'assets/marque/benka-carre.png',
                 'width': 600, 'height': 600},
        'image': URL + 'assets/marque/partage-1200x630.jpg',
        'foundingDate': '2005',
        'knowsLanguage': ['fr', 'ar'],
        'address': {'@type': 'PostalAddress', 'addressCountry': 'MA'},
        'areaServed': {'@type': 'Country', 'name': 'Maroc'},
    }
    if email:
        org['email'] = email
        org['contactPoint'] = {'@type': 'ContactPoint', 'email': email,
                               'contactType': 'customer service',
                               'areaServed': 'MA', 'availableLanguage': ['fr', 'ar']}
    if tel:
        org['telephone'] = tel
    if reseaux:
        org['sameAs'] = reseaux

    site = {
        '@type': 'WebSite', '@id': URL + '#site', 'url': URL,
        'name': 'Benkashoes', 'alternateName': NOMS,
        'inLanguage': 'fr-MA', 'publisher': {'@id': ORG},
    }

    boutique = {
        '@type': 'ShoeStore', '@id': URL + '#boutique',
        'name': 'Benkashoes', 'alternateName': NOMS, 'url': URL,
        'description': desc, 'image': URL + 'assets/marque/partage-1200x630.jpg',
        'parentOrganization': {'@id': ORG},
        'currenciesAccepted': 'MAD',
        'priceRange': '%d-%d MAD' % (min(p['price'] for p in produits),
                                     max(p['price'] for p in produits)),
        'paymentAccepted': 'Paiement à la livraison, virement',
        'address': {'@type': 'PostalAddress', 'addressCountry': 'MA'},
        'areaServed': {'@type': 'Country', 'name': 'Maroc'},
        'openingHours': 'Mo-Fr 09:00-18:00',
    }

    livraison = None
    if liv:
        offerte, prix = liv
        livraison = {
            '@type': 'OfferShippingDetails',
            'shippingRate': {'@type': 'MonetaryAmount', 'value': prix,
                             'currency': 'MAD'},
            'shippingDestination': {'@type': 'DefinedRegion',
                                    'addressCountry': 'MA'},
            'deliveryTime': {'@type': 'ShippingDeliveryTime',
                             'handlingTime': {'@type': 'QuantitativeValue',
                                              'minValue': 0, 'maxValue': 2,
                                              'unitCode': 'DAY'},
                             'transitTime': {'@type': 'QuantitativeValue',
                                             'minValue': 1, 'maxValue': 4,
                                             'unitCode': 'DAY'}},
        }

    items = []
    for p in produits:
        ancre = {'opus': 'modeles', 'as': 'as-by-benka'}.get(p['id'], p['id'])
        offre = {
            '@type': 'Offer', '@id': URL + '#offre-' + p['id'],
            'url': URL + 'collection/#' + ancre,
            'priceCurrency': 'MAD', 'price': p['price'],
            'itemCondition': 'https://schema.org/NewCondition',
            'availability': ('https://schema.org/InStock' if any(any(ligne) for ligne in p['stock'].values())
                             else 'https://schema.org/OutOfStock'),
            'seller': {'@id': ORG},
        }
        if not p.get('regularPrice'):
            offre['priceValidUntil'] = fin
        if livraison:
            offre['shippingDetails'] = livraison
        items.append({
            '@type': 'Product', '@id': URL + '#produit-' + p['id'],
            'name': 'Benkashoes %s — %s' % (p['name'], p['sub'].lower()),
            'alternateName': ['%s %s' % (n, p['name']) for n in ('Benka', 'Benkashoes')],
            'sku': p['id'], 'description': p['blurb'],
            'brand': {'@type': 'Brand', 'name': 'Benkashoes'},
            'manufacturer': {'@id': ORG},
            'category': 'Chaussures > Mocassins-mules',
            **({'material': 'Daim de veau, première en mousse, semelle EVA'} if p['id'] == 'opus' else {}),
            'color': [p['labels'][c] for c in p['colors']], 'size': list(map(str, p['sizes'])),
            'image': URL + photo_principale(p['id'], p['colors'][0]),
            'offers': offre,
        })

    g = [org, site, boutique] + items
    if faq:
        g.append({'@type': 'FAQPage', '@id': URL + '#questions',
                  'inLanguage': 'fr-MA',
                  'mainEntity': [{'@type': 'Question', 'name': q,
                                  'acceptedAnswer': {'@type': 'Answer', 'text': r}}
                                 for q, r in faq]})
    return {'@context': 'https://schema.org', '@graph': g}


def echap(t):
    return (t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
             .replace('"', '&quot;'))


def repli_html(produits, liv):
    """Le catalogue en texte, pour qui n'exécute pas de script.

    Ce n'est pas une version appauvrie destinée aux robots : c'est ce que voit
    un visiteur dont le navigateur a coupé JavaScript, et il doit y trouver la
    même chose — le modèle, son prix, ses cuirs, les pointures.
    """
    li = []
    for p in produits:
        coloris = ', '.join('<span id="%s-%s">%s</span>' % (echap(p['id']), echap(cle), echap(nom))
                            for cle, nom in p['labels'].items())
        li.append(
            '<li><h3>Benkashoes %s — %s</h3>'
            '<p><strong>%d DH</strong> · pointures %s · %s</p>'
            '<p>%s</p>'
            '<p>Cuirs : %s.</p></li>' % (
                echap(p['name']), echap(p['sub'].lower()), p['price'],
                '%s à %s' % (p['sizes'][0], p['sizes'][-1]),
                'en stock' if any(any(ligne) for ligne in p['stock'].values()) else 'momentanément épuisé',
                echap(p['blurb']), coloris))
    port = ''
    if liv == [0, 0]:
        port = '<p>Livraison offerte au Maroc.</p>'
    elif liv:
        port = ('<p>Livraison au Maroc %d DH, offerte à partir de %d DH '
                'd\'achat.</p>' % (liv[1], liv[0]))
    return ('<noscript><div class="repli-catalogue">'
            '<ul>%s</ul>%s</div></noscript>' % (''.join(li), port))


def main():
    desc = sys.argv[1] if len(sys.argv) > 1 else ''
    catalogue = lire_catalogue()
    produits, faq, liv = catalogue['produits'], catalogue['faq'], catalogue['livraison']
    if not produits:
        sys.stderr.write('seo : catalogue illisible, données structurées non générées\n')
        return 1
    email, tel, reseaux = lire_reglages()
    d = graphe(produits, faq, liv, email, tel, reseaux, desc)
    io.open('.build/seo.json', 'w', encoding='utf-8').write(
        json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    io.open('.build/catalogue-repli.html', 'w', encoding='utf-8').write(
        repli_html(produits, liv))
    print('  données structurées  %d produits, %d questions%s'
          % (len(produits), len(faq),
             '' if reseaux else ', aucun réseau social déclaré'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
