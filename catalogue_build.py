"""Lecture commune des valeurs JavaScript du catalogue pour les exports de la boutique."""
import json
import subprocess
from pathlib import Path


def donnees_javascript(source, expression):
    lecteur = """
        const fs = require('node:fs');
        const vm = require('node:vm');
        const [chemin, expression] = process.argv.slice(1);
        const code = fs.readFileSync(chemin, 'utf8');
        const valeur = vm.runInNewContext(code + '\\n;' + expression, {}, {filename: chemin});
        process.stdout.write(JSON.stringify(valeur));
    """
    resultat = subprocess.check_output(['node', '-e', lecteur, str(source), expression], text=True)
    return json.loads(resultat)


def lire_catalogue(source='src/scripts/02-catalogue.js'):
    return donnees_javascript(source, """({
        produits: CATALOG.map(p => ({
            ...p,
            sizes: sizesOf(p),
            labels: Object.fromEntries(p.colors.map(c => [c, colorName(p,c)])),
            references: Object.fromEntries(p.colors.map(c => [c, articleReference(p,c)]))
        })),
        faq: FAQ,
        livraison: [SHIPFREE, SHIPCOST]
    })""")


def photo_principale(identifiant, couleur):
    dossiers = {'as': 'as-by-benka', 'oslo': 'oslo'}
    if identifiant in dossiers:
        return f'assets/{dossiers[identifiant]}/{couleur}.jpg'
    for suffixe in ('-1', ''):
        for largeur in (960, 640, 480):
            photo = f'assets/produits/{identifiant}-{couleur}{suffixe}-{largeur}.jpg'
            if Path(photo).is_file():
                return photo
    return 'assets/marque/partage-1200x630.jpg'
