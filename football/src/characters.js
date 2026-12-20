import keepers from "../data/keeper-kits.json" with { type: "json" };
import { garmentUV, legTexture } from "./leg-patterns.js";
import { stride } from "./stride.js";
import { playerHeight, fitPlayerHeight } from "./player-height.js";
import { matchKitPalettes } from "./kit-palettes.js";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
function jerseyTexture(player, team, badge, palette, patterns) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  const shirt =
    palette?.shirt || (player.gk ? "#7f43b0" : team.color || "#167b89");
  c.fillStyle = shirt;
  c.fillRect(0, 0, 512, 512);
  if (palette) {
    c.fillStyle = palette.leftSleeve;
    c.fillRect(0, 0, 60, 512);
    c.fillRect(452, 0, 60, 512);
    c.fillStyle = palette.rightSleeve;
    c.fillRect(196, 0, 60, 512);
    c.fillRect(256, 0, 60, 512);
  }
  if (palette) {
    if (patterns?.body) c.drawImage(patterns.body, 60, 0, 136, 512);
    if (patterns?.leftSleeve) c.drawImage(patterns.leftSleeve, 0, 0, 60, 512);
    if (patterns?.rightSleeve)
      c.drawImage(patterns.rightSleeve, 196, 0, 60, 512);
  }
  c.textAlign = "center";

  const rgb = new THREE.Color(shirt);
  c.fillStyle =
    rgb.r * 0.21 + rgb.g * 0.72 + rgb.b * 0.07 > 0.6 ? "#07131d" : "#ffffff";
  c.shadowColor = "#07131d";
  c.shadowBlur = 3;
  if (badge?.width && badge.height)
    c.drawImage(badge, 151, 123, 42, (42 * badge.height) / badge.width);
  c.font = "bold 24px Arial";
  c.fillText(player.name.split(" ").slice(-1)[0].toUpperCase(), 384, 110, 116);
  c.font = "bold 150px Arial";
  c.fillText(String(player.number), 384, 302, 110);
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
  const outfield = matchKitPalettes(selection);
  const palettes = [
    ...outfield,
    ...outfield.map((strip, i) => {
      const kit = keepers[[selection.home, selection.away][i].id];
      return kit && kit.revision === strip?.source.revision ? kit : null;
    }),
  ];
  const kitIndex = (p) => p.team + (p.gk ? 2 : 0);
  const state = {
    status: "loading",
    loaded: 0,
    model: null,
    error: null,
    likeness:
      "CC0 stock human foundation; individual athlete likenesses are not supplied",
  };
  let disposed = false,
    badgeImages = [],
    patternImages = [];
  const mixers = [],
    bitmaps = new Set();
  async function decodeBitmap(url, external = false) {
    if (!url || typeof createImageBitmap !== "function") return null;
    try {
      const response = await fetch(url, {
        mode: "cors",
        credentials: "omit",
        signal: external ? AbortSignal.timeout(2500) : abort.signal,
      });
      if (!response.ok) return null;
      const bitmap = await createImageBitmap(await response.blob());
      if (disposed) {
        bitmap.close();
        return null;
      }
      bitmaps.add(bitmap);
      return bitmap;
    } catch {
      return null;
    }
  }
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
  const mapped = new WeakSet();
  let legMaps;
  function dressLegs(o, index, team) {
    const palette = palettes[index];
    o.material.map = null;
    delete o.material.userData.base;
    const part = o.material.name === "Football_Shorts" ? "shorts" : "socks";
    const pattern = legMaps[index][part];
    o.material.color.set(
      o.material.name === "Football_Shorts"
        ? palette?.shorts || team.alternateColor || "#102337"
        : palette?.socks || team.color || "#167b89",
    );
    if (pattern) {
      if (!mapped.has(o.geometry)) {
        garmentUV(o.geometry);
        mapped.add(o.geometry);
      }
      o.material.userData.base = o.material.color.getHexString();
      o.material.color.set("#ffffff");
      o.material.map = pattern;
    }

    o.material.needsUpdate = true;
  }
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
    badgeImages = await Promise.all(
      [selection.home, selection.away].map((team) =>
        decodeBitmap(team.crest, true),
      ),
    );
    patternImages = await Promise.all(
      palettes.map(async (_, team) =>
        Object.fromEntries(
          await Promise.all(
            Object.entries(palettes[team]?.patterns || {})
              .filter(([name]) =>
                [
                  "body",
                  "leftSleeve",
                  "rightSleeve",
                  "shorts",
                  "socks",
                ].includes(name),
              )
              .map(async ([name, asset]) => [
                name,
                await decodeBitmap(asset.dataUrl),
              ]),
          ),
        ),
      ),
    );
    if (disposed) return;
    legMaps = patternImages.map((images, team) =>
      Object.fromEntries(
        ["shorts", "socks"].map((part) => [
          part,
          legTexture(part, images[part], palettes[team]?.[part]),
        ]),
      ),
    );
    for (const maps of legMaps)
      for (const map of Object.values(maps))
        if (map) resources.texture.add(map);
    for (let i = 0; i < players.length; i++) {
      const player = players[i],
        model = models[i],
        root = clone(gltf.scene),
        team = [selection.home, selection.away][player.team],
        index = kitIndex(player),
        palette = palettes[index],
        clothes = {};
      // The exported human faces +Z, matching match heading atan2(dx, dz).
      root.rotation.y = 0;
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.frustumCulled = true;
        o.castShadow = true;
        if (o.material.name === "Football_Jersey") {
          o.material = o.material.clone();
          o.material.map = jerseyTexture(
            player,
            team,
            badgeImages[player.team],
            palette,
            patternImages[index],
          );
          o.material.color.set("#ffffff");
          o.material.roughness = 0.94;
        } else if (
          ["Football_Shorts", "Football_Socks"].includes(o.material.name)
        ) {
          o.material = o.material.clone();
          dressLegs(o, index, team);
        }
        if (["Football_Shorts", "Football_Socks"].includes(o.material.name))
          clothes[o.material.name] = o.material;
      });
      const bounds = new THREE.Box3().setFromObject(root);
      const base = {
        height: bounds.max.y - bounds.min.y,
        bottom: bounds.min.y - root.position.y,
        scale: root.scale.clone(),
      };
      const sourcedHeight = playerHeight(selection, player);
      fitPlayerHeight(root, base, sourcedHeight);
      const neutralHeight = new THREE.Box3()
        .setFromObject(root)
        .getSize(new THREE.Vector3()).y;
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
        clothes,
        base,
        sourcedHeight,
        neutralHeight,
        kit: index,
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
      if (key && (key !== r.identity || r.kit !== kitIndex(identity))) {
        r.kit = kitIndex(identity);
        r.sourcedHeight = playerHeight(selection, identity);
        const factor = fitPlayerHeight(r.root, r.base, r.sourcedHeight);
        r.neutralHeight = r.base.height * factor;
        r.root.traverse((o) => {
          if (!o.isMesh) return;
          if (["Football_Shorts", "Football_Socks"].includes(o.material.name))
            dressLegs(
              o,
              r.kit,
              [selection.home, selection.away][identity.team],
            );
          if (o.material.name !== "Football_Jersey") return;
          const old = o.material.map;
          resources.texture.delete(old);
          old.dispose();
          o.material.map = jerseyTexture(
            identity,
            [selection.home, selection.away][identity.team],
            badgeImages[identity.team],
            palettes[kitIndex(identity)],
            patternImages[kitIndex(identity)],
          );
          resources.texture.add(o.material.map);
        });
        r.identity = key;
      }
      if (paused) return;
      const { clip, cycles } = stride(
        speed,
        r.neutralHeight,
        r.current?.getClip().name,
      );
      const action = r.actions[clip];
      if (action && r.current !== action) {
        const previous = r.current;
        const phase =
          previous && previous.getClip().name !== "Idle_Loop"
            ? previous.time / previous.getClip().duration
            : 0;
        previous?.fadeOut(0.18);
        action.reset();
        if (cycles) action.time = phase * action.getClip().duration;
        action.fadeIn(0.18).play();
        r.current = action;
      }
      if (action)
        action.setEffectiveTimeScale(
          cycles ? cycles * action.getClip().duration : 1,
        );
      r.mixer.update(dt);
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
        goalkeeperKits: palettes.slice(2).map((kit, i) =>
          kit
            ? {
                shirt: kit.shirt,
                revision: kit.revision,
                variant: kit.variant,
                loaded: Object.values(patternImages[2 + i] || {}).filter(
                  Boolean,
                ).length,
              }
            : null,
        ),
        kitPalettes: [0, 1].map((team) => {
          const palette = palettes[team];
          return palette
            ? {
                season: palette.season,
                source: palette.source,
                sourceCompetition: palette.sourceCompetition,
                variant: palette.variant,
                patternsLoaded: ["body", "leftSleeve", "rightSleeve"].filter(
                  (key) => patternImages[team]?.[key],
                ).length,
              }
            : null;
        }),
        uniformColors: mixers.map((r) => ({
          shortsPattern: !!r.clothes.Football_Shorts?.map,
          shorts:
            r.clothes.Football_Shorts?.userData.base ??
            r.clothes.Football_Shorts?.color.getHexString(),
          socksPattern: !!r.clothes.Football_Socks?.map,
          socks:
            r.clothes.Football_Socks?.userData.base ??
            r.clothes.Football_Socks?.color.getHexString(),
        })),
        bones,
        skinnedMeshes,
        independentSkeletons: new Set(roots).size,
        visibleActors: mixers.filter(
          (r) => r.root.visible && r.root.parent?.visible,
        ).length,
        playerHeights: mixers.map((r) => ({
          sourceMetres: r.sourcedHeight,
          neutralMetres: r.neutralHeight,
          scale: r.root.scale.y / r.base.scale.y,
        })),
        keeperSlots: mixers.flatMap((r, i) => (r.kit >= 2 ? [i] : [])),
        jerseyIdentities: mixers.map((r) => r.identity),
        strideCycles: mixers.map(({ current }) =>
          current && current.getClip().name !== "Idle_Loop"
            ? current.getEffectiveTimeScale() / current.getClip().duration
            : 0,
        ),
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
      for (const bitmap of bitmaps) bitmap.close();
      for (const set of Object.values(resources))
        for (const resource of set) resource.dispose();
    },
  };
}
