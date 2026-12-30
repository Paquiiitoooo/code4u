"""Recopie templates/header.html et templates/footer.html dans les pages publiques.

Le menu et le pied de page sont écrits dans le HTML pour être lus par tous les moteurs
de recherche, même sans JavaScript. Met aussi à jour le numéro (?v=...) des fichiers css et js,
pour que les visiteurs déjà venus reçoivent la nouvelle version. À lancer après une
modification d'un des deux modèles, d'un fichier css ou d'un fichier js :
    python3 docs/inclure-menu.py
"""
import hashlib
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
PAGES = [
    '404', 'a-propos', 'application-mobile', 'application-web', 'boutique-en-ligne', 'cgv',
    'cgu', 'connexion-erp', 'contact', 'cookies', 'digitalisation', 'donnees', 'index', 'logiciel',
    'mentions-legales', 'politique-confidentialite', 'realisations', 'realisation-and-studio', 'retractation', 'tarifs', 'web',
    'prix-logiciel-sur-mesure', 'automatiser-taches-repetitives', 'logiciel-sur-mesure-ou-saas',
]

def numeroter(html):
    def lien(m):
        empreinte = hashlib.sha256((RACINE / m[2]).read_bytes()).hexdigest()[:8]
        return f'{m[1]}{m[2]}?v={empreinte}"'
    return re.sub(r'((?:href|src)="/?)(assets/(?:css|js)/[\w./-]+\.(?:css|js))(?:\?v=\w+)?"', lien, html)

for nom in PAGES:
    page = RACINE / f'{nom}.html'
    html = page.read_text(encoding='utf-8')
    for partie in ('header', 'footer'):
        modele = (RACINE / 'templates' / f'{partie}.html').read_text(encoding='utf-8').strip()
        bloc = f'<div id="{partie}-placeholder"><!-- {partie} -->\n{modele}\n<!-- /{partie} --></div>'
        motif = rf'<div id="{partie}-placeholder">(?:\s*|<!-- {partie} -->.*?<!-- /{partie} -->)</div>'
        html, nombre = re.subn(motif, lambda _: bloc, html, flags=re.S)
        if nombre != 1:
            raise SystemExit(f'{page.name} : emplacement « {partie} » introuvable')
    page.write_text(numeroter(html), encoding='utf-8')

for nom in ('commander', 'checkout', 'espace-client', 'espace-membre'):
    page = RACINE / f'{nom}.html'
    page.write_text(numeroter(page.read_text(encoding='utf-8')), encoding='utf-8')

print(f'{len(PAGES)} pages à jour')
