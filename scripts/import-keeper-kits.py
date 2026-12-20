"""Import complete goalkeeper strips from pinned club season pages."""
import json
import re
import runpy
from pathlib import Path

tools = runpy.run_path(str(Path(__file__).with_name("import-kit-patterns.py")))
root = tools["ROOT"]
choices = {"359": 5, "86": 5}
records = {}
wanted = {}
for r in json.loads(tools["DESTINATION"].read_text())["records"]:
    team = r["teamId"]
    if team not in choices:
        continue
    rev = r["source"]["revision"]
    response = tools["api"]("en.wikipedia.org", {"action":"query","prop":"revisions","revids":rev,"rvprop":"ids|content","rvslots":"main"})
    revision = next(iter(response["query"]["pages"].values()))["revisions"][0]
    if revision["revid"] != rev:
        raise ValueError("Unexpected revision")
    text = revision["slots"]["main"]["*"]
    kits = []
    for template in re.findall(r"(?is){{football kit\b(.*?)}}", text):
        fields = {k:v.strip() for k,v in re.findall(r"\|\s*(\w+)\s*=\s*([^|\n]*)", template)}
        title = re.sub("<[^>]+>", "", fields.get("title",""))
        if re.match(r"Goalkeeper\s*"+str(choices[team])+r"\b", title):
            kits.append(fields)
    fields, = kits
    kit = {"revision":rev,"variant":choices[team],"patterns":{}}
    for key,field,code,part in [("shirt","body","b","body"),("leftSleeve","leftarm","la","left arm"),("rightSleeve","rightarm","ra","right arm"),("shorts","shorts","sh","shorts"),("socks","socks","so","socks")]:
        value = fields[field]
        pattern = fields["pattern_"+code]
        if not re.fullmatch("[a-fA-F0-9]{6}",value) or not re.fullmatch("_[a-zA-Z0-9_-]+",pattern):
            raise ValueError("Incomplete source")
        kit[key] = "#"+value.upper()
        title = ("File:Kit "+part+pattern+".png").replace("_"," ")
        wanted[title] = None
        kit["patterns"]["body" if key=="shirt" else key] = title
    records[team] = kit
assets = tools["licensed_assets"](wanted)
for kit in records.values():
    kit["patterns"] = {key:assets[title] for key,title in kit["patterns"].items() if assets.get(title)}
    print(kit["revision"], list(kit["patterns"]))
    if "body" not in kit["patterns"]:
        raise ValueError("Missing licensed body")
(root/"football/data/keeper-kits.json").write_text(json.dumps(records,ensure_ascii=False,indent=2)+"\n")
