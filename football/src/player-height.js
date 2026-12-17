export function playerHeight(selection, player) {
  const team = [selection?.home, selection?.away][player?.team];
  const record = [...(team?.lineup || []), ...(team?.bench || [])].find(
    (p) => p.id === player?.externalId,
  );
  const height = record?.heightCm;
  return typeof height === "number" &&
    Number.isFinite(height) &&
    height >= 130 &&
    height <= 230
    ? height / 100
    : null;
}
export function fitPlayerHeight(root, base, height) {
  const factor = height === null ? 1 : height / base.height;
  root.scale.copy(base.scale).multiplyScalar(factor);
  root.position.y = -base.bottom * factor;
  return factor;
}
