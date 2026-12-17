FIRE RESCUE — PROTOTYPE 0.9.1

Lancement local : depuis le dossier contenant index.html, exécuter :
python -m http.server 8000
Puis ouvrir http://127.0.0.1:8000/

Architecture :
- index.html : structure de la page et chargement des scripts
- css/game.css : présentation
- js/engine.js : règles, état, déplacements et résolution des tours
- js/renderer.js : dessin Canvas, sprite et animations
- js/level-loader.js : import des cartes JSON
- js/controls.js : événements des boutons et import de fichier
- js/main.js : initialisation du niveau et démarrage
- assets/truck.png : sprite du camion
- levels/ : emplacement prévu pour les cartes JSON

Le projet utilise des scripts classiques chargés dans un ordre défini afin de
conserver au maximum le code et le comportement de la version 0.9.0.
