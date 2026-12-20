// Adapted from Stadium Seat Explorer, MIT, commit 24ef369da726b948f7b523b0eb68028408109225.
// Copyright (c) 2026 Stadium Seat Explorer contributors.
// Full licence: /licenses/stadium-seat-explorer-MIT.txt.
import { buildBernabeu } from "./bernabeu.js";
import { BERNABEU_SECTIONS, getBernabeuPosition } from "./bernabeu-data.js";
import { buildOldTrafford } from "./old-trafford.js";
import {
  OLD_TRAFFORD_SECTIONS,
  getOldTraffordPosition,
} from "./old-trafford-data.js";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildAllianz } from "./allianz-source.js";
import { ALLIANZ_SECTIONS, getAllianzPosition } from "./allianz-data.js";
import {
  venueSupporterPositions,
  hasAllianzHomeVenue,
} from "./venue-layout.js";
const UP = new THREE.Vector3(0, 1, 0);
const vec = (a) => new THREE.Vector3(...a);
const random = (n) => {
  const a = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return a - Math.floor(a);
};
function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.82,
    metalness: 0,
    ...options,
  });
}
function box(group, size, position, mat, rotation = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
function beam(group, a, b, radius, mat, segments = 7) {
  const direction = vec(b).sub(vec(a));
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), segments),
    mat,
  );
  mesh.position.copy(vec(a).add(vec(b)).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(UP, direction.normalize());
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}
function canvasTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
function labelTexture(
  text,
  { color = "#fff", background = "#9f1020", width = 1024, height = 128 } = {},
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.floor(height * 0.58)}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2, width * 0.91);
  return canvasTexture(canvas);
}
function surfaceLabel(
  group,
  text,
  width,
  height,
  position,
  rotation,
  options = {},
) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: labelTexture(text, options),
      roughness: 0.65,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(options.emissive || "#180204"),
      emissiveIntensity: 0.2,
    }),
  );
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  group.add(mesh);
  return mesh;
}
function disposeGroup(group) {
  if (!group) return;
  const materials = new Set(),
    geometries = new Set(),
    textures = new Set();
  group.traverse((child) => {
    if (child.geometry) geometries.add(child.geometry);
    for (const mat of Array.isArray(child.material)
      ? child.material
      : child.material
        ? [child.material]
        : []) {
      materials.add(mat);
      for (const value of Object.values(mat))
        if (value?.isTexture) textures.add(value);
    }
  });
  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
}

function batchStaticGeometry(group) {
  group.updateMatrixWorld(true);
  const batches = new Map();
  group.traverse((mesh) => {
    if (
      !mesh.isMesh ||
      mesh.isInstancedMesh ||
      Array.isArray(mesh.material) ||
      mesh.material.transparent ||
      mesh.userData.floodlight ||
      mesh.userData.overviewRoof
    )
      return;
    // Procedural surfaces and loaded primitives can have different attribute
    // layouts even when their material is shared. Never merge incompatible UVs.
    const schema = Object.keys(mesh.geometry.attributes)
      .sort()
      .map((name) => {
        const attribute = mesh.geometry.attributes[name];
        return `${name}:${attribute.itemSize}:${attribute.array.constructor.name}:${attribute.normalized}`;
      })
      .join("|");
    const key = `${mesh.material.uuid}:${mesh.castShadow}:${mesh.receiveShadow}:${schema}`;
    const batch = batches.get(key) || {
      meshes: [],
      material: mesh.material,
      cast: mesh.castShadow,
      receive: mesh.receiveShadow,
    };
    batch.meshes.push(mesh);
    batches.set(key, batch);
  });
  for (const batch of batches.values()) {
    if (batch.meshes.length < 3) continue;
    const mixedIndices =
      batch.meshes.some((mesh) => mesh.geometry.index) &&
      batch.meshes.some((mesh) => !mesh.geometry.index);
    const copies = batch.meshes.map((mesh) => {
      const geometry =
        mixedIndices && mesh.geometry.index
          ? mesh.geometry.toNonIndexed()
          : mesh.geometry.clone();
      return geometry.applyMatrix4(mesh.matrixWorld);
    });
    const geometry = mergeGeometries(copies);
    copies.forEach((copy) => copy.dispose());
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, batch.material);
    mesh.castShadow = batch.cast;
    mesh.receiveShadow = batch.receive;
    const originals = new Set();
    for (const source of batch.meshes) {
      source.parent.remove(source);
      originals.add(source.geometry);
    }
    originals.forEach((original) => original.dispose());
    group.add(mesh);
  }
}

