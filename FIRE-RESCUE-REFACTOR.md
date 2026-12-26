# TMASO Arcade — Fire Rescue : refonte de l’éditeur et du format de carte

Dernière mise à jour : 27 décembre 2026

## Objectif
Séparer clairement le terrain, les objets statiques et les entités de gameplay. Les anciennes cartes pourront devenir obsolètes : priorité à une architecture saine.

## Organisation du dépôt confirmée
- Jeu : `games/fire-rescue/index.html`
- Code principal : `games/fire-rescue/js/main/`
- Moteur : `games/fire-rescue/js/engine/`
- Éditeur : `games/fire-rescue/editor.html`

L'étape 1 doit coordonner ces quatre emplacements. Le format v2 ne doit pas être implémenté dans l'éditeur seul.

## Décisions validées

### Couches
1. **Terrain** : matrice d'un type de sol par case (bitume, terre, herbe…). Purement visuel pour le moment.
2. **Objets** : décor statique posé au-dessus du terrain, empreinte d'une ou plusieurs cases.
3. **Entités** : camion, incendies, bouches d'incendie et éléments de gameplay.

**Superposition garantie :** le terrain reste présent sous chaque objet. Le rendu dessine le terrain en premier, puis les objets, puis les entités selon leur profondeur. Un objet ne remplace jamais le terrain.

### Collisions
- La collision appartient à l'objet (`collision: true/false`), jamais au terrain.
- Le moteur ne doit plus déduire une collision du type de sol.
- La géométrie de collision suit l'empreinte de l'objet sur la grille, indépendamment de son dessin.

### Objets prévus
- Véhicules sur une case : citadine, taxi, livreur, sportive ; couleurs et orientations 0°, 90°, 180°, 270°.
- Mobilier urbain : poubelles, poteaux, feux de signalisation, bacs à fleurs.
- Nature : arbres et végétation.
- Bâtiments : matériaux briques, béton, bois ; empreinte rectangulaire redimensionnable.

Les objets courants occupent une case même si leur dessin est plus petit. Les bâtiments ont une empreinte rectangulaire.

### Modes de l'éditeur
- **Terrain** : palette de sols, peinture case par case ou au glissé, rectangle par appui prolongé puis glissé.
- **Objets** : choisir famille et variante, puis placer.
- **Sélection** : sélectionner un objet posé, modifier orientation, dimensions et propriétés spécifiques (par exemple les paramètres d'un incendie), ou le supprimer.
- **Parcours** : panoramique/navigation sans outil actif et sans risque de modification.

Chaque mode mémorise son dernier outil/type/variante. En revenant dans un mode, sa dernière sélection est restaurée. Le mode Parcours ne remplace ni n'efface ces sélections.

### Proposition de format JSON v2
```json
{
  "format": "fire-rescue-map",
  "version": 2,
  "metadata": {"name": "Centre-ville"},
  "width": 16,
  "height": 16,
  "terrain": [
    ["asphalt", "asphalt", "grass"],
    ["asphalt", "sidewalk", "grass"]
  ],
  "objects": [
    {
      "id": "obj_001",
      "type": "vehicle",
      "variant": "taxi-yellow",
      "x": 4,
      "y": 3,
      "rotation": 90,
      "width": 1,
      "height": 1,
      "collision": true
    },
    {
      "id": "obj_002",
      "type": "building",
      "variant": "brick",
      "x": 8,
      "y": 2,
      "rotation": 0,
      "width": 4,
      "height": 3,
      "collision": true
    }
  ],
  "entities": []
}
```

À figer pendant l'implémentation : structure exacte des entités existantes, convention d'ancrage et rotation des empreintes, dimensions complètes de la matrice terrain. La matrice `terrain` finale devra toujours avoir `height` lignes et `width` colonnes.

## Plan et avancement

### Étape 1 — Nouveau format JSON et séparation des couches
**Statut : spécification définie ; code non modifié.**
- Inspecter `editor.html`, `index.html`, `js/main/` et `js/engine/`.
- Définir précisément le format v2 à partir des structures réellement utilisées.
- Adapter export/import de l'éditeur, chargement et rendu du jeu.
- Garantir le terrain sous les objets.
- Garder les propriétés gameplay dans `entities`.
- Valider dimensions, matrice, positions, identifiants et empreintes.

Critère de fin : une carte v2 peut être créée, exportée, rechargée et affichée avec terrain sous objets.

### Étape 2 — Collisions par objets
- Supprimer les dépendances des collisions au terrain.
- Utiliser les empreintes des objets pour les collisions.
- Vérifier les déplacements, collisions frontales/arrière et bâtiments multi-cases.

### Étape 3 — Modes et sélection
- Modes Terrain, Objets, Sélection et Parcours.
- Sélections mémorisées par mode.
- Édition et suppression des objets.

### Étape 4 — Dessin rectangulaire du terrain
- Peinture au doigt/souris.
- Rectangle par appui prolongé puis glissé avec prévisualisation.

### Étape 5 — Bibliothèque d'objets
- Véhicules, mobilier urbain, végétation, bâtiments.
- Variantes, orientation, dimensions et collisions éditables.

### Étape 6 — Finitions
- Rendu, tests sur téléphone et documentation.

## Contraintes de livraison
- ZIP extractible à la racine du dossier `tmaso`, avec chemins relatifs corrects.
- Fichier de suivi à la racine : `FIRE-RESCUE-REFACTOR.md`.
- Limiter les fichiers superflus pour Cloudflare.
- Toujours travailler depuis la version courante du dépôt.

## Blocage d'accès / état réel
Dépôt : `https://github.com/amiralslateroups/tmaso-arcade` (branche `main`).
Les chemins sont connus, mais le contenu actuel des fichiers n'a pas pu être récupéré dans cette session. La connexion GitHub proposée doit être confirmée, ou une archive ZIP récente du dépôt doit être fournie.
**Aucun fichier de code du jeu n'a été modifié.** Cette archive est un document de spécification et de suivi, pas encore le ZIP d'implémentation de l'étape 1.
