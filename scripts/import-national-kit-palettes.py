"""Import published current men's national-team kit facts; never invent missing colours."""
import json,pathlib,re,urllib.parse,urllib.request
from kit_source_fields import kit_fields
ROOT=pathlib.Path(__file__).resolve().parent.parent
HEADERS={'User-Agent':'ADIGUNFIFA2027-SourceVerifier/1.0 (https://github.com/HephzibahBehulahHQ/AdigunFIFA2027)'}
TEAMS=[('448','England','England national football team','uefa'),('657','Nigeria','Nigeria national football team','caf'),('478','France','France national football team','uefa'),('481','Germany','Germany national football team','uefa')]
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers=HEADERS),timeout=30) as r:return json.load(r)
def main():
    path=ROOT/'football/data/kit-palettes.json';catalogue=json.loads(path.read_text())
    query=urllib.parse.urlencode({'action':'query','format':'json','titles':'|'.join(t[2] for t in TEAMS),'prop':'revisions','rvprop':'ids|timestamp|content','rvslots':'main'})
    pages={p['title']:p for p in get('https://en.wikipedia.org/w/api.php?'+query)['query']['pages'].values()}
    directory=get('https://adigunfifa2027.hephzibahbehulah.com/api/football?action=competitions')['data'];available={x['id'] for x in directory}
    additions=[]
    for team_id,name,title,federation in TEAMS:
        raw=get(f'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.friendly/teams/{team_id}')
        team=raw['team']
        if team['id']!=team_id or team['displayName']!=name:raise ValueError('National provider identity mismatch')
        revision=pages[title]['revisions'][0];fields=kit_fields(revision['slots']['main']['*'],True);kits={}
        for number,variant in enumerate(['home','away','third'],1):
            colours={name:fields.get(key+str(number),'').strip() for name,key in [('shirt','body'),('leftSleeve','leftarm'),('rightSleeve','rightarm'),('shorts','shorts'),('socks','socks')]}
            if all(re.fullmatch(r'[a-fA-F0-9]{6}',v) for v in colours.values()):kits[variant]={**{k:'#'+v.upper() for k,v in colours.items()},'patterns':{}}
        if not kits:raise ValueError('No fully sourced national kit: '+title)
        eligible=['fifa.world','fifa.friendly','fifa.worldq.'+federation]
        eligible+=['uefa.euro','uefa.euroq','uefa.nations'] if federation=='uefa' else ['caf.nations','caf.nations_qual']
        eligible=[x for x in eligible if x in available]
        if 'fifa.friendly' not in eligible:raise ValueError('Source competition missing from live directory')
        additions.append({'kind':'national','teamId':team_id,'teamName':name,'competition':'fifa.friendly','eligibleCompetitions':eligible,'season':'2026','source':{'title':title,'revision':revision['revid'],'timestamp':revision['timestamp'],'url':f'https://en.wikipedia.org/w/index.php?oldid={revision["revid"]}','license':'CC-BY-SA-4.0','providerIdentity':f'https://www.espn.com/soccer/team/_/id/{team_id}'},'kits':kits})
        print(name,', '.join(kits),'revision',revision['revid'],'competitions',','.join(eligible),flush=True)
    keys={(r['teamId'],r['competition'],r['season']) for r in additions}
    catalogue['records']=[r for r in catalogue['records'] if (r['teamId'],r['competition'],r['season']) not in keys]+additions
    coverage=catalogue['coverage'];coverage.pop('season',None);coverage['seasons']=sorted({r['season'] for r in catalogue['records']});coverage['competitions']=sorted({r['competition'] for r in catalogue['records']});coverage['teamsWithPalettes']=len(catalogue['records']);coverage['variants']=sum(len(r['kits']) for r in catalogue['records'])
    path.write_text(json.dumps(catalogue,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
