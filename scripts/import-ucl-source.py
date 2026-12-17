import json,re,unicodedata,datetime,hashlib,pathlib
root=pathlib.Path(__file__).resolve().parent.parent
import argparse, tempfile, urllib.request, urllib.parse
from html.parser import HTMLParser
parser=argparse.ArgumentParser(description="Rebuild the reviewed 2026–27 club pool and published draw.")
parser.add_argument("--source-dir",type=pathlib.Path,help="Directory containing previously captured source files")
parser.add_argument("--captured-at",help="UTC source capture timestamp (required with --source-dir)")
args=parser.parse_args()
if args.source_dir and not args.captured_at:parser.error("--source-dir requires --captured-at")
temporary=tempfile.TemporaryDirectory(prefix="adigun-ucl-") if not args.source_dir else None
source_dir=args.source_dir or pathlib.Path(temporary.name)
def fetch(url):
 request=urllib.request.Request(url,headers={"User-Agent":"ADIGUNFIFA2027-SourceVerifier/1.0 (https://github.com/HephzibahBehulahHQ/AdigunFIFA2027)"})
 with urllib.request.urlopen(request,timeout=45) as response:return response.read()
class Tables(HTMLParser):
 def __init__(self):super().__init__();self.stack=[];self.tables=[]
 def handle_starttag(self,tag,attrs):
  if tag=="table":self.stack.append({"rows":[],"row":None,"cell":None})
  if self.stack:
   if tag=="tr":self.stack[-1]["row"]=[]
   if tag in ["td","th"]:self.stack[-1]["cell"]=[]
 def handle_data(self,data):
  for table in self.stack:
   if table["cell"] is not None:table["cell"].append(data)
 def handle_endtag(self,tag):
  if not self.stack:return
  table=self.stack[-1]
  if tag in ["td","th"] and table["cell"] is not None:
   if table["row"] is not None:table["row"].append(" ".join(" ".join(table["cell"]).split()))
   table["cell"]=None
  if tag=="tr" and table["row"] is not None:table["rows"].append(table["row"]);table["row"]=None
  if tag=="table":self.tables.append(self.stack.pop()["rows"])
if not args.source_dir:
 sources={"fifa-ucl-official-standings.json":"https://standings.uefa.com/v1/standings?competitionId=1&seasonYear=2027","fifa-ucl-espn-raw-teams.json":"https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/teams?limit=1000","fifa-ucl-final-20260530.json":"https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard?dates=20260530"}
 for filename,url in sources.items():(source_dir/filename).write_bytes(fetch(url))
 query={"action":"query","format":"json","prop":"revisions","rvprop":"content|ids","rvslots":"main","revids":"1390714046"}
 revision=json.loads(fetch("https://en.wikipedia.org/w/api.php?"+urllib.parse.urlencode(query)))
 content=next(iter(revision["query"]["pages"].values()))["revisions"][0]["slots"]["main"]["*"]
 (source_dir/"fifa-ucl-league-phase-source.wiki").write_text(content)
 query={"action":"parse","format":"json","oldid":"1390714046","prop":"text|revid"}
 rendered=json.loads(fetch("https://en.wikipedia.org/w/api.php?"+urllib.parse.urlencode(query)))["parse"]
 tables=Tables();tables.feed(rendered["text"]["*"])
 selected=[table for table in tables.tables if re.search(r"pot\s*[1-4]",str(table),re.I)]
 (source_dir/"fifa-ucl-pot-tables.json").write_text(json.dumps({"revision":rendered["revid"],"tables":selected}))
 args.captured_at=datetime.datetime.now(datetime.timezone.utc).isoformat()

official=json.load(open(source_dir/'fifa-ucl-official-standings.json'))[0]
raw=json.load(open(source_dir/'fifa-ucl-espn-raw-teams.json'))
provider=[v['team'] for v in raw['sports'][0]['leagues'][0]['teams']]
def fold(s):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s.replace('ø','o')).encode('ascii','ignore').decode().lower())
index={}
for t in provider:
 for key in ['displayName','shortDisplayName','name']:
  if t.get(key):index[fold(t[key])]=t
aliases={'Paris':'160','B. Dortmund':'124','Man City':'382','Man Utd':'360','Shakhtar':'493','Porto':'437','Leipzig':'11420','PSV':'148','Viking':'510','Roma':'104','Inter':'110','Inter Milan':'110','FC Internazionale Milano':'110','Bayern München':'132','FC Bayern München':'132','Atleti':'1068','Atlético de Madrid':'1068','LASK':'4411','Slavia Praha':'494','SK Slavia Praha':'494','Feyenoord':'142','Sabah':'21922','Sabah FC':'21922','S. Bratislava':'521','ŠK Slovan Bratislava':'521'}
byid={t['id']:t for t in provider}
for name,id in aliases.items():index[fold(name)]=byid[id]
def team(name):
 name=re.sub(r'\[[^]]*\]','',name).strip()
 if fold(name) not in index:raise ValueError('Unmapped club: '+name)
 return index[fold(name)]
