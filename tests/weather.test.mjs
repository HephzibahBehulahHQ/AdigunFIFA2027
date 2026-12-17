import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { Match, BALL_RADIUS } from "../football/src/match.js";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
} from "../football/src/saves.js";
import { createWeatherScene } from "../football/src/weather-scene.js";
const selection = JSON.parse(
  readFileSync(new URL("./fixtures/real-match.json", import.meta.url), "utf8"),
);
test("wet and snowy surfaces change actual rolling distance while summer retains default physics", () => {
  const distance = (weather) => {
    const m = new Match({ weather, training: true });
    for (const p of m.players) {
      p.x = p.homeX = -45;
      p.z = p.homeZ = 30;
    }
    Object.assign(m.ball, {
      x: 0,
      z: 0,
      y: BALL_RADIUS,
      owner: null,
      vx: 10,
      vz: 0,
      vy: 0,
    });
    for (let i = 0; i < 40; i++) m.tick(0.05, {});
    return m.ball.x;
  };
  assert.equal(distance(undefined), distance("summer"));
  assert.ok(distance("rain") > distance("summer"));
  assert.ok(distance("winter") < distance("summer"));
  assert.throws(
    () => new Match({ weather: "invented" }),
    /Invalid match weather/,
  );
});
test("match saves preserve conditions and older saves resume with the original summer physics", () => {
  for (const weather of ["summer", "rain", "winter"]) {
    const m = new Match({ selection, weather }),
      save = captureMatch(m);
    assert.equal(save.weather, weather);
    assert.equal(restoreMatch(new Match({ selection }), save).weather, weather);
  }
  const old = captureMatch(new Match({ selection, weather: "rain" }));
  delete old.weather;
  assert.equal(
    restoreMatch(new Match({ selection, weather: "winter" }), old).weather,
    "summer",
  );
  old.weather = "invalid";
  assert.throws(() => validateMatchSave(old), /Invalid match weather/);
});
test("weather changes real scene particles and materials, then restores summer and disposes resources", () => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#070d1d");
  scene.fog = new THREE.Fog("#070d1d", 105, 260);
  const sun = new THREE.DirectionalLight(),
    grass = new THREE.MeshStandardMaterial({
      color: "#176338",
      roughness: 0.7,
    });
  const original = grass.color.clone(),
    weather = createWeatherScene(scene, sun, [grass]);
  weather.apply("rain", "light");
  const particles = scene.children.find((o) => o.isLineSegments),
    data = particles.geometry.attributes.position;
  const height = data.array[1];
  weather.update(0.01);
  assert.notEqual(data.array[1], height);
  assert.equal(weather.diagnostics().particles, 900);
  assert.equal(grass.roughness, 0.35);
  weather.apply("winter", "light");
  assert.equal(weather.diagnostics().precipitationVisible, true);
  assert.ok(scene.fog.far < 260);
  weather.apply("summer", "dark");
  assert.equal(weather.diagnostics().precipitationVisible, false);
  assert.ok(grass.color.equals(original));
  assert.equal(grass.roughness, 0.7);
  weather.dispose();
  assert.equal(particles.parent, null);
});
