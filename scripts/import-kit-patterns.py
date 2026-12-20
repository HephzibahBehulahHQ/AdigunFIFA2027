"""Refresh source-backed kit pattern snapshots from pinned season-page revisions."""
import base64
import argparse
import concurrent.futures
import hashlib
import html
import json
import pathlib
import re
import urllib.parse
import urllib.request
from kit_source_fields import kit_fields

ROOT = pathlib.Path(__file__).resolve().parent.parent
DESTINATION = ROOT / "football/data/kit-palettes.json"
HEADERS = {"User-Agent": "AdigunFIFA2027/1.0 (kit source attribution)"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=30).read()


def api(host, query):
    return json.loads(get(f"https://{host}/w/api.php?" + urllib.parse.urlencode({**query, "format": "json"})))


def licensed_assets(wanted):
    titles = list(wanted)
    for start in range(0, len(titles), 20):
        response = api("commons.wikimedia.org", {"action": "query", "titles": "|".join(titles[start:start + 20]), "prop": "imageinfo", "iiprop": "url|size|extmetadata|timestamp"})
        for page in response.get("query", {}).get("pages", {}).values():
            info = page.get("imageinfo", [])
            if not info or page["title"] not in wanted:
                continue
            image = info[0]
            metadata = image.get("extmetadata", {})
            license_name = metadata.get("LicenseShortName", {}).get("value", "")
            if not (license_name.startswith(("CC0", "Public domain", "PD-")) or re.search(r"CC[ -]BY(?:-SA)?[ -](?:2[.]0|2[.]5|3[.]0|4[.]0)", license_name)):
                continue
            if image.get("width", 0) > 1024 or image.get("height", 0) > 1024:
                continue
            wanted[page["title"]] = {"url": image["url"].split("?")[0], "page": image.get("descriptionurl"), "license": license_name, "licenseUrl": metadata.get("LicenseUrl", {}).get("value"), "artist": html.unescape(re.sub(r"<[^>]+>", "", metadata.get("Artist", {}).get("value", ""))), "timestamp": image.get("timestamp")}

    def download(item):
        title, metadata = item
        if not metadata:
            return title, None
        try:
            data = get(metadata["url"])
            if not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) > 200000:
                return title, None
            return title, {**metadata, "sha256": hashlib.sha256(data).hexdigest(), "dataUrl": "data:image/png;base64," + base64.b64encode(data).decode()}
        except OSError:
            return title, None

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        assets = dict(executor.map(download, wanted.items()))
    return assets


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--teams", help="Comma-separated provider team IDs; preserve other snapshots")
    args = parser.parse_args()
    catalogue = json.loads(DESTINATION.read_text())
    records = [r for r in catalogue["records"] if not args.teams or r["teamId"] in args.teams.split(",")]
    if not records:
        raise ValueError("No source records matched the requested teams")
    wanted = {}
    keys = {"body": "b", "leftSleeve": "la", "rightSleeve": "ra", "shorts": "sh", "socks": "so"}
    revisions = "|".join(str(record["source"]["revision"]) for record in records)
    response = api("en.wikipedia.org", {"action": "query", "prop": "revisions", "revids": revisions, "rvprop": "ids|content", "rvslots": "main"})
    texts = {revision["revid"]: revision["slots"]["main"]["*"] for page in response["query"]["pages"].values() for revision in page.get("revisions", [])}
    for record in records:
        text = texts[record["source"]["revision"]]
        fields = kit_fields(text, record.get("kind") == "national")
        for variant, kit in record["kits"].items():
            number = {"home": 1, "away": 2, "third": 3}[variant]
            kit["patterns"] = {}
            for name, key in keys.items():
                pattern = fields.get(f"pattern_{key}{number}", "").strip()
                if not re.fullmatch(r"_[a-zA-Z0-9_-]+", pattern):
                    continue
                title = f"File:Kit_{'body' if key == 'b' else 'left_arm' if key == 'la' else 'right_arm' if key == 'ra' else 'shorts' if key == 'sh' else 'socks'}{pattern}.png"
                kit["patterns"][name] = title
                wanted[title.replace("_", " ")] = None
    assets = licensed_assets(wanted)
    for record in records:
        for kit in record["kits"].values():
            kit["patterns"] = {key: assets[title.replace("_", " ")] for key, title in kit["patterns"].items() if assets.get(title.replace("_", " "))}
    temporary = DESTINATION.with_suffix(".tmp")
    temporary.write_text(json.dumps(catalogue, ensure_ascii=False, indent=2) + "\n")
    temporary.replace(DESTINATION)
    print(f"Retained {sum(bool(v) for v in assets.values())} licensed pattern snapshots; unavailable/unverified patterns were omitted.")


if __name__ == "__main__":
    main()
