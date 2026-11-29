# -*- coding: utf-8 -*-
"""Vérifie la parité du catalogue de la vitrine et du catalogue de facturation."""
import sys
from pathlib import Path

from catalogue_build import donnees_javascript, lire_catalogue

source = Path('integrations/tableur.gs')
if not source.is_file():
    sys.exit(0)

site = lire_catalogue()
produits = {p['id']: p for p in site['produits']}
tableur = donnees_javascript(source, """({
    produits: CATALOGUE, tailles: POINTURES, stock: STOCK_DEPART, livraison: [LIVR_OFFERTE, LIVR_PRIX]
})""")

ecarts = []
for identifiant in sorted(set(produits) | set(tableur['produits'])):
    p = produits.get(identifiant)
    t = tableur['produits'].get(identifiant)
    if p is None or t is None:
        ecarts.append(f"{identifiant} : absent du {'site' if p is None else 'tableur'}")
        continue
    if p['price'] != t['prix']:
        ecarts.append(f"{identifiant} : {p['price']} DH sur le site, {t['prix']} DH dans le tableur")
    if set(p['colors']) != set(t['coloris']):
        ecarts.append(f'{identifiant} : coloris différents')
    if p['sizes'] != t.get('pointures', tableur['tailles']):
        ecarts.append(f'{identifiant} : pointures différentes')
    if p['stock'] != tableur['stock'].get(identifiant):
        ecarts.append(f'{identifiant} : stock initial différent')

if site['livraison'] != tableur['livraison']:
    ecarts.append("les frais ou le seuil de livraison diffèrent")
if ecarts:
    print('  ⚠ catalogues divergents entre le site et integrations/tableur.gs :')
    for e in ecarts:
        print('     · ' + e)
    print('     corrigez puis redéployez le script (Déployer → Gérer → Nouvelle version)')
else:
    print('  catalogues du site et du tableur : identiques')
