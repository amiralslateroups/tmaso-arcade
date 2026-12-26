# TMASO Arcade — Fire Rescue : refonte de l’éditeur et du format de carte

Dernière mise à jour : 26 décembre 2026

## Objectif général

Faire évoluer Fire Rescue d'un éditeur de grille mêlant terrain et éléments posés vers un éditeur de décor urbain organisé en couches indépendantes. Les anciennes cartes pourront devenir obsolètes : la priorité est de poser une architecture propre maintenant.

## Décisions fonctionnelles validées

### Couches de la carte

1. **Terrain** : une valeur de sol par case (ex. `asphalt`, `dirt`, `grass`). Le terrain est purement visuel à ce stade : il ne modifie ni les déplacements ni les collisions.
2. **Objets statiques** : éléments du décor posés au-dessus du terrain. Les objets peuvent occuper une ou plusieurs cases.
3. **Entités de jeu** : camion, incendies, bouches d'incendie et autres éléments ayant une fonction dans les règles du jeu.

Le rendu doit toujours dessiner le terrain en premier, puis les objets, puis les entités selon les règles de profondeur du jeu. Un objet ne remplace jamais le terrain : le terrain reste présent dessous.

### Collisions

- La collision est une propriété de l'objet, pas du terrain.
- Le moteur ne doit plus déduire une collision du type de terrain.
- Les objets bloquants (voitures, bâtiments, arbres, mobilier urbain, etc.) ont `collision: true`.
- Les objets décoratifs non bloquants pourront avoir `collision: false`.
- La géométrie de collision doit suivre l'empreinte de l'objet sur la grille, indépendamment de son dessin.

### Familles d'objets envisagées

- Véhicules sur une case : citadine, taxi, livreur, sportive ; variantes de couleurs. Orientation à 0°, 90°, 180° ou 270°.
- Mobilier urbain : poubelles, poteaux, feux de signalisation, bacs à fleurs.
- Nature : arbres et autres végétaux.
- Bâtiments : variantes de matériaux (briques, béton, bois), dimensions rectangulaires réglables après placement.

Les objets courants ont une empreinte d'une case. Leur dessin peut être plus petit que la case. Les bâtiments ont une empreinte rectangulaire redimensionnable.

### Modes de l'éditeur

- **Terrain** : palette de types de sol ; peinture case par case ou par glissé ; rectangle tracé par appui prolongé puis glissé.
- **Objets** : choix d'une famille et d'une variante, puis placement sur la grille.
- **Sélection** : sélectionner un objet posé, modifier orientation, dimensions et propriétés spécifiques (par exemple les paramètres d'un incendie), ou supprimer l'objet.
- **Parcours** : navigation/panoramique sans outil actif et sans risque de modifier la carte.

Chaque mode conserve sa dernière sélection. Revenir dans un mode restaure automatiquement le dernier outil/variant utilisé dans ce mode. Le mode Parcours ne doit pas écraser ces sélections.

### Comportement des voitures

Les voitures occupent une case de grille, avec un dessin plus étroit et un peu moins long que la case. Leur orientation est configurable par quart de tour. Les différentes couleurs et catégories sont des variantes visuelles/données.

## Proposition de format JSON v2

Le format doit séparer explicitement dimensions, terrain, objets et entités. Proposition de structure :

```json
{
  "format": "fire-rescue-map",
  "version": 2,
  "metadata": {
    "name": "Centre-ville"
  },
  "width": 16,
  "height": 16,
  "terrain": [
    ["asphalt", "asphalt", "grass"],
    ["asphalt", "sidewalk", "grass"],
    ["dirt", "dirt", "grass"]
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

### Règles de structure à respecter

- `width` et `height` décrivent les dimensions de la grille.
- `terrain` est une matrice `height × width`. Chaque case contient un identifiant de terrain.
- `objects` est une liste d'objets indépendants de la matrice du terrain.
- `x` et `y` désignent la case d'ancrage en haut à gauche de l'empreinte avant rotation (à confirmer/figer lors de l'implémentation).
- `width` et `height` de l'objet décrivent son empreinte en cases, pas sa taille graphique.
- `rotation` utilise les valeurs 0, 90, 180 et 270.
- `collision` est explicite et appartient à l'objet.
- `entities` accueillera les éléments de gameplay et conservera leurs propriétés spécifiques. La structure exacte sera déterminée après inspection des structures actuelles du moteur et de l'éditeur.
- Les identifiants `id` doivent être stables et uniques dans une carte.

## Plan de réalisation et suivi

### Étape 1 — Nouveau format JSON et séparation des couches
**Statut : spécification définie ; intégration dans le code en attente d'accès au dépôt.**

À faire :
- Inspecter les structures actuelles de `editor.html`, du moteur, du rendu et du chargement des niveaux.
- Définir précisément la structure v2 à partir des données réellement utilisées.
- Adapter l'éditeur à l'export/import v2.
- Adapter le chargement et le rendu pour afficher terrain sous objets.
- Préserver les données de gameplay dans `entities`.
- Ajouter une validation de cohérence du format (dimensions, matrice terrain, positions, identifiants, empreintes).

Critère de fin : une carte v2 peut être créée, exportée, rechargée et affichée avec terrain sous objets, sans dépendance de collision au terrain.

### Étape 2 — Moteur et collisions par objets
- Déplacer toute logique de collision actuellement liée au terrain vers les objets.
- Vérifier les déplacements du camion, les collisions frontales/arrière et les bâtiments multi-cases.
- Ajouter des tests de non-régression sur les règles de déplacement.

### Étape 3 — Ergonomie et modes
- Modes Terrain, Objets, Sélection et Parcours.
- Mémorisation de la dernière sélection propre à chaque mode.
- Sélection, édition et suppression des objets.

### Étape 4 — Dessin du terrain
- Peinture au doigt/souris.
- Rectangle par appui prolongé puis glissé avec prévisualisation.

### Étape 5 — Objets et propriétés
- Placement, orientation et variantes des véhicules.
- Mobilier urbain et végétation.
- Bâtiments redimensionnables et matériaux.
- Propriétés de collision éditables.

### Étape 6 — Finitions
- Rendu graphique, tests sur téléphone et documentation.

## Contraintes de livraison

- Fournir un ZIP extractible à la racine du dossier `tmaso`.
- Le ZIP doit conserver les chemins relatifs du projet.
- Placer ce fichier de suivi à la racine : `FIRE-RESCUE-REFACTOR.md`.
- Éviter les fichiers superflus, notamment pour limiter le nombre de fichiers déployés sur Cloudflare.
- Ne pas remplacer le dépôt par une ancienne copie : toujours travailler sur la version courante de `main`.

## Blocage actuel

Le dépôt public est identifié : `https://github.com/amiralslateroups/tmaso-arcade`.
L'accès au contenu actuel et aux fichiers du dépôt n'est pas disponible dans cette session. La connexion GitHub doit être confirmée, ou une archive ZIP récente du dépôt doit être fournie, avant de modifier les fichiers existants et de produire un ZIP de mise à jour fiable. Aucun code du jeu n'a été modifié dans cette livraison.
