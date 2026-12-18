"""Run in Blender: --background --python scripts/build-supporter-atlas.py -- --source-root DIR.
Builds directional supporter sprites from pinned MIT Rocketbox avatars, never athlete identities.
"""
import argparse,json,math,hashlib,sys,shutil
from pathlib import Path
import bpy
from mathutils import Vector,Matrix
from PIL import Image
args=argparse.ArgumentParser();args.add_argument('--source-root',required=True);args.add_argument('--output',default='public/football/supporters');args.add_argument('--limit',type=int,default=32);opts=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
source=Path(opts.source_root);out=Path(opts.output);out.mkdir(parents=True,exist_ok=True);work=out/'render-work';work.mkdir(exist_ok=True)
provenance=json.loads((source/'source.json').read_text());models=['Male_Adult_01','Male_Adult_02','Female_Adult_01','Female_Adult_02'];frames=[]
def bounds(meshes):
 dg=bpy.context.evaluated_depsgraph_get();points=[]
 for ob in meshes:
  ev=ob.evaluated_get(dg);points.extend(ev.matrix_world@v.co for v in ev.data.vertices)
 return Vector(tuple(min(p[k] for p in points) for k in range(3))),Vector(tuple(max(p[k] for p in points) for k in range(3)))
def direction(arm,name,world):
 bpy.context.view_layer.update();bone=arm.pose.bones.get(name)
 if not bone:return
 desired=arm.matrix_world.to_3x3().inverted()@Vector(world);child_name=name.replace('UpperArm','Forearm') if 'UpperArm' in name else name.replace('Forearm','Hand');child=arm.pose.bones.get(child_name);current=(child.head if child else bone.tail)-bone.head;q=current.rotation_difference(desired);matrix=bone.matrix.copy();position=matrix.translation.copy();matrix.translation=(0,0,0);matrix=q.to_matrix().to_4x4()@matrix;matrix.translation=position;bone.matrix=matrix;bpy.context.view_layer.update()
for actor,name in enumerate(models):
 bpy.ops.wm.read_factory_settings(use_empty=True);folder=source/'Assets/Avatars/Adults'/name;bpy.ops.import_scene.fbx(filepath=str(folder/'Export'/(name+'.fbx')));bpy.context.view_layer.update();meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
 for material in bpy.data.materials:
  key=next((t for t in ['body','head','opacity'] if t in material.name.lower()),None)
  if key is None:raise RuntimeError('Unrecognized source material: '+material.name)
  candidates=list((folder/'Textures').glob('*_'+key+'_color.tga'))
  if len(candidates)!=1:raise RuntimeError('Missing exact source texture: '+key)
  material.use_nodes=True;nodes=material.node_tree.nodes;nodes.clear();output=nodes.new('ShaderNodeOutputMaterial');bs=nodes.new('ShaderNodeBsdfPrincipled');bs.inputs['Roughness'].default_value=.9;bs.inputs['Specular IOR Level'].default_value=.1;tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(candidates[0]),check_existing=True);material.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color']);material.node_tree.links.new(bs.outputs['BSDF'],output.inputs['Surface'])
  if key=='opacity':material.surface_render_method='DITHERED';material.node_tree.links.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
 low,high=bounds(meshes);factor=1.75/(high.z-low.z)
 for ob in [o for o in bpy.context.scene.objects if o.parent is None]:ob.scale*=factor;ob.location*=factor;ob.location.z-=low.z*factor
 bpy.context.view_layer.update();rest={b.name:b.matrix_basis.copy() for b in arm.pose.bones};scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE_NEXT';scene.eevee.taa_render_samples=24;scene.render.resolution_x=256;scene.render.resolution_y=512;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True;scene.view_settings.view_transform='Standard'
 world=bpy.data.worlds.new('Neutral asset lighting');world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(1,1,1,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.65;scene.world=world
 for position,energy in [((-3,-4,5),350),((3,2,4),230)]:
  bpy.ops.object.light_add(type='AREA',location=position);light=bpy.context.object;light.data.energy=energy;light.data.size=5;light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add();camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=2.6;scene.camera=camera
 for pose in range(2):
  for bone in arm.pose.bones:bone.matrix_basis=rest[bone.name]
  bpy.context.view_layer.update()
  for side in ['L','R']:
   sign=1 if (arm.matrix_world@arm.pose.bones['Bip01 '+side+' UpperArm'].head).x>0 else -1
   direction(arm,'Bip01 '+side+' UpperArm',(sign*(.45 if pose else .12),0,1 if pose else -1));direction(arm,'Bip01 '+side+' Forearm',(sign*.12,-.1,1 if pose else -1))
  for view in range(4):
   index=actor*8+pose*4+view
   if index>=opts.limit:continue
   angle=view*math.pi/2;camera.location=(4*math.sin(angle),-4*math.cos(angle),1.25);camera.rotation_euler=(Vector((0,0,1.25))-camera.location).to_track_quat('-Z','Y').to_euler();path=work/f'{index:02}.png';scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);frames.append({'index':index,'actor':name,'pose':'cheer' if pose else 'idle','viewDegrees':view*90});print('SUPPORTER_FRAME',index,name,pose,view,flush=True)
 if opts.limit<=len(frames):break
if opts.limit==32:
 atlas=Image.new('RGBA',(2048,2048),(0,0,0,0))
 for frame in frames:atlas.paste(Image.open(work/f"{frame['index']:02}.png"),(frame['index']%8*256,frame['index']//8*512))
 target=out/'supporters.png';atlas.save(target,optimize=True);data=target.read_bytes();manifest={'schemaVersion':1,'method':'Directional images rendered from licensed rigged human models; not athlete likenesses or attendance records.','sourceRepo':provenance['repo'],'sourceCommit':provenance['sourceCommit'],'license':'MIT','sourceFiles':provenance['files'],'actorCount':4,'poses':['idle','cheer'],'viewCount':4,'columns':8,'rows':4,'cellWidth':256,'cellHeight':512,'frameWidthMeters':1.3,'frameHeightMeters':2.6,'frameBottomMeters':-.05,'frames':frames,'atlas':{'file':'supporters.png','width':2048,'height':2048,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}};(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');shutil.rmtree(work);print('SUPPORTER_ATLAS',len(data),flush=True)
