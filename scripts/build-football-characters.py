"""Blender: original football uniforms on licensed CC0 Quaternius standard bases.
blender --background --python scripts/build-football-characters.py -- --source /tmp/adigun-character-source --hair /tmp/adigun-hair-source --out /tmp/adigun-clothed
"""
import bpy,bmesh,pathlib,argparse,sys,json
p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--hair',required=True);p.add_argument('--out',required=True);args=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
def material(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=.88;return m
reports=[]
for sex,asset,hairstyle in [('Male','football-player','Buzzed')]:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.outliner.orphans_purge(do_recursive=True)
 src=next(pathlib.Path(args.source).rglob('Superhero_'+sex+'_FullBody.gltf'));data=json.loads(src.read_text())
 for image in data.get('images',[]):
  old=image.get('uri','');fixed=old.replace('_png.png','.png')
  if old!=fixed and (src.parent/fixed).exists():image['uri']=fixed
 fixedsrc=src.parent/('adigun-'+sex+'.gltf');fixedsrc.write_text(json.dumps(data));bpy.ops.import_scene.gltf(filepath=str(fixedsrc));rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');body=next(o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.lower().startswith('superhero'))
 # Preserve skin groups, UVs and the armature modifier while deriving garment surfaces.
 masks=[('Football_Jersey',lambda v:.93<v.z<1.57 and abs(v.x)<.49,(1,1,1),.023),('Football_Shorts',lambda v:.58<v.z<.945,(1,1,1),.022),('Football_Socks',lambda v:.115<v.z<.43,(1,1,1),.013),('Football_Boots',lambda v:v.z<.15,(.025,.035,.045),.026)]
 def selection(face,condition,obj):return condition(obj.matrix_world@face.calc_center_median())
 for name,condition,color,offset in masks:
  obj=body.copy();obj.data=body.data.copy();bpy.context.collection.objects.link(obj);obj.name=name;obj.data.materials.clear();obj.data.materials.append(material(name,color));bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if not selection(f,condition,obj)],context='FACES');bm.normal_update()
  for v in bm.verts:v.co+=v.normal*offset
  bm.to_mesh(obj.data);bm.free()
  for f in obj.data.polygons:f.material_index=0;f.use_smooth=True
  if name=='Football_Jersey':
   uv=obj.data.uv_layers.active or obj.data.uv_layers.new(name='Football_Kit_UV')
   for face in obj.data.polygons:
    front=(obj.matrix_world@face.center).y<0
    for li in face.loop_indices:
     v=obj.matrix_world@obj.data.vertices[obj.data.loops[li].vertex_index].co
     u=(v.x+.5)*.5 if front else .5+(.5-v.x)*.5
     uv.data[li].uv=(max(0,min(1,u)),max(0,min(1,(v.z-.93)/.64)))

 # Skin underneath the garments need not be rendered, but leave a narrow overlap at hems.
 bm=bmesh.new();bm.from_mesh(body.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if any(selection(f,c,body) for _,c,_,_ in masks)],context='FACES');bm.to_mesh(body.data);bm.free()
 original=set(bpy.data.objects);hair=pathlib.Path(args.hair)/('Hair_'+hairstyle+'.gltf')
 if hair.exists():
  hd=json.loads(hair.read_text())
  for image in hd.get('images',[]):
   old=image.get('uri','');fixed=old.replace('_png.png','.png')
   if old!=fixed and (hair.parent/fixed).exists():image['uri']=fixed
  fixedhair=hair.parent/('adigun-'+hairstyle+'.gltf');fixedhair.write_text(json.dumps(hd));bpy.ops.import_scene.gltf(filepath=str(fixedhair));added=set(bpy.data.objects)-original
  for o in added:
   if o.type=='MESH' and any(mod.type=='ARMATURE' for mod in o.modifiers):
    world=o.matrix_world.copy();o.parent=rig;o.matrix_world=world
    for mod in o.modifiers:
     if mod.type=='ARMATURE':mod.object=rig
   elif o.type=='ARMATURE':bpy.data.objects.remove(o,do_unlink=True)
 # Importer custom bone shapes are not game geometry.
 for o in list(bpy.context.scene.objects):
  if o.type=='MESH' and not any(m.type=='ARMATURE' for m in o.modifiers):bpy.data.objects.remove(o,do_unlink=True)
 for o in bpy.context.scene.objects:
  if o.type=='MESH':
   for face in o.data.polygons:face.use_smooth=True
 for image in bpy.data.images:
  if image.source=='FILE':
   _=image.pixels[0]
   limit=1024 if 'Dark' in image.name or 'BaseColor' in image.name else 512
   if max(image.size)>limit:image.scale(limit,limit)
   texdir=out/'textures';texdir.mkdir(exist_ok=True);image.filepath_raw=str(texdir/(sex+'-'+image.name.replace('/','_')+'.png'));image.file_format='PNG';image.save();image.pack()
 rig.animation_data_clear();bpy.ops.object.select_all(action='DESELECT')
 for o in bpy.context.scene.objects:
  if o.type in ['MESH','ARMATURE']:o.select_set(True)
 bpy.context.view_layer.objects.active=rig
 dest=out/(asset+'.glb');bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_image_format='AUTO',export_materials='EXPORT',export_extras=False)
 # A separate compact geometry variant keeps the phone renderer bounded.
 for obj in list(bpy.context.scene.objects):
  if obj.type=='MESH':
   bpy.context.view_layer.objects.active=obj;mod=obj.modifiers.new('Adigun_Mobile_LOD','DECIMATE');mod.ratio=.32;mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
 mobile=out/(asset+'-mobile.glb');bpy.ops.export_scene.gltf(filepath=str(mobile),export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_image_format='AUTO',export_materials='EXPORT',export_extras=False)
 reports.append({'asset':asset,'bytes':dest.stat().st_size,'bones':len(rig.data.bones),'meshObjects':[o.name for o in bpy.context.scene.objects if o.type=='MESH']})
(out/'build-report.json').write_text(json.dumps(reports,indent=2)+'\n');print('ADIGUN_REPORT',json.dumps(reports))
