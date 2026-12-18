"""Build licensed portrait crops from verified originals; never generate faces.

Initial import: --sources verified-sources.json --face-boxes crops.json.
Rebuild: omit those flags to use the published manifest's original hashes/crops.
"""
import argparse, hashlib, json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
p = argparse.ArgumentParser()
p.add_argument('--source-root', type=Path, required=True)
p.add_argument('--sources', type=Path)
p.add_argument('--face-boxes', type=Path)
a = p.parse_args()
destination = ROOT / 'public/football/portraits'
destination.mkdir(parents=True, exist_ok=True)
manifest = destination / 'manifest.json'
records = json.loads(a.sources.read_text()) if a.sources else json.loads(manifest.read_text())['players']
boxes = {r['id']: r for r in json.loads(a.face_boxes.read_text())} if a.face_boxes else {}
result = []
for record in records:
    original = a.source_root / (record['id'] + '.jpg')
    data = original.read_bytes()
    if len(data) != record['source']['originalBytes'] or hashlib.sha256(data).hexdigest() != record['source']['originalSha256']:
        raise ValueError('Original source integrity mismatch: ' + record['id'])
    image = ImageOps.exif_transpose(Image.open(original)).convert('RGB')
    width, height = image.size
    if a.face_boxes:
        box = boxes[record['id']]
        if 'manualRect' in box:
            crop = box['manualRect']
            method = 'Manual crop from visually inspected original photograph'
        else:
            face = box.get('face')
            if not face:
                raise ValueError('No verified crop: ' + record['id'])
            fw = (face['xmax'] - face['xmin']) * width
            fh = (face['ymax'] - face['ymin']) * height
            cw = min(max(fw * 1.6, fh * 1.05), width, height / 1.25)
            ch = cw * 1.25
            cx = (face['xmin'] + face['xmax']) * width / 2
            cy = (face['ymin'] + face['ymax']) * height / 2 - fh * .15
            x = max(0, min(width - cw, cx - cw / 2))
            y = max(0, min(height - ch, cy - ch / 2))
            crop = [round(x), round(y), round(x + cw), round(y + ch)]
            method = 'Face landmarks locate the crop; original photographic pixels retained'
    else:
        crop = record['crop']
        method = record['cropMethod']
    x0, y0, x1, y1 = crop
    if not (0 <= x0 < x1 <= width and 0 <= y0 < y1 <= height):
        raise ValueError('Crop outside source: ' + record['id'])
    derived = image.crop(crop).resize((320, 400), Image.Resampling.LANCZOS)
    target = destination / (record['id'] + '.webp')
    derived.save(target, 'WEBP', quality=88, method=6)
    output = target.read_bytes()
    result.append({k: v for k, v in record.items() if k not in ['image', 'crop', 'cropMethod'] } | {'crop': crop, 'cropMethod': method, 'image': {'file': target.name, 'bytes': len(output), 'sha256': hashlib.sha256(output).hexdigest(), 'width': 320, 'height': 400}})
manifest.write_text(json.dumps({'version': 1, 'scope': 'Licensed photographic identification portraits; not 3D player scans or complete likeness coverage', 'adaptation': 'Cropped and resized photographs. No generated faces. Each adaptation retains its source licence.', 'players': result}, ensure_ascii=False, indent=2) + '\n')
credits = '# Real-player portrait credits\n\nThese photographs identify the pictured players. They do not establish authentic 3D player models or complete player coverage. Each photograph is cropped and resized to 320 × 400 pixels, without generated or replaced facial features. Derived photographs retain their respective source licences. Older photographs retain the date of the original recording; portraits are not a claim about today’s appearance or jersey.\n\n'
for r in result:
    s = r['source']
    credits += f'## {r["name"]}\n\nPhotograph: {s["author"]}. [{s["license"]}]({s["licenseUrl"]}). [Source file]({s["page"]}); [pinned declaration](https://commons.wikimedia.org/w/index.php?oldid={s["revision"]}). Date: {s["date"] or "see source file"}.\n\nAdaptation: crop {r["crop"]} from the original {s["width"]} × {s["height"]} photograph, resized to 320 × 400 WebP. Original SHA-256: `{s["originalSha256"]}`. Derived SHA-256: `{r["image"]["sha256"]}`.\n\n'
(ROOT / 'public/licenses/player-portraits.md').write_text(credits)
print(json.dumps({'players': len(result), 'derivedBytes': sum(r['image']['bytes'] for r in result)}))
