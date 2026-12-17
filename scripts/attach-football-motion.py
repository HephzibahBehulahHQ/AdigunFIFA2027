"""Attach selected CC0 animation rotations to exported clothes rigs without root-motion travel."""
import argparse,json,struct,pathlib,math,hashlib,io
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--models',required=True);p.add_argument('--animation',required=True);p.add_argument('--out',required=True);a=p.parse_args();out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
def read(path):
 raw=pathlib.Path(path).read_bytes();assert raw[:4]==b'glTF';size,tag=struct.unpack_from('<I4s',raw,12);assert tag==b'JSON';data=json.loads(raw[20:20+size]);offset=20+size;size,tag=struct.unpack_from('<I4s',raw,offset);assert tag==b'BIN\0';return data,bytearray(raw[offset+8:offset+8+size])
def values(data,blob,index):
 ac=data['accessors'][index];view=data['bufferViews'][ac['bufferView']];assert ac['componentType']==5126;dim={'SCALAR':1,'VEC3':3,'VEC4':4}[ac['type']];start=view.get('byteOffset',0)+ac.get('byteOffset',0);stride=view.get('byteStride',dim*4);return [struct.unpack_from('<'+'f'*dim,blob,start+i*stride) for i in range(ac['count'])]
def mul(q,r):
 x,y,z,w=q;X,Y,Z,W=r;return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z]
def inv(q):return [-q[0],-q[1],-q[2],q[3]]
def optimise_images(data,blob,compact=False):
 replacements={}
 for image in data.get('images',[]):
  idx=image['bufferView'];view=data['bufferViews'][idx];raw=blob[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']];im=Image.open(io.BytesIO(raw));name=image.get('name','');body='Superhero' in name and ('Dark' in name or 'BaseColor' in name);limit=(512 if body else 128) if compact else (1024 if body else 256);im.thumbnail((limit,limit),Image.Resampling.LANCZOS);stream=io.BytesIO()
  if body:im.convert('RGB').save(stream,format='JPEG',quality=90,optimize=True);image['mimeType']='image/jpeg'
  else:im.save(stream,format='PNG',optimize=True);image['mimeType']='image/png'
  replacements[idx]=stream.getvalue()
 result=bytearray();dedup={}
 for idx,view in enumerate(data['bufferViews']):
  raw=replacements.get(idx,blob[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]);key=(hashlib.sha256(raw).digest(),view.get('byteStride'))
  if key in dedup:start=dedup[key]
  else:
   while len(result)%4:result.append(0)
   start=len(result);result.extend(raw);dedup[key]=start
  view['byteOffset']=start;view['byteLength']=len(raw)
 # Share identical image sources as well as binary bytes.
 image_map={};canonical={};images=[]
 for i,image in enumerate(data.get('images',[])):
  view=data['bufferViews'][image['bufferView']];key=(view['byteOffset'],view['byteLength'],image['mimeType'])
  if key not in canonical:canonical[key]=len(images);images.append(image)
  image_map[i]=canonical[key]
 for texture in data.get('textures',[]):texture['source']=image_map[texture['source']]
 data['images']=images;return result

source,sourcebin=read(a.animation);clips=['Idle_Loop','Walk_Loop','Jog_Fwd_Loop'];reports=[]
for model in ['football-player','football-player-mobile']:
 data,blob=read(pathlib.Path(a.models)/(model+'.glb'));blob=optimise_images(data,blob,model.endswith('-mobile'));names={n.get('name'):i for i,n in enumerate(data['nodes'])};rest={n.get('name'):n for n in data['nodes']};data['animations']=[];input_cache={};metadata=[]
 for material in data.get('materials',[]):
  if 'MI_Hair' in material.get('name',''):material['pbrMetallicRoughness']['baseColorFactor']=[.06,.035,.02,1]
 def append(vals,kind):
  while len(blob)%4:blob.append(0)
  start=len(blob);dim={'SCALAR':1,'VEC3':3,'VEC4':4}[kind]
  for v in vals:blob.extend(struct.pack('<'+'f'*dim,*v))
  view=len(data['bufferViews']);data['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':len(blob)-start});index=len(data['accessors']);ac={'bufferView':view,'componentType':5126,'count':len(vals),'type':kind}
  if kind=='SCALAR':ac.update(min=[min(v[0] for v in vals)],max=[max(v[0] for v in vals)])
  data['accessors'].append(ac);return index
 for name in clips:
  clip=next(c for c in source['animations'] if c['name']==name);anim={'name':name,'channels':[],'samplers':[]};duration=0
  for ch in clip['channels']:
   sn=source['nodes'][ch['target']['node']];bone=sn.get('name');path=ch['target']['path']
   if path!='rotation' and not(path=='translation' and bone=='pelvis'):continue
   if bone not in names:raise ValueError('Missing target bone '+str(bone))
   sampler=clip['samplers'][ch['sampler']];assert sampler.get('interpolation','LINEAR') in ['LINEAR','STEP'];times=values(source,sourcebin,sampler['input']);duration=max(duration,times[-1][0])
   if sampler['input'] not in input_cache:input_cache[sampler['input']]=append(times,'SCALAR')
   vals=values(source,sourcebin,sampler['output'])
   if path=='rotation':
    correction=mul(rest[bone].get('rotation',[0,0,0,1]),inv(sn.get('rotation',[0,0,0,1])));vals=[mul(correction,v) for v in vals];vals=[[n/math.sqrt(sum(vv*vv for vv in v)) for n in v] for v in vals];kind='VEC4'
   else:
    src=sn.get('translation',[0,0,0]);dst=rest[bone].get('translation',[0,0,0]);ratio=dst[1]/src[1] if abs(src[1])>.1 else 1;vals=[[dst[j]+(v[j]-src[j])*ratio for j in range(3)] for v in vals];kind='VEC3'
   idx=len(anim['samplers']);anim['samplers'].append({'input':input_cache[sampler['input']],'output':append(vals,kind),'interpolation':sampler.get('interpolation','LINEAR')});anim['channels'].append({'sampler':idx,'target':{'node':names[bone],'path':path}})
  data['animations'].append(anim);metadata.append({'name':name,'duration':round(duration,4),'tracks':len(anim['channels'])})
 data['buffers'][0]['byteLength']=len(blob);j=json.dumps(data,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4);raw=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob;dest=out/(model+'.glb');dest.write_bytes(raw)
 tris=sum(data['accessors'][pr['indices']]['count']//3 for m in data['meshes'] for pr in m['primitives']);reports.append({'file':dest.name,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'triangles':tris,'joints':len(data['skins'][0]['joints']),'clips':metadata});print(model,len(raw),tris,metadata)
manifest={'schemaVersion':1,'models':reports,'source':{'creator':'Quaternius','characterPack':'Universal Base Characters Standard FREE','characterArchiveSHA256':'fdbf1804c90dfc1ea03e992bff7da2dfd1a79318e13270a660180f9308455f40','animationPack':'Universal Animation Library Standard FREE','animationArchiveSHA256':'cc73fc4e495b82958207316596317a3f40b9fa38065bde1027937452da537724','license':'CC0-1.0'},'changes':['Original football jersey, shorts, socks and boots derived from skinned surfaces','Hidden skin removed, texture sizes reduced, source image URI errors corrected','Three licensed locomotion clips retargeted to each rig; world translation remains game-controlled'],'likeness':'CC0 stock human foundation; not individual athlete likenesses','voice':'No new voice recordings in this model release'}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
