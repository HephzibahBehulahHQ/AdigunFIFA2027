"""Restore the reviewed CC0 turf snapshots, refusing changed source bytes."""
import hashlib
import json
import pathlib
import urllib.request

root = pathlib.Path(__file__).resolve().parent.parent / "public/football/materials/turf"
manifest = json.loads((root / "manifest.json").read_text())
if manifest["source"]["license"] != "CC0-1.0":
    raise ValueError("Pitch source is not the reviewed CC0 asset")
for key in ["color", "normal", "roughness"]:
    asset = manifest["maps"][key]
    if asset["file"] != key + ".jpg":
        raise ValueError("Unexpected material file")
    with urllib.request.urlopen(asset["sourceUrl"], timeout=45) as response:
        raw = response.read(6000001)
    if len(raw) != asset["bytes"] or hashlib.sha256(raw).hexdigest() != asset["sha256"]:
        raise ValueError(f"Source changed: {key}; review the new asset before updating its manifest")
    target = root / asset["file"]
    temporary = target.with_suffix(".tmp")
    temporary.write_bytes(raw)
    temporary.replace(target)
    print(key, len(raw), "verified original bytes")
