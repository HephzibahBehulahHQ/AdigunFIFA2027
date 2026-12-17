"""Import completed community-sourced World Cup results; never infer missing scores."""
import argparse
import datetime
import hashlib
import json
import pathlib
import urllib.request

SOURCE = "https://github.com/openfootball/worldcup.json"
COMMIT = "80111f3af1dc58cadda66ac90f139cd440ad1dd4"
YEARS = [2006, 2010, 2014, 2018, 2022, 2026]
ROOT = pathlib.Path(__file__).resolve().parent.parent


def pair(value):
    return isinstance(value, list) and len(value) == 2 and all(type(n) is int and 0 <= n <= 99 for n in value)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=pathlib.Path, help="Use previously fetched raw year.json files for offline rebuilding")
    args = parser.parse_args()
    records, sources = [], []
    today = datetime.datetime.now(datetime.timezone.utc).date()
    for year in YEARS:
        path = f"{year}/worldcup.json"
        url = f"https://raw.githubusercontent.com/openfootball/worldcup.json/{COMMIT}/{path}"
        raw = (args.source_dir / f"{year}.json").read_bytes() if args.source_dir else urllib.request.urlopen(url, timeout=30).read()
        data = json.loads(raw)
        sources.append({"year": year, "url": f"{SOURCE}/blob/{COMMIT}/{path}", "sha256": hashlib.sha256(raw).hexdigest()})
        for game in data["matches"]:
            score = game.get("score")
            score = {"ft": score} if isinstance(score, list) else score
            if not isinstance(score, dict) or not pair(score.get("ft")):
                continue
            day = datetime.date.fromisoformat(game["date"])
            if day.year != year or day > today:
                raise ValueError(f"Unverified future/inconsistent match date: {day}")
            for key in ["et", "p"]:
                if key in score and not pair(score[key]):
                    raise ValueError(f"Invalid {key} score in {year}")
            home, away = game["team1"], game["team2"]
            if not all(isinstance(t, str) and t.strip() for t in [home, away]) or home == away:
                raise ValueError("Invalid source teams")
            records.append({
                "id": f"worldcup-{year}-{len(records)+1}", "year": year, "date": day.isoformat(),
                "home": home, "away": away, "round": game.get("round", ""),
                "venue": game.get("ground") or None,
                "score": {"fullTime": score["ft"], "extraTime": score.get("et"), "penalties": score.get("p")},
            })
    signatures = {(r["date"], r["home"], r["away"]) for r in records}
    if len(signatures) != len(records):
        raise ValueError("Duplicate source matches")
    for year in YEARS[:-1]:
        if sum(r["year"] == year for r in records) != 64:
            raise ValueError(f"Incomplete historical edition: {year}")
    output = {"version": 1, "competition": "FIFA World Cup", "source": {"name": "OpenFootball community results", "url": SOURCE, "commit": COMMIT, "license": "CC0-1.0", "files": sources}, "matches": sorted(records, key=lambda r: (r["date"], r["id"]))}
    destination = ROOT / "public/football/history/worldcups.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    license_path = ROOT / "public/licenses/worldcup-data.txt"
    license_bytes = license_path.read_bytes() if args.source_dir and license_path.exists() else urllib.request.urlopen(f"https://raw.githubusercontent.com/openfootball/worldcup.json/{COMMIT}/LICENSE.md", timeout=30).read()
    license_path.write_bytes(license_bytes)
    print(f"Imported {len(records)} completed source matches across {len(YEARS)} World Cups.")


if __name__ == "__main__":
    main()
