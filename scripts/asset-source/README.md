# Reproducible CC0 motion input

`cc0-motion-reference.glb` is the licensed Quaternius derivative from the owner's read-only `AdigunGTA2027/characters/adigun-man-mobile.glb`. SHA256: `97024a94a9a6a3c7d73d65d463d4924561a812ab86cae9b09ee8892b87b8e641`. Only animation transforms and named rig rest poses are used by `attach-football-motion.py`; its street clothing is not copied into the football models. Sources and CC0 attribution are in `public/licenses/football-characters.md`.

To rebuild, obtain the exact free Standard base archive from the creator, verify the archive hash in that attribution, and extract its glTF, buffer, texture and licence files to a temporary source directory. With Blender 4.3 and Python/Pillow installed:

```sh
blender --background --threads 2 --python scripts/build-football-characters.py -- --source /tmp/fifa-character-source --hair '/tmp/fifa-character-source/Universal Base Characters[Standard]/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)' --out /tmp/fifa-football-clothed
python scripts/attach-football-motion.py --models /tmp/fifa-football-clothed --animation scripts/asset-source/cc0-motion-reference.glb --out public/football/characters
```

The generated models and manifest are committed. Browser deployments do not require Blender or external runtime model repositories.