final=json.load(open(source_dir/'fifa-ucl-final-20260530.json'))
winners=[c['team']['id'] for e in final['events'] for match in e['competitions'] for c in match['competitors'] if c.get('winner')]
if winners!=['160']:raise ValueError('Defending titleholder source changed; review the new source')
if official.get('status')!='OFFICIAL' or str(official['group']['seasonYear'])!='2027':raise ValueError('Unexpected official season')
clubs=[]
for row in official['items']:
 u=row['team'];p=team(u['internationalName']);colors=lambda key:('#'+p[key]) if re.fullmatch('[a-fA-F0-9]{6}',p.get(key,'')) else None
 clubs.append({'id':p['id'],'uefaId':u['id'],'name':p['displayName'],'country':u['countryCode'],'coefficient':row['rankingCoefficient'],'short':p.get('abbreviation'), 'color':colors('color'),'alternateColor':colors('alternateColor'),'crest':(p.get('logos') or [{}])[0].get('href'),'sourceUrl':next((l['href'] for l in p.get('links',[]) if 'clubhouse' in l.get('rel',[])),None)})
clubmap={t['id']:t for t in clubs}
pots=json.load(open(source_dir/'fifa-ucl-pot-tables.json'))
assigned=[]
for cell in pots['tables'][0][0]:
 match=re.search(r'Pot\s*([1-4])',cell)
 if not match:continue
 pot=int(match[1]);body=cell.split('Coeff.')[-1]
 for name,coefficient in re.findall(r'(.*?)\s+(\d+\.\d{3})(?=\s|$)',body):
  p=team(name);c=clubmap[p['id']];c['pot']=pot;c['drawCoefficient']=float(coefficient);assigned.append(c['id'])
if len(assigned)!=36 or len(set(assigned))!=36:raise ValueError('Incomplete pot source')
s=open(source_dir/'fifa-ucl-league-phase-source.wiki').read();headings=[(m.start(),int(m.group(1))) for m in re.finditer(r'^={2,5}\s*Matchday\s*(\d+)\s*={2,5}',s,re.M)]
def clean(v):
 v=re.sub(r'<ref\b[^>]*>.*?</ref>','',v,flags=re.S);v=re.sub(r'\{\{[^{}]*\}\}','',v);v=re.sub(r'\[\[(?:[^]|]*\|)?([^]]+)\]\]',r'\1',v);return ' '.join(v.split())
fixtures=[]
for match in re.finditer(r'\{\{#invoke:Football box',s,re.I):
 start=match.start();i=start;level=0
 while i<len(s)-1:
  if s[i:i+2]=='{{':level+=1;i+=2
  elif s[i:i+2]=='}}':level-=1;i+=2
  else:i+=1
  if level==0:break
 block=re.sub(r'<!--.*?-->','',s[start+2:i-2],flags=re.S)
 parts=[];j=0;begin=0;depth=0;links=0
 while j<len(block):
  token=block[j:j+2]
  if token=='{{':depth+=1;j+=2;continue
  if token=='}}':depth-=1;j+=2;continue
  if token=='[[':links+=1;j+=2;continue
  if token==']]':links-=1;j+=2;continue
  if block[j]=='|' and depth==0 and links==0:parts.append(block[begin:j]);begin=j+1
  j+=1
 parts.append(block[begin:]);fields={part.split('=',1)[0].strip():part.split('=',1)[1].strip() for part in parts if '=' in part};md=[n for pos,n in headings if pos<start][-1]
 home=team(clean(fields['team1']))['id'];away=team(clean(fields['team2']))['id'];date=re.search(r'\{\{Start date\|(\d{4})\|(\d+)\|(\d+)',fields['date'],re.I)
 if not date:raise ValueError('Missing date')
 day=datetime.date(*map(int,date.groups())).isoformat()
 fixtures.append({'id':f'uefa-2027-{md}-{home}-{away}','matchday':md,'homeId':home,'awayId':away,'date':day,'venue':clean(fields.get('stadium','')),'played':False,'homeGoals':None,'awayGoals':None})
if len(fixtures)!=144 or len({f['id'] for f in fixtures})!=144:raise ValueError('Incomplete fixtures')
data={'version':1,'season':'2026–27','competitionId':'uefa.champions','venue':'Estadio Metropolitano, Madrid','titleHolderId':'160','source':{'retrievedAt':args.captured_at,'standingsUrl':'https://standings.uefa.com/v1/standings?competitionId=1&seasonYear=2027','standingsSha256':hashlib.sha256((source_dir/'fifa-ucl-official-standings.json').read_bytes()).hexdigest(),'providerUrl':'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/teams?limit=1000','drawUrl':'https://en.wikipedia.org/w/index.php?oldid=1390714046','drawSha256':hashlib.sha256(s.encode()).hexdigest(),'venueUrl':'https://www.uefa.com/news-media/news/029d-1eb2cecb8955-8fa1e427770d-1000/','titleHolderUrl':'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard?dates=20260530'},'teams':clubs,'fixtures':fixtures}
target=root/'public/football/ucl/2026-27.json'
target.parent.mkdir(parents=True,exist_ok=True)
target.with_suffix('.tmp').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
target.with_suffix('.tmp').replace(target)
print('Verified clubs:',len(clubs),'fixtures:',len(fixtures),'pots:',{p:sum(t['pot']==p for t in clubs) for p in range(1,5)})
