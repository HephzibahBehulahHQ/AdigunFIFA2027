export function hasAllianzHomeVenue(selection) {
  return (
    selection?.home?.id === "132" &&
    ["ger.1", "uefa.champions"].includes(selection?.competition?.id) &&
    selection?.ucl?.round !== "final"
  );
}
export function venueSupporterPositions(records, count = 9000) {
  const seats = records.filter((r) =>
    /^(?:OT-)?[A-Z]+[1234]A?-/.test(r.sectionId),
  );
  const total = Math.min(count, seats.length);
  return Array.from({ length: total }, (_, i) => {
    const record = seats[Math.floor((i * seats.length) / total)];
    return {
      x: record.position.z,
      y: record.position.y + 0.05,
      z: -record.position.x,
      facing: record.rotation + Math.PI / 2,
    };
  });
}
