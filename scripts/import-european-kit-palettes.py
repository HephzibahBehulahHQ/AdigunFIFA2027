"""Refresh six explicitly identified European clubs from pinned season-page revisions.

Blank/invalid source colours leave the variant unavailable. Run the separate
pattern importer with --teams 83,86,124,132,160,176 after refreshing these facts.
"""
import json
import pathlib
import re
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
TEAMS = [
    ('83', 'esp.1', '2026–27 FC Barcelona season'),
    ('86', 'esp.1', '2026–27 Real Madrid CF season'),
    ('124', 'ger.1', '2026–27 Borussia Dortmund season'),
    ('132', 'ger.1', '2026–27 FC Bayern Munich season'),
    ('160', 'fra.1', '2026–27 Paris Saint-Germain FC season'),
    ('176', 'fra.1', '2026–27 Olympique de Marseille season'),
]
HEADERS = {'User-Agent': 'ADIGUNFIFA2027-SourceVerifier/1.0 (https://github.com/HephzibahBehulahHQ/AdigunFIFA2027)'}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=30) as response:
        return json.load(response)

def main():
    path = ROOT / 'football/data/kit-palettes.json'
    catalogue = json.loads(path.read_text())
    query = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'titles': '|'.join(t[2] for t in TEAMS), 'prop': 'revisions', 'rvprop': 'ids|timestamp|content', 'rvslots': 'main'})
    pages = get('https://en.wikipedia.org/w/api.php?' + query)['query']['pages']
    pages = {p['title']: p for p in pages.values()}
    provider = {}
    for league in sorted({t[1] for t in TEAMS}):
        data = get(f'https://site.api.espn.com/apis/site/v2/sports/soccer/{league}/teams?limit=1000')
        provider[league] = {t['team']['id']: t['team']['displayName'] for t in data['sports'][0]['leagues'][0]['teams']}
    for team_id, league, title in TEAMS:
        revision = pages[title]['revisions'][0]
        fields = dict(re.findall(r'^\|[ \t]*([a-zA-Z_]+[123])[ \t]*=[ \t]*([^\n]*)', revision['slots']['main']['*'], re.M))
        kits = {}
        for number, variant in enumerate(['home', 'away', 'third'], 1):
            colours = {name: fields.get(key + str(number), '').strip() for name, key in [('shirt', 'body'), ('leftSleeve', 'leftarm'), ('rightSleeve', 'rightarm'), ('shorts', 'shorts'), ('socks', 'socks')]}
            if all(re.fullmatch(r'[a-fA-F0-9]{6}', v) for v in colours.values()):
                kits[variant] = {**{k: '#' + v.upper() for k, v in colours.items()}, 'patterns': {}}
        if not kits:
            raise ValueError(f'No complete sourced variant for {title}')
        record = {'teamId': team_id, 'teamName': provider[league][team_id], 'competition': league, 'season': '2026-27', 'source': {'title': title, 'revision': revision['revid'], 'timestamp': revision['timestamp'], 'url': f'https://en.wikipedia.org/w/index.php?oldid={revision["revid"]}', 'license': 'CC-BY-SA-4.0'}, 'kits': kits}
        catalogue['records'] = [r for r in catalogue['records'] if (r['teamId'], r['competition'], r['season']) != (team_id, league, '2026-27')]
        catalogue['records'].append(record)
        print(f'{record["teamName"]}: {", ".join(kits)}; revision {revision["revid"]}')
    coverage = catalogue['coverage']
    coverage.pop('competition', None)
    coverage['competitions'] = sorted({r['competition'] for r in catalogue['records']})
    coverage['teamsWithPalettes'] = len(catalogue['records'])
    coverage['variants'] = sum(len(r['kits']) for r in catalogue['records'])
    path.write_text(json.dumps(catalogue, ensure_ascii=False, indent=2) + '\n')

if __name__ == '__main__':
    main()
