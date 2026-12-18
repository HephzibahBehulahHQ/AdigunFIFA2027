import * as THREE from "three";
import {
  supporterPositions,
  validateSupporterManifest,
} from "./supporter-layout.js";

export function createHumanSupporters(scene, fallback, venuePositions) {
  const abort = new AbortController();
  const state = {
    status: "loading",
    count: 0,
    actors: 0,
    poses: 0,
    views: 0,
    source: "Microsoft Rocketbox · MIT",
    method: "Directional images rendered from rigged human avatars",
    error: null,
    goalReactions: 0,
  };
  const uniforms = {
    supporterTime: { value: 0 },
    supporterCheer: { value: 0 },
    supporterWeather: { value: 0.7 },
  };
  let mesh,
    geometry,
    material,
    texture,
    bitmap,
    disposed = false;
  function cleanup() {
    if (mesh) scene.remove(mesh);
    geometry?.dispose();
    material?.dispose();
    texture?.dispose();
    bitmap?.close();
    mesh = geometry = material = texture = bitmap = null;
  }
  async function load() {
    const response = await fetch("/football/supporters/manifest.json", {
      signal: abort.signal,
    });
    if (!response.ok) throw Error("Supporter source manifest unavailable");
    const manifest = validateSupporterManifest(await response.json());
    const image = await fetch("/football/supporters/" + manifest.atlas.file, {
      signal: abort.signal,
    });
    if (!image.ok) throw Error("Supporter imagery unavailable");
    const bytes = await image.arrayBuffer();
    const hash = [
      ...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    ]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    if (
      bytes.byteLength !== manifest.atlas.bytes ||
      hash !== manifest.atlas.sha256
    )
      throw Error("Supporter image integrity mismatch");
    bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }), {
      imageOrientation: "flipY",
    });
    if (disposed) {
      bitmap.close();
      bitmap = null;
      return;
    }
    if (
      bitmap.width !== manifest.atlas.width ||
      bitmap.height !== manifest.atlas.height
    )
      throw Error("Supporter image dimensions mismatch");
    texture = new THREE.Texture(bitmap);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    const positions = venuePositions || supporterPositions();
    geometry = new THREE.PlaneGeometry(1, 1);
    const actors = new Float32Array(positions.length),
      facing = new Float32Array(positions.length),
      phase = new Float32Array(positions.length),
      brightness = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i++) {
      actors[i] = (i * 17 + Math.floor(i / 7)) % 4;
      facing[i] = positions[i].facing;
      phase[i] = ((i * 41) % 997) / 997;
      brightness[i] = 0.72 + ((i * 13) % 29) / 100;
    }
    for (const [name, array] of Object.entries({
      supporterActor: actors,
      supporterFacing: facing,
      supporterPhase: phase,
      supporterBrightness: brightness,
    }))
      geometry.setAttribute(name, new THREE.InstancedBufferAttribute(array, 1));
    material = new THREE.MeshBasicMaterial({
      map: texture,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    material.customProgramCacheKey = () => "adigun-source-supporters-v1";
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>
attribute float supporterActor;
attribute float supporterFacing;
attribute float supporterPhase;
attribute float supporterBrightness;
uniform float supporterTime;
uniform float supporterCheer;
varying float vSupporterBrightness;
`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
vec3 supporterCenter = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
vec3 supporterToCamera = cameraPosition - supporterCenter;
float supporterAngle = atan(supporterToCamera.x, supporterToCamera.z) - supporterFacing;
float supporterView = floor(mod(supporterAngle + 7.0685834706, 6.2831853072) / 1.5707963268);
float supporterPose = supporterCheer > 0.0 && supporterPhase < 0.78 ? 1.0 : 0.0;
float supporterFrame = (supporterActor * 2.0 + supporterPose) * 4.0 + supporterView;
vMapUv = vec2((mod(supporterFrame, 8.0) + uv.x) / 8.0, 1.0 - (floor(supporterFrame / 8.0) + 1.0 - uv.y) / 4.0);
vSupporterBrightness = supporterBrightness;
`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        `
vec3 supporterRight = normalize(vec3(supporterToCamera.z + 0.00001, 0.0, -supporterToCamera.x));
float supporterScale = 0.94 + supporterPhase * 0.1;
float supporterBob = (sin(supporterTime * (supporterPose > 0.5 ? 6.0 : 1.1) + supporterPhase * 6.2831853072) * 0.5 + 0.5) * (supporterPose > 0.5 ? 0.065 : 0.008);
vec3 supporterWorld = supporterCenter + supporterRight * position.x * 1.3 * supporterScale + vec3(0.0, ((position.y + 0.5) * 2.6 - 0.05) * supporterScale + supporterBob, 0.0);
vec4 mvPosition = viewMatrix * vec4(supporterWorld, 1.0);
gl_Position = projectionMatrix * mvPosition;
`,
      );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vSupporterBrightness;\nuniform float supporterWeather;\n",
        )
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb *= vSupporterBrightness * supporterWeather;\n",
        );
    };
    mesh = new THREE.InstancedMesh(geometry, material, positions.length);
    mesh.name = "Licensed human supporters";
    mesh.frustumCulled = false;
    const matrix = new THREE.Matrix4();
    positions.forEach((p, i) => {
      matrix.makeTranslation(p.x, p.y, p.z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    if (fallback) fallback.visible = false;
    Object.assign(state, {
      status: "ready",
      count: positions.length,
      actors: manifest.actorCount,
      poses: manifest.poses.length,
      views: manifest.viewCount,
      sourceCommit: manifest.sourceCommit,
    });
  }
  void load().catch((error) => {
    cleanup();
    if (!disposed) {
      state.status = "error";
      state.error = error.message;
    }
  });
  return {
    update(dt, paused, weather) {
      if (!paused) {
        uniforms.supporterTime.value += dt;
        uniforms.supporterCheer.value = Math.max(
          0,
          uniforms.supporterCheer.value - dt,
        );
      }
      uniforms.supporterWeather.value = weather === "rain" ? 0.6 : 0.7;
    },
    goal() {
      if (disposed) return;
      state.goalReactions++;
      uniforms.supporterCheer.value = 8;
    },
    diagnostics() {
      return {
        ...state,
        visible: !!mesh?.visible,
        fallbackVisible: !!fallback?.visible,
        cheering: uniforms.supporterCheer.value > 0,
        animationTime: uniforms.supporterTime.value,
      };
    },
    dispose() {
      disposed = true;
      abort.abort();
      cleanup();
      if (fallback) fallback.visible = true;
      state.status = "disposed";
    },
  };
}
