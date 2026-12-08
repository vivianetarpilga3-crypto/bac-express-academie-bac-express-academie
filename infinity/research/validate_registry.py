#!/usr/bin/env python3
"""Validation du registre fonctionnel infinity/parite.csv (BAC EXPRESS, Phase II).

Usage (depuis n'importe où, sans dépendance externe) :
  python3 -I infinity/research/validate_registry.py                 # validation, base = HEAD
  python3 -I infinity/research/validate_registry.py --base 56d2a74  # base de comparaison explicite
  python3 -I infinity/research/validate_registry.py --synthese      # + tableau de synthèse Markdown
  python3 -I infinity/research/validate_registry.py --write-registre  # + réécrit la synthèse de infinity/REGISTRE.md

Contrôles : colonnes constantes ; identifiants uniques et au format INF-NNN ; aucun identifiant
d'origine INF-001…INF-266 manquant ; `etat` parmi les 7 états ; preuve présente pour
Implémentée et au-delà (et fichier de test cité pour Testée) ; `verification_source` cohérente ;
texte des exigences d'origine (15 colonnes) identique à la version de base dans git.
Code de sortie : 0 si tout est valide, 1 sinon.
"""
import csv, io, re, subprocess, sys
from collections import Counter, OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CSV_PATH = ROOT / "infinity" / "parite.csv"
REGISTRE = ROOT / "infinity" / "REGISTRE.md"
ETATS = ["Recensée", "Documentée", "En développement", "Implémentée", "Testée", "Déployée", "Validée sur appareil réel"]
NEEDS_PROOF = set(ETATS[3:])
VERIF = {"Source vérifiée", "Non confirmé", "A auditer"}
ORIGINAL_COUNT = 266
NEW_COLS = ["verification_source", "etat", "preuve_etat", "source_complementaire"]
INTERNAL = re.compile(r"^BAC EXPRESS")
TEST_FILE = re.compile(r"(\.test\.mjs|selftest\.mjs|e2e-journey\.cjs)")


def read(text):
    rd = csv.reader(io.StringIO(text))
    rows = list(rd)
    return rows[0], rows[1:]


def main(argv):
    base = "HEAD"
    if "--base" in argv:
        base = argv[argv.index("--base") + 1]
    errors = []
    header, body = read(CSV_PATH.read_text(encoding="utf-8"))
    width = len(header)
    for i, r in enumerate(body, start=2):
        if len(r) != width:
            errors.append(f"ligne {i}: {len(r)} colonnes au lieu de {width}")
    if len(set(header)) != width:
        errors.append("en-tête : colonnes dupliquées")
    for c in NEW_COLS + ["statut"]:
        if c not in header:
            errors.append(f"colonne manquante : {c}")
    rows = [dict(zip(header, r)) for r in body if len(r) == width]
    ids = [r["id"] for r in rows]
    for k, v in Counter(ids).items():
        if v > 1:
            errors.append(f"identifiant dupliqué : {k}")
    for k in ids:
        if not re.fullmatch(r"INF-\d{3,}", k):
            errors.append(f"identifiant mal formé : {k!r}")
    missing = [f"INF-{n:03d}" for n in range(1, ORIGINAL_COUNT + 1) if f"INF-{n:03d}" not in set(ids)]
    if missing:
        errors.append("identifiants d'origine manquants : " + ", ".join(missing))
    for r in rows:
        e = r.get("etat", "")
        if e not in ETATS:
            errors.append(f"{r['id']}: etat invalide {e!r}")
        if e in NEEDS_PROOF and not r.get("preuve_etat", "").strip():
            errors.append(f"{r['id']}: preuve_etat obligatoire pour « {e} »")
        if e == "Testée" and not TEST_FILE.search(r.get("preuve_etat", "")):
            errors.append(f"{r['id']}: « Testée » doit citer un fichier de test")
        if e == "Documentée" and not r.get("critere_acceptation", "").strip():
            errors.append(f"{r['id']}: « Documentée » exige un critère d'acceptation")
        vs = r.get("verification_source", "")
        if INTERNAL.match(r["reference_inspiration"]):
            if vs:
                errors.append(f"{r['id']}: verification_source doit être vide pour une ligne interne")
        elif vs not in VERIF:
            errors.append(f"{r['id']}: verification_source invalide {vs!r}")
    # Exigences d'origine inchangées
    try:
        old_text = subprocess.run(["git", "-C", str(ROOT), "show", f"{base}:infinity/parite.csv"],
                                  capture_output=True, check=True).stdout.decode("utf-8")
    except subprocess.CalledProcessError as exc:
        errors.append(f"git show {base}:infinity/parite.csv impossible : {exc.stderr.decode().strip()}")
        old_text = None
    compared = 0
    if old_text is not None:
        oh, ob = read(old_text)
        by_id = {r["id"]: r for r in rows}
        orig_cols = [c for c in oh if c not in NEW_COLS]
        for c in orig_cols:
            if c not in header:
                errors.append(f"colonne d'origine supprimée : {c}")
        for orow in ob:
            o = dict(zip(oh, orow))
            if not re.fullmatch(r"INF-(\d+)", o["id"]) or int(o["id"][4:]) > ORIGINAL_COUNT:
                continue
            n = by_id.get(o["id"])
            if n is None:
                continue
            compared += 1
            for c in orig_cols:
                if c in n and n[c] != o[c]:
                    errors.append(f"{o['id']}: colonne d'origine « {c} » modifiée")
    stats = Counter(r["etat"] for r in rows)
    print(f"Registre : {CSV_PATH.relative_to(ROOT)} · {len(rows)} lignes · {width} colonnes")
    print(f"Base de comparaison : {base} · {compared} lignes d'origine comparées (15 colonnes d'origine)")
    print("États : " + " · ".join(f"{e} {stats.get(e, 0)}" for e in ETATS))
    if errors:
        print(f"ÉCHEC : {len(errors)} erreur(s)")
        for e in errors[:50]:
            print("  - " + e)
    else:
        print("OK : colonnes constantes, ids uniques, INF-001…INF-266 présents, états valides, preuves présentes, exigences d'origine inchangées")
    if "--synthese" in argv or "--write-registre" in argv:
        md = synthese(rows)
        if "--synthese" in argv:
            print(md)
        if "--write-registre" in argv:
            write_registre(md)
    return 1 if errors else 0


