import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
function jerseyTexture(player, team, badge) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  c.fillStyle = team.color || "#167b89";
  c.fillRect(0, 0, 512, 512);
  c.textAlign = "center";
  c.fillStyle = "#fff";
  c.shadowColor = "#07131d";
  c.shadowBlur = 3;
  c.font = "bold 23px Arial";
  c.fillText(
    (team.short || team.name).slice(0, 16).toUpperCase(),
    128,
    96,
    224,
  );
  if (badge?.complete && badge.naturalWidth)
    c.drawImage(
      badge,
      77,
      123,
      102,
      (102 * badge.naturalHeight) / badge.naturalWidth,
    );
  c.font = "bold 16px Arial";
  c.fillText("ADIGUNFIFA2027", 128, 248, 226);
  c.font = "bold 24px Arial";
  c.fillText(player.name.split(" ").slice(-1)[0].toUpperCase(), 384, 110, 226);
  c.font = "bold 150px Arial";
  c.fillText(String(player.number), 384, 302, 224);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  return texture;
}
export function createFootballCharacters(
  models,
  players,
  selection,
  options = {},
) {
  const state = {
    status: "loading",
    loaded: 0,
    model: null,
    error: null,
    likeness:
      "CC0 stock human foundation; individual athlete likenesses are not supplied",
  };
  let disposed = false,
    badgeImage = null;
  const mixers = [];
  const abort = new AbortController();
  const resources = {
    geometry: new Set(),
    material: new Set(),
    texture: new Set(),
  };
  const remember = (root) =>
    root.traverse((o) => {
      if (!o.isMesh) return;
      resources.geometry.add(o.geometry);
      for (const material of Array.isArray(o.material)
        ? o.material
        : [o.material]) {
        resources.material.add(material);
        for (const v of Object.values(material))
          if (v?.isTexture) resources.texture.add(v);
      }
    });
  async function load() {
    const response = await fetch("/football/characters/manifest.json", {
      signal: abort.signal,
    });
    if (!response.ok) throw Error("Football character manifest is unavailable");
    const manifest = await response.json(),
      compact =
        options.compact ||
        matchMedia("(pointer:coarse)").matches ||
        matchMedia("(max-width:700px)").matches;
    const file = compact ? "football-player-mobile.glb" : "football-player.glb";
    const entry = manifest.models?.find((m) => m.file === file);
    if (
      manifest.source?.license !== "CC0-1.0" ||
      !entry ||
      !/^[a-f0-9]{64}$/.test(entry.sha256) ||
      entry.bytes > 20000000
    )
      throw Error("Invalid football character manifest");
    const modelResponse = await fetch("/football/characters/" + file, {
      signal: abort.signal,
    });
    if (!modelResponse.ok)
      throw Error("Football character model is unavailable");
    const buffer = await modelResponse.arrayBuffer();
    if (buffer.byteLength !== entry.bytes)
      throw Error("Football character byte count differs from the manifest");
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
      (v) => v.toString(16).padStart(2, "0"),
    ).join("");
    if (hash !== entry.sha256)
      throw Error("Football character integrity check failed");
    const view = new DataView(buffer);
    if (
      view.getUint32(0, true) !== 0x46546c67 ||
      view.getUint32(4, true) !== 2 ||
      view.getUint32(8, true) !== buffer.byteLength
    )
      throw Error("Invalid football GLB header");
    const json = JSON.parse(
      new TextDecoder().decode(
        new Uint8Array(buffer, 20, view.getUint32(12, true)),
      ),
    );
    if ([...(json.images || []), ...(json.buffers || [])].some((r) => r.uri))
      throw Error("Football GLB must contain its own buffers and textures");
    const gltf = await new GLTFLoader().parseAsync(
      buffer,
      location.origin + "/football/characters/",
    );
    remember(gltf.scene);
    if (disposed) return;
    const badge = new Image();
    badge.src = "/brand/hephzibah-behulah-banner.jpg";
    await badge.decode().catch(() => {});
    badgeImage = badge;
    if (disposed) return;
    for (let i = 0; i < players.length; i++) {
      const player = players[i],
        model = models[i],
        root = clone(gltf.scene),
        team = [selection.home, selection.away][player.team];
      // The exported human faces +Z, matching match heading atan2(dx, dz).
      root.rotation.y = 0;
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.frustumCulled = true;
        o.castShadow = true;
        if (o.material.name === "Football_Jersey") {
          o.material = o.material.clone();
          o.material.map = jerseyTexture(player, team, badge);
          o.material.color.set(player.gk ? "#7f43b0" : "#ffffff");
          o.material.roughness = 0.94;
        } else if (
          ["Football_Shorts", "Football_Socks"].includes(o.material.name)
        ) {
          o.material = o.material.clone();
          o.material.color.set(
            o.material.name === "Football_Shorts"
              ? team.alternateColor || "#102337"
              : team.color || "#167b89",
          );
        }
      });
      const bounds = new THREE.Box3().setFromObject(root);
      root.position.y -= bounds.min.y;
      const actorBounds = new THREE.Box3()
        .setFromObject(root)
        .expandByScalar(0.8);
      root.traverse((o) => {
        if (o.isSkinnedMesh)
          o.boundingSphere = actorBounds
            .clone()
            .applyMatrix4(o.matrixWorld.clone().invert())
            .getBoundingSphere(new THREE.Sphere());
      });
      const mixer = new THREE.AnimationMixer(root),
        actions = Object.fromEntries(
          gltf.animations.map((c) => [c.name, mixer.clipAction(c)]),
        );
      for (const child of model.g.children)
        if (!child.isSprite) child.visible = false;
      model.g.add(root);
      model.rig = {
        root,
        mixer,
        actions,
        current: null,
        identity: JSON.stringify([
          player.externalId,
          player.name,
          player.number,
        ]),
      };
      mixers.push(model.rig);
      remember(root);
      state.loaded++;
    }
    state.model = file;
    state.status = "ready";
  }
  load().catch((error) => {
    if (!disposed) {
      state.error = error.message;
      state.status = "error";
    }
  });
  return {
    state,
    update(model, speed, dt, paused, identity) {
      const r = model.rig;
      if (!r) return;
      const key =
        identity &&
        JSON.stringify([identity.externalId, identity.name, identity.number]);
      if (key && key !== r.identity) {
        r.root.traverse((o) => {
          if (!o.isMesh || o.material.name !== "Football_Jersey") return;
          const old = o.material.map;
          resources.texture.delete(old);
          old.dispose();
          o.material.map = jerseyTexture(
            identity,
            [selection.home, selection.away][identity.team],
            badgeImage,
          );
          resources.texture.add(o.material.map);
        });
        r.identity = key;
      }
      const name =
          speed > 0.1
            ? speed > 3
              ? "Jog_Fwd_Loop"
              : "Walk_Loop"
            : "Idle_Loop",
        action = r.actions[name];
      if (action && r.current !== action) {
        r.current?.fadeOut(0.18);
        action.reset().fadeIn(0.18).play();
        r.current = action;
      }
      if (!paused) r.mixer.update(dt);
    },
    diagnostics() {
      const roots = [];
      let bones = 0,
        skinnedMeshes = 0;
      for (const r of mixers) {
        let first = null;
        r.root.traverse((o) => {
          if (o.isBone) bones++;
          if (o.isSkinnedMesh) {
            skinnedMeshes++;
            first ||= o.skeleton.bones[0];
          }
        });
        if (first) roots.push(first);
      }
      const thigh = mixers[0]?.root.getObjectByName("thigh_l");
      return {
        ...state,
        bones,
        skinnedMeshes,
        independentSkeletons: new Set(roots).size,
        visibleActors: mixers.filter(
          (r) => r.root.visible && r.root.parent?.visible,
        ).length,
        jerseyIdentities: mixers.map((r) => r.identity),
        facing: mixers.map((r) => {
          r.root.updateWorldMatrix(true, false);
          const forward = new THREE.Vector3(0, 0, 1).transformDirection(
            r.root.matrixWorld,
          );
          return { x: forward.x, z: forward.z };
        }),
        animationTime: mixers[0]?.mixer.time || 0,
        thigh: thigh?.quaternion.toArray() || null,
      };
    },
    dispose() {
      disposed = true;
      abort.abort();
      for (const r of mixers) {
        r.mixer.stopAllAction();
        r.mixer.uncacheRoot(r.root);
        r.root.removeFromParent();
      }
      for (const set of Object.values(resources))
        for (const resource of set) resource.dispose();
    },
  };
}
