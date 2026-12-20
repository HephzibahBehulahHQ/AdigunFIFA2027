import * as THREE from "three";
export function createPitchSurface(scene, renderer, initialWeather = "summer") {
  const geometry = new THREE.PlaneGeometry(105, 68, 140, 90).toNonIndexed();
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i += 3) {
    const x =
      (positions.getX(i) + positions.getX(i + 1) + positions.getX(i + 2)) / 3;
    const stripe = Math.min(13, Math.floor((x + 52.5) / 7.5));
    const color = new THREE.Color(stripe % 2 ? "#ffffff" : "#d8e6d1");
    // Continuous colour across shared vertices, with wear in the goal mouths
    // and around the centre spot. Keep the original CC0 texture scale.
    for (let j = 0; j < 3; j++) {
      const u = positions.getX(i + j),
        v = positions.getY(i + j);
      const wear =
        Math.exp(-(((52.5 - Math.abs(u)) / 4) ** 2 + (v / 5) ** 2)) +
        0.4 * Math.exp(-(u * u + v * v) / 18);
      const grain =
        Math.sin(u * 19.74 + v * 73.42) * 0.045 +
        Math.sin(u * 1.35 + v * 0.63) * 0.025 +
        Math.sin(v * 0.3 - u * 0.16) * 0.035;
      color
        .clone()
        .lerp(new THREE.Color("#ffca85"), wear * 0.68)
        .multiplyScalar(1 + grain + 0.24 * wear)
        .toArray(colors, (i + j) * 3);
    }
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.MeshStandardMaterial({
    color: "#91b6b3",
    vertexColors: true,
    roughness: 0.96,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.06;
  mesh.receiveShadow = true;
  mesh.visible = false;
  scene.add(mesh);
  const abort = new AbortController(),
    textures = {},
    bitmaps = [];
  let disposed = false,
    weather = initialWeather;
  const state = {
    status: "loading",
    source: "ambientCG Grass005 · CC0",
    error: null,
  };
  function apply(value) {
    weather = value;
    const nextMap = value === "winter" ? null : textures.color || null;
    if (Boolean(material.map) !== Boolean(nextMap)) material.needsUpdate = true;
    material.map = nextMap;
    material.normalMap = textures.normal || null;
    material.roughnessMap = textures.roughness || null;
    material.color.set(value === "winter" ? "#dbe7eb" : "#91b6b3");
    material.roughness =
      value === "winter" ? 1 : value === "rain" ? 0.62 : 0.96;
    // The source is DirectX tangent-space; Three uses the opposite green axis.
    const strength = value === "winter" ? 0.04 : 0.25;
    material.normalScale.set(strength, -strength);
  }
  async function load() {
    const root = "/football/materials/turf/";
    const response = await fetch(root + "manifest.json", {
      signal: abort.signal,
    });
    if (!response.ok) throw Error("Pitch material manifest unavailable");
    const manifest = await response.json();
    if (
      manifest.version !== 1 ||
      manifest.source?.license !== "CC0-1.0" ||
      manifest.tileMetres !== 1.4
    )
      throw Error("Invalid pitch material source");
    for (const key of ["color", "normal", "roughness"]) {
      const entry = manifest.maps?.[key];
      if (
        !entry ||
        entry.file !== key + ".jpg" ||
        !/^[a-f0-9]{64}$/.test(entry.sha256) ||
        entry.bytes > 6000000
      )
        throw Error("Invalid pitch material entry");
      const response = await fetch(root + entry.file, { signal: abort.signal });
      if (!response.ok) throw Error("Pitch material image unavailable");
      const bytes = await response.arrayBuffer();
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      if (bytes.byteLength !== entry.bytes || hash !== entry.sha256)
        throw Error("Pitch material integrity mismatch");
      const bitmap = await createImageBitmap(
        new Blob([bytes], { type: "image/jpeg" }),
        { imageOrientation: "flipY" },
      );
      if (disposed || bitmap.width !== 2048 || bitmap.height !== 2048) {
        bitmap.close();
        throw Error("Invalid pitch material dimensions");
      }
      bitmaps.push(bitmap);
      const texture = new THREE.Texture(bitmap);
      texture.colorSpace =
        key === "color" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(105 / manifest.tileMetres, 68 / manifest.tileMetres);
      texture.anisotropy = Math.min(
        4,
        renderer.capabilities.getMaxAnisotropy(),
      );
      texture.needsUpdate = true;
      textures[key] = texture;
    }
    if (disposed) return;
    apply(weather);
    material.needsUpdate = true;
    mesh.visible = true;
    state.status = "ready";
  }
  load().catch((error) => {
    if (!disposed) {
      state.status = "error";
      state.error = error.message;
      for (const [key, texture] of Object.entries(textures)) {
        texture.dispose();
        delete textures[key];
      }
      for (const bitmap of bitmaps) bitmap.close();
      bitmaps.length = 0;
    }
  });
  return {
    apply,
    diagnostics: () => ({
      ...state,
      weather,
      visible: mesh.visible,
      maps: Object.keys(textures),
      colorMap: Boolean(material.map),
      normalMap: Boolean(material.normalMap),
      roughnessMap: Boolean(material.roughnessMap),
      normalScale: material.normalScale.toArray(),
      roughness: material.roughness,
      repeat: textures.color?.repeat.toArray() || null,
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      abort.abort();
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      for (const texture of Object.values(textures)) texture.dispose();
      for (const bitmap of bitmaps) bitmap.close();
    },
  };
}
