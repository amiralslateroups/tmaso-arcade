TMASO Arcade — mise à jour intégration Fire Rescue

Cette archive est un PATCH : elle ne contient que les fichiers à ajouter/remplacer.
Elle est conçue pour être extraite à la racine du dépôt tmaso-arcade.

Fichiers concernés :
- index.html : remplace la première carte provisoire par Fire Rescue.
- games/fire-rescue/js/main.js : ajoute le menu de sélection au lancement.
- games/fire-rescue/css/game.css : styles du menu.

Le moteur (engine.js), le rendu, les contrôles, les images et le reste du site ne sont pas modifiés.

Pour que les niveaux personnalisés apparaissent :
1. Place les JSON exportés par l'éditeur dans games/fire-rescue/levels/.
2. Lance ton script update-index.py dans ce dossier pour (re)générer index.json.
3. Vérifie que index.json contient un tableau 'levels' avec, pour chaque niveau, au minimum le champ 'file' (nom du fichier JSON). Les champs 'name' et 'description' sont utilisés pour l'affichage.
4. Recharge le jeu via un serveur HTTP local ou le site hébergé.

L'archive ne contient volontairement pas de nouvel index.json : cela évite d'écraser un index que tu aurais déjà généré. Si aucun index.json n'existe, le jeu affiche quand même le niveau de démonstration.
