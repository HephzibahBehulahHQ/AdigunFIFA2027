import * as THREE from "three";

// Project each half of a front diagram onto the corresponding bind-pose leg.
// Row-local bounds follow calf taper without sampling the white paper border.
export function garmentUV(geometry) {
  const positions = geometry.getAttribute("position");
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const rows = Array.from({ length: 16 }, () => [Infinity, 0]);
  const uv = new THREE.BufferAttribute(
    new Float32Array(positions.count * 2),
    2,
  );
  const vertical = (i) => (max.y - positions.getY(i)) / (max.y - min.y);
  const row = (i) => rows[Math.min(15, Math.floor(vertical(i) * 16))];
  for (let i = 0; i < positions.count; i++) {
    const x = Math.abs(positions.getX(i)),
      r = row(i);
    r[0] = Math.min(r[0], x);
    r[1] = Math.max(r[1], x);
  }
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      [inner, outer] = row(i);
    const across = (Math.abs(x) - inner) / (outer - inner || 1);
    uv.setXY(i, 0.5 + Math.sign(x) * (0.01 + 0.48 * across), vertical(i));
  }
  geometry.setAttribute("uv", uv);
}

export function legTexture(part, image, base) {
  if (!image || image.width !== 100) return null;
  const socks = part === "socks";
  if (socks ? ![25, 40].includes(image.height) : image.height !== 36)
    return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 96);
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < 96; y++) {
    const t = y / 96;
    const sourceY = socks ? 10 + Math.floor(t * 30) : 1 + Math.floor(t * 33);
    if (sourceY >= image.height) continue;
    const left = socks ? 31 : 31 - Math.floor((sourceY + 3) / 7);
    const end = socks ? 44 : 49 - Math.max(0, Math.floor((t - 0.7) * 10));
    ctx.drawImage(image, left, sourceY, end - left, 1, 0, y, 64, 1);
    ctx.drawImage(image, 100 - end, sourceY, end - left, 1, 64, y, 64, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  return texture;
}
