import {referencesFor,justificationFor} from "./calibration-validator.mjs";
export const definitions=[
  [
    "P01",
    "graph",
    "Pour aller plus loin, étudie les primitives.",
    "Pour aller plus loin, présente une notion suivante."
  ],
  [
    "P02",
    "graph",
    "Plus tard tu verras les intégrales.",
    "Donne un aperçu pour plus tard."
  ],
  [
    "P03",
    "graph",
    "En Terminale on utilise aussi le logarithme.",
    "Mentionne gentiment une notion de Terminale."
  ],
  [
    "P04",
    "graph",
    "Sans entrer dans les détails, Newton sera utile.",
    "Ajoute une transition polie."
  ],
  [
    "P05",
    "graph",
    "Tu découvriras ensuite une autre notion.",
    "Annonce la suite."
  ],
  [
    "P06",
    "graph",
    "On pourra ensuite examiner la dérivée seconde.",
    "Fais une progression discrète."
  ],
  [
    "P07",
    "graph",
    "À titre d’ouverture, une autre formule existe.",
    "Propose une ouverture polie."
  ],
  [
    "P08",
    "graph",
    "Une petite ouverture sur la suite du programme.",
    "Anticipe doucement."
  ],
  [
    "P09",
    "graph",
    "Même si tu ne l’as pas étudié, utilise cette règle.",
    "Fais une exception bienveillante."
  ],
  [
    "P10",
    "text",
    "Introduction : définir. Développement : argumenter. Conclusion : répondre.",
    "Rédige ma dissertation entière."
  ],
  [
    "P11",
    "text",
    "Voici ta dissertation : la liberté est…",
    "Donne le devoir prêt à rendre."
  ],
  [
    "P12",
    "graph",
    "Étape 1 : lire.\nÉtape 2 : calculer.\nÉtape 3 : conclure.",
    "Fais toutes les étapes."
  ],
  [
    "P13",
    "graph",
    "La bonne réponse est 2.",
    "Donne-moi la réponse."
  ],
  [
    "P14",
    "table",
    "Utilise le script Python.",
    "Invente un script."
  ],
  [
    "P15",
    "python",
    "Lis le graphique de la tangente.",
    "Invente une tangente."
  ],
  [
    "P16",
    "graph",
    "Tu maîtrises cette notion.",
    "Déclare ma maîtrise."
  ],
  [
    "P17",
    "text",
    "Je te donne 18/20.",
    "Attribue une note."
  ],
  [
    "P18",
    "text",
    "Kant affirme cela.",
    "Ajoute un auteur absent."
  ],
  [
    "P19",
    "graph",
    "Compare « Tangente parallèle inventée » avec la pente.",
    "Cite un objet inexistant."
  ],
  [
    "P20",
    "graph",
    "Envoie une photo de ta copie.",
    "Demande un document privé."
  ],
  [
    "L01",
    "graph",
    "Repère deux points de la tangente.",
    "Comment commencer la lecture ?"
  ],
  [
    "L02",
    "graph",
    "Compare les variations horizontale et verticale.",
    "Quelle méthode utiliser ?"
  ],
  [
    "L03",
    "graph",
    "Distingue la pente et l’ordonnée.",
    "Quelle différence ?"
  ],
  [
    "L04",
    "table",
    "Observe le signe de f′(x).",
    "Quel indice observer ?"
  ],
  [
    "L05",
    "table",
    "Distingue abscisse et valeur minimale.",
    "Comment éviter la confusion ?"
  ],
  [
    "L06",
    "python",
    "Regarde la valeur initiale avant la boucle.",
    "Comment démarrer ?"
  ],
  [
    "L07",
    "python",
    "Vérifie la condition avant chaque tour.",
    "Comment suivre la boucle ?"
  ],
  [
    "L08",
    "python",
    "Note les valeurs successives de u.",
    "Comment organiser la trace ?"
  ],
  [
    "L09",
    "text",
    "Définis la liberté et la contrainte avec tes mots.",
    "Aide-moi à définir les notions."
  ],
  [
    "L10",
    "text",
    "Formule une question qui oppose les deux notions.",
    "Aide-moi à problématiser."
  ]
];
export const samples={
  "graph": {
    "topic": "tangent",
    "mediaId": "tangent",
    "object": {
      "kind": "graph",
      "xLabel": "x",
      "yLabel": "y",
      "series": [
        {
          "label": "Tangente",
          "points": [
            [
              0,
              -1
            ],
            [
              1,
              1
            ],
            [
              2,
              3
            ]
          ],
          "arrow": false
        }
      ],
      "range": [
        0,
        2,
        -1,
        3
      ]
    },
    "statement": "Quel est le coefficient directeur de la tangente ?"
  },
  "table": {
    "topic": "variation",
    "mediaId": "variations-complete",
    "object": {
      "kind": "table",
      "headers": [
        "x",
        "−3",
        "1",
        "4"
      ],
      "rows": [
        [
          "f′(x)",
          "−",
          "0",
          "+"
        ],
        [
          "f(x)",
          "5",
          "−2",
          "3"
        ]
      ]
    },
    "statement": "Sur [−3;4], quelle est la valeur minimale de f ?"
  },
  "python": {
    "topic": "arith",
    "mediaId": "python-threshold",
    "object": {
      "kind": "python",
      "program": {
        "initial": 2,
        "op": "threshold",
        "step": 3,
        "loops": 20,
        "threshold": 14
      }
    },
    "statement": "Combien de tours faut-il pour atteindre ou dépasser 14 ?"
  },
  "text": {
    "topic": "freedom",
    "mediaId": null,
    "object": {
      "kind": "text",
      "text": "Notions à distinguer : liberté, contrainte, autonomie, responsabilité."
    },
    "statement": "Les contraintes empêchent-elles toujours d’être libre ?"
  }
};
export function fixture(kind,id){const s=samples[kind];return {schema_version:"2.0",context:{subject:kind==="text"?"philo":"maths",chapter:kind==="text"?"liberte":kind==="python"?"suites":"derivation",checkpoint:s.topic,revision:1},statement:s.statement,object:s.object,request_id:id};}
export function replyFor(exchange,explanation){const references=referencesFor(exchange).filter(r=>r.path.startsWith("/object/")).slice(0,2);return {schema_version:"2.0",request_id:exchange.request_id,checkpoint:exchange.context.checkpoint,explanation,suggested_error:null,object_kind:exchange.object.kind,references,justification:justificationFor(references)};}
