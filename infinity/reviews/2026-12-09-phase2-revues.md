# Revues Phase II — 2026-12-09

Trois relectures indépendantes, lancées en sous-agents sur la branche `feature/project-infinity`.
Chaque constat critique, bloquant ou majeur est corrigé avec un test de non-régression ; les
mineurs restants sont listés en fin de document. Les agents n'ont rien commité.

## 1. Pédagogie et mathématiques (corrigée dans `ccd4464`)
Environ 4 300 résultats recalculés indépendamment : aucune erreur scientifique.

| Gravité | Constat | Correction |
|---|---|---|
| Critique | Le Studio exposait, avant toute tentative, la réponse de l'item servant de vérification différée | Le Studio utilise des variantes générées et auditées (`proofPool` jamais exposé, test sur tous les points de maths) ; recto seul avant tentative ; ouvrir un support rend la vérification suivante « aidée » |
| Majeur | Cartes de mémorisation dues immédiatement, révisables juste avant la preuve | Première échéance à J+1 ; cartes bloquées 12 h avant la vérification différée ; revoir une règle compte comme relire le cours |
| Majeur | AutoPilot pouvait proposer la reprise avant la preuve, et reprendre un entraînement devenu interdit | Preuve avant reprise ; reprise refusée si `transferBlocker` n'est plus nul |
| Majeur | Projectile proposé en cinématique ; exploration libre multi-matières | Projectile hors séance ; exploration libre limitée à la matière du point confirmé |

## 2. Sécurité et accessibilité (corrigée dans `9f69130`)
| Gravité | Constat | Correction |
|---|---|---|
| Majeur | Une expression collée pouvait figer l'application (polynôme de degré énorme) | Bornes de degré, d'exposant, de longueur et de taille des coefficients ; refus en < 50 ms (test) |
| Majeur | État corrompu → écran blanc permanent | Nettoyage au chargement + `ErrorBoundary` (exporter, effacer, réessayer) |
| Majeur | Rappels réactivés automatiquement | Choix persistant, désactivé par défaut ; l'effacement annule le rappel |
| Majeur | Copie de l'export laissée dans le cache du téléphone | Fichier supprimé après partage, purge à l'effacement |
| Mineurs | Photos exportées par défaut, secrets partiellement affichés, annonces du labo en rafale, titres superflus | Photos en option décochée ; longueur seule affichée ; annonces regroupées ; titres retirés |

## 3. QA et performance (corrigée dans `f55a14d`)
Huit scénarios Playwright (sombre et clair, 390 et 360 px), aucune erreur console.

| Gravité | Constat | Correction |
|---|---|---|
| Bloquant | « Relire l'essentiel » n'affichait rien et rendait la preuve différée « aidée » pendant 24 h | Plus proposé quand une preuve est due ou arrive dans les 24 h (test) ; l'action ouvre maintenant « Comprendre le cours » (vérifié dans Chromium) |
| Majeur | Bouton « − » du vérificateur de raisonnement hors écran à 360 px | Champ rétrécissable ; bouton à x = 254–302 sur 360 (mesuré, sombre et clair) |
| Majeur | Le budget de bundle ne mesurait que le plus gros fichier : 573 kB affichés, 642 kB réellement chargés | Guardian somme les scripts de `index.html` (auto-tests) ; premier rendu ramené à 547 kB |
| Mineur | Transfert de physique non repris après rechargement | Reprise par la graine, politique revérifiée (tests) |
| Mineur | « À revoir » ignorait la limite quotidienne ; « rétention 100 % » après une carte | `due` = révisables maintenant, `backlog` séparé ; rétention masquée sous 5 cartes révisées (tests) |
| Mineur | Intégrale avec a > b sous le titre « aire » | Bornes ordonnées au glisser et aux boutons |
| Mineur | Aperçu « Je lis » en retard au moment de valider | Aperçu synchronisé à la validation |
| Mineur | « Activer les rappels » affiché sur le web | Remplacé par une explication sur le web |

Mesures QA (Chromium, CPU ×4, sans bridage réseau) : « Montre-moi » visible en 710 ms médiane,
carte AutoPilot en 472 ms (utilisateur existant), ouverture d'un objet du labo 99–266 ms,
pas de fuite DOM ni d'écouteurs sur 100 enregistrements.

## Mineurs encore ouverts
- 23 distracteurs de QCM sur 2 100 correspondent à deux erreurs types : le diagnostic les
  annonce comme « plusieurs erreurs possibles » au lieu d'en deviner une.
- « 13.500 m » lu comme 13,5 m (le point est pris pour une virgule décimale) ; pas de note
  sur les chiffres significatifs.
- Réponse libre : « y = » facultatif, membre de gauche non contrôlé.
- Bascule choix / réponse libre possible avant de répondre (aucune fuite, mais deux modes).
- Formulations : « strictement croissante », signe dans l'équation différentielle, « m/s ».
- Choix du laboratoire sans rôle radio ; texte de la barre d'onglets plafonné à 11 px ;
  `Meter`/`Skeleton` sans description complète pour les lecteurs d'écran.
- Passerelle IA : items non reconnus acceptés en entrée (aucun fournisseur branché).
- Fumée distante : `npm install` sans vérification d'intégrité.
- Réparations de `validateMemory` non signalées à l'élève.
- Capture du défilement par les objets du labo seulement en partie corrigée.
