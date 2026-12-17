import * as THREE from "three";
import { matchWeather } from "./weather.js";
export function createWeatherScene(scene, sun, pitchMaterials) {
  const count = 900,
    positions = new Float32Array(count * 6),
    geometry = new THREE.BufferGeometry();
  for (let i = 0; i < count; i++) {
    positions[i * 6] = Math.random() * 120 - 60;
    positions[i * 6 + 1] = Math.random() * 30 + 1;
    positions[i * 6 + 2] = Math.random() * 80 - 40;
  }
  const attribute = new THREE.BufferAttribute(positions, 3);
  geometry.setAttribute("position", attribute);
  const material = new THREE.LineBasicMaterial({
      color: "#d8edf8",
      transparent: true,
      opacity: 0.65,
    }),
    particles = new THREE.LineSegments(geometry, material);
  particles.frustumCulled = false;
  scene.add(particles);
  let weather = "summer",
    theme = "dark",
    ticks = 0;
  const originals = pitchMaterials.map((m) => ({
    material: m,
    color: m.color.clone(),
    roughness: m.roughness,
  }));
  function apply(value, nextTheme = theme) {
    weather = matchWeather(value);
    theme = nextTheme;
    particles.visible = weather !== "summer";
    material.opacity = weather === "winter" ? 0.85 : 0.55;
    const daylight = theme !== "dark",
      background = daylight
        ? weather === "rain"
          ? "#72828c"
          : weather === "winter"
            ? "#b0c1ce"
            : "#b5d7eb"
        : "#070d1d";
    scene.background.set(background);
    scene.fog.color.set(background);
    scene.fog.near = weather === "summer" ? 105 : 70;
    scene.fog.far = weather === "winter" ? 180 : 260;
    sun.color.set(weather === "summer" ? "#fff0d6" : "#d9e8f4");
    sun.intensity = daylight ? (weather === "summer" ? 2.7 : 1.4) : 2.7;
    for (const original of originals) {
      original.material.color.copy(original.color);
      if (weather === "winter")
        original.material.color.lerp(new THREE.Color("#dce4e5"), 0.35);
      if (weather === "rain") original.material.color.multiplyScalar(0.82);
      original.material.roughness =
        weather === "rain" ? 0.35 : original.roughness;
    }
    update(0);
  }
  function update(dt) {
    if (!particles.visible) return;
    const speed = weather === "rain" ? 24 : 3.2;
    for (let i = 0; i < count; i++) {
      const offset = i * 6;
      positions[offset + 1] -= dt * speed;
      if (positions[offset + 1] < 0) positions[offset + 1] = 30;
      positions[offset + 3] =
        positions[offset] + (weather === "rain" ? 0.14 : 0.03);
      positions[offset + 4] =
        positions[offset + 1] + (weather === "rain" ? 0.9 : 0.06);
      positions[offset + 5] = positions[offset + 2];
    }
    attribute.needsUpdate = true;
    if (dt) ticks++;
  }
  return {
    apply,
    update,
    diagnostics: () => ({
      weather,
      precipitationVisible: particles.visible,
      particles: particles.visible ? count : 0,
      ticks,
    }),
    dispose() {
      particles.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
