export function supporterPositions() {
  const positions = [];
  for (let row = 0; row < 9; row++) {
    for (const sign of [-1, 1]) {
      for (let n = 0; n < 120; n++)
        positions.push({
          x: -58.5 + (n * 117) / 119,
          y: 1.45 + row * 0.95,
          z: sign * (39 + row * 1.6),
          facing: sign > 0 ? Math.PI : 0,
        });
      for (let n = 0; n < 80; n++)
        positions.push({
          x: sign * (59 + row * 1.6),
          y: 1.45 + row * 0.95,
          z: -39 + (n * 78) / 79,
          facing: sign > 0 ? -Math.PI / 2 : Math.PI / 2,
        });
    }
  }
  return positions;
}

export function validateSupporterManifest(value) {
  const atlas = value?.atlas;
  if (
    value?.schemaVersion !== 1 ||
    value.sourceRepo !== "https://github.com/microsoft/Microsoft-Rocketbox" ||
    !/^[a-f0-9]{40}$/.test(value.sourceCommit) ||
    value.license !== "MIT" ||
    value.actorCount !== 4 ||
    value.viewCount !== 4 ||
    value.columns !== 8 ||
    value.rows !== 4 ||
    value.cellWidth !== 256 ||
    value.cellHeight !== 512 ||
    JSON.stringify(value.poses) !== '["idle","cheer"]' ||
    value.frameWidthMeters !== 1.3 ||
    value.frameHeightMeters !== 2.6 ||
    value.frameBottomMeters !== -0.05
  )
    throw Error("Invalid supporter source manifest");
  if (
    !atlas ||
    atlas.file !== "supporters.png" ||
    atlas.width !== 2048 ||
    atlas.height !== 2048 ||
    !Number.isSafeInteger(atlas.bytes) ||
    atlas.bytes <= 0 ||
    atlas.bytes > 25 * 1024 * 1024 ||
    !/^[a-f0-9]{64}$/.test(atlas.sha256)
  )
    throw Error("Invalid supporter atlas");
  if (
    !Array.isArray(value.frames) ||
    value.frames.length !== 32 ||
    value.frames.some(
      (frame, i) =>
        frame.index !== i ||
        frame.pose !== value.poses[Math.floor(i / 4) % 2] ||
        frame.viewDegrees !== (i % 4) * 90 ||
        typeof frame.actor !== "string",
    ) ||
    new Set(value.frames.map((frame) => frame.actor)).size !== 4
  )
    throw Error("Incomplete supporter views");
  if (
    !Array.isArray(value.sourceFiles) ||
    value.sourceFiles.length !== 16 ||
    value.sourceFiles.some(
      (file) =>
        typeof file.path !== "string" ||
        !file.path.startsWith("Assets/Avatars/Adults/") ||
        file.path.includes("..") ||
        !Number.isSafeInteger(file.bytes) ||
        file.bytes <= 0 ||
        !/^[a-f0-9]{64}$/.test(file.sha256) ||
        !/^[a-f0-9]{40}$/.test(file.gitBlobSha),
    )
  )
    throw Error("Missing supporter provenance");
  return value;
}
