
#!/usr/bin/env python3
import json
from pathlib import Path

directory = Path(__file__).parent
index_file = directory / "index.json"

levels = []

for file in sorted(directory.glob("*.json")):
    if file.name == "index.json":
        continue

    try:
        with file.open("r", encoding="utf-8") as f:
            data = json.load(f)

        levels.append({
            "file": file.name,
            "id": data.get("id", file.stem),
            "name": data.get("name", file.stem),
            "description": data.get("description", "")
        })

    except (json.JSONDecodeError, OSError) as error:
        print(f"Erreur avec {file.name} : {error}")

with index_file.open("w", encoding="utf-8") as f:
    json.dump({"levels": levels}, f, ensure_ascii=False, indent=2)

print(f"Index mis à jour : {len(levels)} niveau(x).")