def synthese(rows):
    refs = OrderedDict()
    for r in rows:
        refs.setdefault(r["reference_inspiration"], Counter())[r["etat"]] += 1
    short = ["Rec.", "Doc.", "Dév.", "Impl.", "Test.", "Dépl.", "App."]
    out = ["| Référence | " + " | ".join(short) + " | Total |", "|---|" + "---:|" * (len(ETATS) + 1)]
    tot = Counter()
    for ref, c in refs.items():
        tot.update(c)
        out.append(f"| {ref} | " + " | ".join(str(c.get(e, 0)) for e in ETATS) + f" | {sum(c.values())} |")
    out.append("| **Total** | " + " | ".join(f"**{tot.get(e, 0)}**" for e in ETATS) + f" | **{sum(tot.values())}** |")
    out.append("")
    out.append("Légende : " + ", ".join(f"{s} = {e}" for s, e in zip(short, ETATS)) + ".")
    out.append("")
    out.append("### Fonctionnalités concurrentes sans équivalent BAC EXPRESS (Recensée ou Documentée)")
    out.append("")
    out.append("Aucune n'est abandonnée : chacune reste suivie dans le registre avec son critère d'acceptation (spécifier, ou écarter par une décision écrite).")
    out.append("")
    for ref in refs:
        if INTERNAL.match(ref):
            continue
        items = [r for r in rows if r["reference_inspiration"] == ref and r["etat"] in ("Recensée", "Documentée")]
        if items:
            out.append(f"- **{ref}** ({len(items)}) : " + " ; ".join(f"{r['id']} {short_text(r['exigence'])}" for r in items))
    return "\n".join(out)


def short_text(s, n=70):
    s = s.replace("|", "/").strip()
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def write_registre(md):
    start, end = "<!-- SYNTHESE:DEBUT -->", "<!-- SYNTHESE:FIN -->"
    text = REGISTRE.read_text(encoding="utf-8")
    if start not in text or end not in text:
        raise SystemExit("Marqueurs de synthèse absents de infinity/REGISTRE.md")
    before, rest = text.split(start, 1)
    _, after = rest.split(end, 1)
    REGISTRE.write_text(before + start + "\n" + md + "\n" + end + after, encoding="utf-8")
    print("Synthèse réécrite dans infinity/REGISTRE.md")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
