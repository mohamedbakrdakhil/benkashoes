"""Génère les SVG de la boutique et les documents imprimables de l'atelier.

Installer ReportLab puis lancer : python3 tools/etiquettes-references.py DOSSIER_EXPORT
"""

from __future__ import annotations

import argparse
import csv
from dataclasses import dataclass
from functools import cached_property
from math import ceil
from pathlib import Path
import re
import sys

from reportlab.graphics.barcode.code128 import Code128
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from catalogue_build import lire_catalogue


# Une marge blanche de 12 modules de chaque côté accompagne le symbole,
# aussi bien sur une fiche sombre que sur une étiquette blanche.
QUIET = 12
MODULE = 0.42 * mm
HEIGHT = 29
COLUMNS = 2
ROWS = 5
LABEL_W = 94 * mm
LABEL_H = 54 * mm


@dataclass(frozen=True)
class Article:
    model_key: str
    color_key: str
    model: str
    color: str
    ref: str
    size: int | None = None

    @property
    def code(self):
        return self.ref if self.size is None else f'{self.ref}/{self.size}'

    @cached_property
    def symbol(self):
        encoder = Code128(self.code)
        if encoder.validate() != self.code:
            raise ValueError(f'Référence non encodable : {self.code}')
        encoder.encode()
        bars = []
        position = QUIET
        for element in encoder.decompose():
            modules = ord(element.lower()) - ord('a') + 1
            if element.isupper():
                bars.append((position, modules))
            position += modules
        return bars, position + QUIET


def articles():
    coloris, pointures = [], []
    for p in lire_catalogue(ROOT / 'src/scripts/02-catalogue.js')['produits']:
        for key in p['colors']:
            ref = p['references'][key]
            if not re.fullmatch(r'[0-9]{4}/[0-9]{3}', ref):
                raise ValueError(f'Référence article invalide : {ref}')
            fields = (p['id'], key, p['name'], p['labels'][key], ref)
            coloris.append(Article(*fields))
            pointures.extend(Article(*fields, size) for size in p['sizes'])
    codes = [a.code for a in coloris + pointures]
    if len(codes) != len(set(codes)):
        raise ValueError('Deux articles partagent le même code-barres.')
    return coloris, pointures


def write_svg(article, directory):
    bars, width = article.symbol
    path = ''.join(f'M{x} 0h{n}v{HEIGHT}h-{n}z' for x, n in bars)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width * 2}" '
        f'height="{HEIGHT * 2}" viewBox="0 0 {width} {HEIGHT}" role="img">'
        f'<title>Code 128 {article.code}</title>'
        f'<rect width="{width}" height="{HEIGHT}" fill="#fff"/>'
        f'<path d="{path}" fill="#000"/></svg>\n'
    )
    (directory / (article.code.replace('/', '-') + '.svg')).write_text(svg, encoding='utf-8')


def print_label(pdf, article, left, bottom):
    pdf.saveState()
    pdf.translate(left, bottom)
    pdf.setStrokeColor(colors.HexColor('#c9c5bf'))
    pdf.setLineWidth(0.3)
    pdf.rect(0, 0, LABEL_W, LABEL_H, stroke=1, fill=0)

    ink = colors.HexColor('#231f1c')
    muted = colors.HexColor('#514b46')
    pad = 7 * mm
    logo_w = 22 * mm
    pdf.drawImage(str(ROOT / 'assets/marque/benka.png'), pad, 43 * mm, logo_w,
                  logo_w * 120 / 440, mask='auto')
    pdf.setFillColor(muted)
    pdf.setFont('Helvetica', 7.5)
    if article.size is None:
        pdf.drawRightString(LABEL_W - pad, 44.5 * mm, 'RÉF. MODÈLE / COLORIS')
    else:
        pdf.drawRightString(LABEL_W - pad, 47 * mm, 'POINTURE EU')
        pdf.setFillColor(ink)
        pdf.setFont('Helvetica-Bold', 21)
        pdf.drawRightString(LABEL_W - pad, 38.5 * mm, str(article.size))

    pdf.setFillColor(ink)
    pdf.setFont('Helvetica-Bold', 15)
    pdf.drawString(pad, 33 * mm, article.model)
    pdf.setFillColor(muted)
    pdf.setFont('Helvetica', 10.5)
    pdf.drawString(pad, 26.8 * mm, article.color)

    bars, width = article.symbol
    barcode_x = (LABEL_W - width * MODULE) / 2
    if barcode_x < 0:
        raise ValueError(f'Étiquette trop étroite pour {article.code}')
    pdf.setFillColor(colors.black)
    for start, length in bars:
        pdf.rect(barcode_x + start * MODULE, 10 * mm, length * MODULE, HEIGHT * MODULE,
                 stroke=0, fill=1)
    pdf.setFont('Courier', 10)
    pdf.drawCentredString(LABEL_W / 2, 4.9 * mm, article.code)
    pdf.restoreState()


def write_pdf(path, entries, title):
    pdf = Canvas(str(path), pagesize=A4, pageCompression=1, invariant=1)
    pdf.setTitle(f'Benka Shoes — {title}')
    pdf.setAuthor('Benka Shoes')
    per_page = ROWS * COLUMNS
    pages = ceil(len(entries) / per_page)
    x0 = (A4[0] - COLUMNS * LABEL_W) / 2
    top = A4[1] - 11 * mm
    for page in range(pages):
        for i, entry in enumerate(entries[page * per_page:(page + 1) * per_page]):
            col = i % COLUMNS
            row = i // COLUMNS
            print_label(pdf, entry, x0 + col * LABEL_W, top - (row + 1) * LABEL_H)
        pdf.setFillColor(colors.HexColor('#514b46'))
        pdf.setFont('Helvetica', 8)
        pdf.drawString(x0, 8 * mm, f'Benka Shoes   /   {title}')
        pdf.drawRightString(A4[0] - x0, 8 * mm, f'A4 à 100 %     ·     {page + 1} / {pages}')
        pdf.showPage()
    pdf.save()


def write_register(path, entries):
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, delimiter=';')
        writer.writerow(['Modèle', 'Coloris', 'Pointure EU', 'Référence modèle-coloris',
                         'Référence pointure (Code 128)', 'Clé modèle', 'Clé coloris'])
        for a in entries:
            writer.writerow([a.model, a.color, a.size, a.ref, a.code, a.model_key, a.color_key])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dossier_export', type=Path)
    out = parser.parse_args().dossier_export
    coloris, pointures = articles()
    out.mkdir(exist_ok=True, parents=True)
    svg_dir = ROOT / 'assets/references'
    svg_dir.mkdir(exist_ok=True)
    for article in coloris + pointures:
        write_svg(article, svg_dir)
    write_pdf(out / 'benka-etiquettes-pointures.pdf', pointures, 'Étiquettes par pointure')
    write_pdf(out / 'benka-etiquettes-coloris.pdf', coloris, 'Étiquettes par modèle et coloris')
    write_register(out / 'benka-registre-references.csv', pointures)
    print(f'{len(coloris)} références modèle-coloris et {len(pointures)} références pointure.')


if __name__ == '__main__':
    main()
