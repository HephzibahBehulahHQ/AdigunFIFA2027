import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BufferGeometry, BufferAttribute } from "three";
import { garmentUV } from "../football/src/leg-patterns.js";

for (const suffix of ["", "-mobile"])
  test(
    "both legs use their own diagram panel on the shipped rig " +
      (suffix || "desktop"),
    () => {
      const bytes = readFileSync(
        new URL(
          "../public/football/characters/football-player" + suffix + ".glb",
          import.meta.url,
        ),
      );
      const length = bytes.readUInt32LE(12);
      const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
      let tested = 0;
      for (const mesh of gltf.meshes)
        for (const primitive of mesh.primitives) {
          if (
            !["Football_Shorts", "Football_Socks"].includes(
              gltf.materials[primitive.material].name,
            )
          )
            continue;
          const attr = gltf.accessors[primitive.attributes.POSITION],
            view = gltf.bufferViews[attr.bufferView];
          const pos = new BufferAttribute(
            new Float32Array(
              bytes.buffer,
              bytes.byteOffset +
                28 +
                length +
                (view.byteOffset || 0) +
                (attr.byteOffset || 0),
              attr.count * 3,
            ),
            3,
          );
          const geometry = new BufferGeometry().setAttribute("position", pos);
          garmentUV(geometry);
          const uv = geometry.attributes.uv;
          const range = [Infinity, -Infinity];
          for (let i = 0; i < pos.count; i++) {
            const u = uv.getX(i),
              v = uv.getY(i);
            assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1);
            assert.equal(Math.sign(u - 0.5), Math.sign(pos.getX(i)));
            range[0] = Math.min(range[0], u);
            range[1] = Math.max(range[1], u);
          }
          assert.ok(range[0] < 0.05 && range[1] > 0.95);
          tested++;
        }
      assert.equal(tested, 2);
    },
  );
