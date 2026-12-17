"""Import completed domestic results from a pinned CC0 OpenFootball snapshot."""
import concurrent.futures
import datetime
import hashlib
import json
import pathlib
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
COMMIT = "254520874b77d916d77ce64888e7889963b4efc6"
SOURCE = "https://github.com/openfootball/football.json"
LEAGUES = {"en.1": "English Premier League", "de.1": "German Bundesliga", "es.1": "Spanish La Liga", "it.1": "Italian Serie A", "fr.1": "French Ligue 1"}


def fetch(url):
    with urllib.request.urlopen(url, timeout=45) as response:
        return response.read()


def pair(value):
    return isinstance(value, list) and len(value) == 2 and all(type(n) is int and 0 <= n < 100 for n in value)


def main():
    tree = json.loads(fetch(f"https://api.github.com/repos/openfootball/football.json/git/trees/{COMMIT}?recursive=1"))["tree"]
    today = datetime.datetime.now(datetime.timezone.utc).date()
    paths = sorted(item["path"] for item in tree if item["path"].endswith(".json") and len(item["path"].split("/")) == 2 and item["path"].split("/")[1][:-5] in LEAGUES and len(item["path"].split("/")[0]) == 7)
    def load(path):
        raw = fetch(f"https://raw.githubusercontent.com/openfootball/football.json/{COMMIT}/{path}")
        season, filename = path.split("/")
        league = filename[:-5]
        records = []
        for number, game in enumerate(json.loads(raw)["matches"]):
            score = game.get("score")
            score = {"ft": score} if isinstance(score, list) else score
            if not isinstance(score, dict) or not pair(score.get("ft")):
                continue
            day = datetime.date.fromisoformat(game["date"])
            if day > today:
                raise ValueError(f"Completed score with future date: {path} {day}")
            if day.year not in [int(season[:4]), int(season[:4]) + 1]:
                raise ValueError(f"Date outside season: {path} {day}")
            home, away = game["team1"], game["team2"]
            if not all(isinstance(t, str) and t.strip() for t in [home, away]) or home == away:
                raise ValueError(f"Invalid teams: {path}")
            records.append({"id": f"{league}-{season}-{number}", "year": day.year, "season": season, "competition": LEAGUES[league], "date": day.isoformat(), "home": home, "away": away, "round": game.get("round", ""), "venue": game.get("ground") or None, "score": {"fullTime": score["ft"], "extraTime": None, "penalties": None}})
        return league, records, {"season": season, "url": f"{SOURCE}/blob/{COMMIT}/{path}", "sha256": hashlib.sha256(raw).hexdigest(), "completedMatches": len(records)}
    grouped = {league: {"matches": [], "files": []} for league in LEAGUES}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for league, records, source in pool.map(load, paths):
            grouped[league]["matches"].extend(records)
            grouped[league]["files"].append(source)
    for league, group in grouped.items():
        records = sorted(group["matches"], key=lambda m: (m["date"], m["id"]), reverse=True)
        if not records or len(records) > 10000 or len({(m["date"], m["home"], m["away"]) for m in records}) != len(records):
            raise ValueError(f"Invalid archive size/duplicates: {league}")
        data = {"version": 1, "competition": LEAGUES[league], "source": {"name": "OpenFootball community results", "url": SOURCE, "commit": COMMIT, "license": "CC0-1.0", "files": group["files"]}, "matches": records}
        target = ROOT / "public/football/history" / f"{league}.json"
        target.with_suffix(".tmp").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
        target.with_suffix(".tmp").replace(target)
        print(league, len(records), "completed records", len(group["files"]), "source seasons")
    (ROOT / "public/licenses/domestic-results.txt").write_bytes(fetch(f"https://raw.githubusercontent.com/openfootball/football.json/{COMMIT}/LICENSE.md"))


if __name__ == "__main__":
    main()
