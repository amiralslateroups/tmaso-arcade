#!/usr/bin/env python3
"""
Génère levels/index.json à partir des cartes exportées par
Fire Rescue Map Editor 0.1.

À placer dans le dossier levels/, puis lancer :
    python update-index.py

Le script lit les fichiers *.json du dossier, ignore index.json,
ne conserve que les cartes Fire Rescue valides et écrit index.json.
Aucune bibliothèque externe n'est nécessaire.
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
INDEX_FILE = HERE / "index.json"

ALLOWED_TILES = {
    "road", "sidewalk", "grass", "building", "wall", "water", "empty"
}
ALLOWED_OBJECTS = {"fire", "hydrant", "truck"}
DIRECTIONS = {"north", "east", "south", "west"}


def slugify(value):
    value = unicodedata.normalize("NFKD", str(value))
    value = "".join(c for c in value if not unicodedata.combining(c))
    value = re.sub(r"[^a-zA-Z0-9_-]+", "-", value).strip("-_").lower()
    return value or "niveau"


def validate_map(data, filename):
    """Valide la structure produite par l'éditeur et renvoie la grille."""
    if not isinstance(data, dict) or data.get("format") != "fire-rescue-map":
        raise ValueError("format absent ou différent de 'fire-rescue-map'")

    grid = data.get("grid")
    if not isinstance(grid, list) or not grid:
        raise ValueError("grille absente ou vide")

    height = len(grid)
    if not all(isinstance(row, list) for row in grid):
        raise ValueError("la grille contient une ligne invalide")

    width = len(grid[0]) if grid[0] else 0
    if not 5 <= width <= 40 or not 5 <= height <= 40:
        raise ValueError(f"dimensions invalides : {width} × {height} (attendu : 5 à 40)")

    if any(len(row) != width for row in grid):
        raise ValueError("la grille n'est pas rectangulaire")

    counts = {"fire": 0, "hydrant": 0, "truck": 0}
    truck = None

    for y, row in enumerate(grid):
        for x, cell in enumerate(row):
            if not isinstance(cell, dict):
                raise ValueError(f"case invalide en ({x}, {y})")

            tile = cell.get("tile", "road")
            if tile not in ALLOWED_TILES:
                raise ValueError(f"terrain inconnu en ({x}, {y}) : {tile!r}")

            obj = cell.get("object")
            if obj is None:
                continue
            if not isinstance(obj, dict):
                raise ValueError(f"objet invalide en ({x}, {y})")

            kind = obj.get("type")
            if kind not in ALLOWED_OBJECTS:
                raise ValueError(f"type d'objet inconnu en ({x}, {y}) : {kind!r}")

            counts[kind] += 1

            if kind == "fire":
                for field in ("deadline", "waterTurns"):
                    try:
                        value = int(obj.get(field, 0))
                    except (TypeError, ValueError):
                        raise ValueError(f"{field} invalide pour l'incendie en ({x}, {y})")
                    if value < 1:
                        raise ValueError(f"{field} doit être supérieur ou égal à 1 en ({x}, {y})")

            elif kind == "truck":
                direction = obj.get("direction", "north")
                if direction not in DIRECTIONS:
                    raise ValueError(f"orientation du camion invalide en ({x}, {y})")
                try:
                    speed = int(obj.get("speed", 0))
                except (TypeError, ValueError):
                    raise ValueError(f"vitesse du camion invalide en ({x}, {y})")
                if speed not in (0, 1, 2):
                    raise ValueError(f"vitesse du camion hors limites en ({x}, {y})")
                truck = {
                    "x": x, "y": y,
                    "direction": direction,
                    "speed": speed
                }

    if counts["truck"] > 1:
        raise ValueError("plusieurs départs camion sont définis")

    metadata = data.get("metadata") or {}
    if not isinstance(metadata, dict):
        metadata = {}

    name = str(metadata.get("name") or Path(filename).stem).strip()
    if not name:
        name = Path(filename).stem

    # L'éditeur 0.1 ne propose pas encore de champ description.
    # Si un champ existe dans un futur export, on le reprend.
    description = str(metadata.get("description") or "").strip()
    if not description:
        parts = [f"{width} × {height} cases"]
        parts.append(f"{counts['fire']} incendie(s)")
        parts.append(f"{counts['hydrant']} bouche(s) incendie")
        parts.append("départ camion défini" if truck else "sans départ camion")
        description = " · ".join(parts)

    return {
        "id": slugify(Path(filename).stem),
        "file": filename,
        "name": name,
        "description": description,
        "width": width,
        "height": height,
        "fires": counts["fire"],
        "hydrants": counts["hydrant"],
        "truck": truck,
    }


def main():
    levels = []
    errors = []

    for path in sorted(HERE.glob("*.json")):
        if path.name.lower() == INDEX_FILE.name.lower():
            continue

        try:
            with path.open("r", encoding="utf-8-sig") as f:
                data = json.load(f)
            levels.append(validate_map(data, path.name))
            print(f"[OK] {path.name}")
        except Exception as exc:
            errors.append((path.name, str(exc)))
            print(f"[IGNORÉ] {path.name} : {exc}")

    output = {"format": "fire-rescue-level-index", "version": 1, "levels": levels}
    temporary = INDEX_FILE.with_suffix(".json.tmp")
    temporary.write_text(
        json.dumps(output, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8"
    )
    temporary.replace(INDEX_FILE)

    print()
    print(f"Index créé : {INDEX_FILE}")
    print(f"{len(levels)} niveau(x) valide(s) ajouté(s).")
    if errors:
        print(f"{len(errors)} fichier(s) ignoré(s) : corrige-les puis relance le script.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