function seatLetterCanvas(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 800, 240);
  ctx.fillStyle = "#fff";
  ctx.font = "900 166px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 400, 124, 780);
  return ctx.getImageData(0, 0, 800, 240);
}

function makePalettes() {
  return {
    concrete: material("#98978e"),
    concreteDark: material("#696d70"),
    track: material("#394043"),
    exterior: material("#717d71"),
    rail: material("#919d9f", { roughness: 0.45, metalness: 0.7 }),
    roof: material("#b7c2c2", {
      metalness: 0.4,
      roughness: 0.64,
      side: THREE.DoubleSide,
    }),
    roofEdge: material("#56646b", { metalness: 0.55, roughness: 0.6 }),
    red: material("#ffffff", { roughness: 0.51, metalness: 0.05 }),
    white: material("#ededdd", { roughness: 0.55 }),
    glass: material("#c1dbe8", {
      roughness: 0.13,
      metalness: 0.05,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    black: material("#22292d"),
    brick: material("#81372d"),
    yellow: material("#dca33a"),
  };
}

function chairGeometry() {
  const seat = new THREE.PlaneGeometry(0.43, 0.42);
  seat.rotateX(-Math.PI / 2);
  seat.translate(0, 0.43, 0.025);
  const back = new THREE.PlaneGeometry(0.43, 0.43);
  back.rotateX(-0.12);
  back.translate(0, 0.71, -0.18);
  const combined = mergeGeometries([seat, back]);
  seat.dispose();
  back.dispose();
  return combined;
}
function homeVenue(selection) {
  if (hasAllianzHomeVenue(selection))
    return {
      id: "allianz-arena",
      name: "Allianz Arena",
      sections: ALLIANZ_SECTIONS,
      position: getAllianzPosition,
      build: buildAllianz,
      tiers: 3,
      manifest: "/football/allianz-venue-source.json",
    };
  if (selection?.ucl?.round === "final") return null;
  const league = selection?.competition?.id;
  if (
    selection?.home?.id === "360" &&
    ["eng.1", "uefa.champions"].includes(league)
  )
    return {
      id: "old-trafford",
      name: "Old Trafford",
      sections: OLD_TRAFFORD_SECTIONS,
      position: getOldTraffordPosition,
      build: buildOldTrafford,
      tiers: 3,
    };
  if (
    selection?.home?.id === "86" &&
    ["esp.1", "uefa.champions"].includes(league)
  )
    return {
      id: "bernabeu",
      name: "Santiago Bernabéu",
      sections: BERNABEU_SECTIONS,
      position: getBernabeuPosition,
      build: buildBernabeu,
      tiers: 4,
    };
  return null;
}
export function createHomeVenue(scene, selection) {
  const venue = homeVenue(selection);
  if (!venue) return null;
  const group = new THREE.Group();
  const viewer = {
    sections: venue.sections,
    mats: makePalettes(),
    position: venue.position,
    buildCrowd() {},
  };
  viewer.mats.red.side = THREE.DoubleSide;
  const label = (
    parent,
    text,
    width,
    height,
    position,
    rotation,
    options = {},
  ) =>
    surfaceLabel(
      parent,
      height === 0.65 ? "HEPHZIBAH BEHULAH / ADIGUNFIFA2027" : text,
      width,
      height,
      position,
      rotation,
      height === 0.65
        ? { ...options, background: "#070a12", color: "#d4af37" }
        : options,
    );
  try {
    const data = venue.build(viewer, group, {
      material,
      box,
      beam,
      surfaceLabel: label,
      chairGeometry,
      seatLetterCanvas,
      random,
    });
    batchStaticGeometry(group);
    group.rotation.y = Math.PI / 2;
    group.name = venue.name;
    scene.add(group);
    const supporterPositions = venueSupporterPositions(data.chairRecords);
    const info = {
      id: venue.id,
      name: venue.name,
      status: "ready",
      source: "Stadium Seat Explorer · MIT",
      sourceCommit: "24ef369da726b948f7b523b0eb68028408109225",
      geometry:
        "Venue-specific reconstruction; architectural and seating dimensions estimated",
      estimatedSeatInstances: data.chairRecords.length,
      tiers: venue.tiers,
      pitchMeters: { length: 105, width: 68 },
      sourceManifest: venue.manifest ?? "/licenses/" + venue.id + ".md",
      supporters: supporterPositions.length,
    };
    return {
      supporterPositions,
      diagnostics: () => ({ ...info }),
      dispose() {
        scene.remove(group);
        disposeGroup(group);
      },
    };
  } catch (error) {
    scene.remove(group);
    disposeGroup(group);
    throw error;
  }
}
