# -*- coding: utf-8 -*-
"""Écrit flux-meta.csv : le catalogue, dans la forme que Meta sait lire.

C'est ce fichier qui permet les publicités dynamiques — celles qui
remontrent à une visiteuse LA paire qu'elle a regardée — et la boutique
Instagram. Meta le relit tout seul, tous les jours, à son adresse publique.

Une ligne par coloris, pas par pointure : c'est le coloris qu'on choisit
dans une publicité, la pointure se règle sur la fiche. L'identifiant est le
même que celui envoyé par le pixel (refMeta), sans quoi Meta ne pourrait pas
rapprocher la vue de l'article.

Appelé par build.sh.
"""
import csv, io, sys

from catalogue_build import lire_catalogue, photo_principale

SITE   = (sys.argv[1] if len(sys.argv) > 1 else 'https://www.benkashoes.ma/').rstrip('/') + '/'
SORTIE = 'flux-meta.csv'

produits = lire_catalogue()['produits']

COLONNES = ['id', 'title', 'description', 'availability', 'condition', 'price',
            'sale_price', 'link', 'image_link', 'brand', 'color', 'item_group_id',
            'product_type', 'custom_label_0']

lignes = []
for produit in produits:
    pid = produit['id']
    prix = produit['price']
    reference = produit.get('regularPrice', prix)
    tailles = produit['sizes']
    for c in produit['colors']:
        reste = sum(produit['stock'][c])
        couleur = produit['labels'][c]
        lignes.append({
            'id':             '%s-%s' % (pid, c),
            'title':          '%s — %s' % (produit['name'], couleur),
            'description':    produit['blurb'][:5000],
            'availability':   'in stock' if reste else 'out of stock',
            'condition':      'new',
            'price':          '%.2f MAD' % reference,
            'sale_price':     '%.2f MAD' % prix if prix < reference else '',
            'link':           '%scollection/#%s-%s' % (SITE, pid, c),
            'image_link':     SITE + photo_principale(pid, c),
            'brand':          'Benkashoes',
            'color':          couleur,
            'item_group_id':  pid,
            'product_type':   produit['sub'],
            'custom_label_0': 'pointures %d-%d' % (tailles[0], tailles[-1]),
        })

with io.open(SORTIE, 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=COLONNES, lineterminator='\n')
    w.writeheader()
    w.writerows(lignes)

dispo = sum(1 for l in lignes if l['availability'] == 'in stock')
print('  %-18s %d articles (%d disponibles) — %s' %
      ('flux catalogue', len(lignes), dispo, SORTIE))
