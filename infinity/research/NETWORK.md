# Restrictions réseau de l'agent research

## Mesure du 2026-12-08 à 17:39 UTC
Session cloud Claude Code, branche `infinity/p2-research`.

Commande exécutée pour chaque URL :

```sh
curl -sS -o /dev/null -w '%{http_code}' --max-time 15 <URL>
```

Pour les domaines bloqués, `curl -v` montre la réponse du proxy sortant de la session :

```
HTTP/1.1 403 Forbidden (agent proxy: no rule or network setting allows this host)
```

curl affiche alors `curl: (56) CONNECT tunnel failed, response 403` et le code `000`.

WebFetch échoue aussi pour ces hôtes, avec un autre message : `getaddrinfo ENOTFOUND <hôte>`. Ce message a été constaté pour apps.apple.com et knowunity.com.

| URL | Code | Erreur exacte |
|---|---|---|
| https://photomath.com/ | 000 | curl (56) CONNECT tunnel failed, response 403 |
| https://support.google.com/photomath | 000 | idem |
| https://kartable.fr/ et https://www.kartable.fr/ | 000 | idem |
| https://quizlet.com/ | 000 | idem |
| https://help.quizlet.com/ | 000 | idem |
| https://astra-ai.co/fr | 000 | idem |
| https://studyfetch.com/ | 000 | idem |
| https://studyfetch.com/tools | 000 | idem |
| https://studyfetch.com/docs/assistant | 000 | idem |
| https://knowunity.fr/ | 000 | idem (WebFetch sur knowunity.com : ENOTFOUND) |
| https://apps.ankiweb.net/ | 000 | idem |
| https://docs.ankiweb.net/ | 000 | idem |
| https://apps.apple.com/fr/app/alex-apprends-des-langues/id6805045670 | 000 | idem (WebFetch : ENOTFOUND) |
| https://vm.tiktok.com/ | 000 | idem |
| https://itunes.apple.com/lookup?id=6805045670 | 000 | idem (API publique de recherche App Store) |
| https://web.archive.org/ | 000 | idem |
| https://play.google.com/ | 000 | idem |
| https://fr.wikipedia.org/ | 000 | idem |
| https://raw.githubusercontent.com/ankitects/anki-manual/main/README.md | **200** | accessible |
| https://api.github.com/ | **200** | accessible |
| https://github.com/ | 400 | page web refusée (403 sur https://github.com/ankitects/anki-manual) ; seuls git et l'API passent |

Seul canal de recherche restant : l'outil WebSearch. Il renvoie des titres, des URL et des extraits indexés, mais ne lit pas les pages.

## Comment lever le blocage
Le blocage vient de la liste des domaines autorisés de l'environnement cloud Claude Code. Ce n'est ni le site ni le dépôt.

1. Sur claude.ai/code, ouvrir les réglages de l'environnement utilisé par la session : sélecteur d'environnement, puis l'environnement, puis **Network access**.
2. Garder l'accès « limité ». Ajouter dans la liste des hôtes autorisés (allowed hosts) les noms exacts ci-dessous. Les jokers sont refusés : il faut lister chaque hôte.
   - `photomath.com`, `support.google.com`
   - `kartable.fr`, `www.kartable.fr`, `support.kartable.fr`
   - `quizlet.com`, `help.quizlet.com`
   - `astra-ai.co`
   - `studyfetch.com`, `www.studyfetch.com`
   - `knowunity.fr`, `knowunity.com`
   - `apps.ankiweb.net`, `docs.ankiweb.net`
   - `apps.apple.com`, `itunes.apple.com`, `play.google.com`
   - `vm.tiktok.com`, `www.tiktok.com`
   - `web.archive.org`, `fr.wikipedia.org`
3. Ouvrir une nouvelle session, ou demander à l'agent de proposer la modification. L'outil d'environnement affiche alors une demande d'approbation. Relancer ensuite les commandes curl ci-dessus pour vérifier les codes 200.

Remarque : ce sont des pages publiques, en lecture seule. Aucun identifiant n'est nécessaire.

## Références qui restent à consulter directement
- **Alex (`Espiga/Alex`, INF-132 à INF-144)** : la fiche App Store id6805045670 n'a jamais été ouverte. Deux recherches WebSearch n'ont trouvé aucune application correspondant à cet identifiant ou à ce nom. L'application n'est donc pas identifiée.
- **TikTok (vm.tiktok.com)** : le lien court fourni n'a jamais été résolu, et son contenu reste inconnu.
- **studyfetch.com/docs/assistant** : la page n'a pas été trouvée par le moteur. Les tutoriels de la documentation (chat, test, live lecture) ont été consultés sous forme d'extraits seulement.
- **Lignes « A auditer » et « Non confirmé » encore ouvertes** : 25 lignes « A auditer » et 35 lignes « Non confirmé » (voir `verification_source`). Elles portent surtout sur Kartable (INF-033 à 048), Quizlet, Astra AI (INF-097 à 101), StudyFetch (INF-111 à 130) et Knowunity (INF-147 à 152).
- **Toutes les pages citées « Source vérifiée »** sauf le manuel d'Anki : elles ont été vérifiées sur des extraits indexés et doivent être relues en entier une fois les domaines autorisés.
