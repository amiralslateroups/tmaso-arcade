TMASO Arcade — Fire Rescue : ajustement des effets d'eau

Patch à extraire à la racine du dépôt tmaso-arcade.
Contient uniquement :
- games/fire-rescue/js/renderer.js

Corrections :
- Le jet reste visible pendant le dernier tour où le réservoir se vide ; il s'arrête ensuite.
- L'impact reste visible pendant ce dernier tour, même si le feu vient d'être éteint.
- La flaque s'anime brièvement, puis reste immobile ; elle disparaît après deux tours supplémentaires.
- En cas de victoire, la flaque disparaît aussi après un court délai visuel.

Le moteur de jeu, les règles, les niveaux, le CSS et l'atlas PNG ne sont pas modifiés.
Le patch suppose que le fichier assets/water-atlas.png du précédent test est déjà installé.
