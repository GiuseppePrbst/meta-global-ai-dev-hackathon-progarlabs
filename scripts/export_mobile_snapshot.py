"""Exporta los datos públicos que la app móvil lleva incluidos, con el mismo contrato que la API.

Los cuerpos salen de los propios endpoints (`TestClient`), así que la app sin conexión ve exactamente
lo que respondería el servidor. No usa red, base de datos ni Meta.

Uso, desde la raíz:
    uv run --project services/api --extra dev --frozen python scripts/export_mobile_snapshot.py
    ... --check   # falla si el archivo versionado no coincide con los datos del backend
"""

import argparse
import json
import sys
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "apps/mobile/src/data/snapshot.json"
PARKS = ("puyehue",)


def build() -> dict[str, object]:
    from bosque_api.main import app
    from fastapi.testclient import TestClient

    client = TestClient(app)

    def get(path: str) -> object:
        response = client.get(path)
        response.raise_for_status()
        return response.json()

    responses: dict[str, object] = {"/species": get("/species")}
    for taxon in get("/taxa?limit=50")["items"]:
        path = f"/taxa/{taxon['id']}"
        responses[path] = get(path)
        responses[f"{path}/conservation"] = get(f"{path}/conservation")
    for park in PARKS:
        responses[f"/parks/{park}"] = get(f"/parks/{park}")
        trails = f"/parks/{park}/trails?include_secondary=true"
        responses[trails] = get(trails)
    return responses


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    text = json.dumps(build(), ensure_ascii=False, indent=1, sort_keys=True) + "\n"
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != text:
            print(f"{OUTPUT.name} no coincide con el backend: vuelve a exportarlo", file=sys.stderr)
            return 1
        return 0
    OUTPUT.write_text(text, encoding="utf-8")
    print(f"{OUTPUT}: {len(text.encode())} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
