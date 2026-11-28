# Recette : plusieurs photos de cours
Base : ef80d69b1d870741b3fecc5faec02424a94aa442 (0.11 corrigée, elle-même issue de 4393b2c3).
Retour réel du fondateur : le sélecteur ne permet de sélectionner qu'une photo. Modification ciblée de l'import de cours, pas d'OCR, pas d'analyse ni d'envoi IA. Les copies d'examen et la capture caméra restent à une photo. 1 à 5 images par lot, ordre renvoyé par le sélecteur ; nouvelle sélection remplace le lot. La limite est appliquée aussi après retour du sélecteur, en particulier Safari. Taille brute maximale 8 Mo par photo et plafond historique total des aperçus 1 500 000 caractères. Compression locale web si nécessaire, sans dépendance supplémentaire. Risque de perte de lisibilité, import refusé si trop gros ; stockage natif et Safari inchangés, pas de garantie de place disponible. L'ancienne photo unique est relue ; le verrou du chapitre/révision demeure. Photos anonymisées seulement.
## À tester réellement sur Safari
- Sélectionner 3 pages et confirmer le point d'arrêt ; revoir les trois pages dans l'ordre retourné par Safari.
- Fermer puis relancer ; vérifier les pages ; les retrouver dans la leçon Rescue.
- Annuler une nouvelle sélection : ne pas perdre le lot courant ; sélectionner 6 pages : message explicite, pas de troncature silencieuse.
- Vérifier qualité des petits caractères, changement de chapitre et données locales. Tester aussi des images lourdes.
- Vérifier que l'assistante ne propose pas ManualBridge. Ne pas déclarer la recette réussie sans observation.
Aucun déploiement automatique, aucune fusion, aucun changement de corpus ni FSRS. Aucune dépense IA.
