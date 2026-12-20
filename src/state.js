export const SAVE_KEY = "adigunfifa2027:console:v1";
export const freshSave = () => ({
  version: 1,
  name: "Player One",
  volume: 0.35,
  vibration: true,
  quality: "balanced",
  minutes: {},
  trophies: [],
  best: {},
  career: [],
});
export function validateSave(value) {
  if (
    !value ||
    value.version !== 1 ||
    typeof value.name !== "string" ||
    value.name.length > 28 ||
    !Number.isFinite(value.volume) ||
    value.volume < 0 ||
    value.volume > 1 ||
    typeof value.vibration !== "boolean" ||
    !["balanced", "high"].includes(value.quality)
  )
    throw Error("Invalid console settings");
  if (
    !value.minutes ||
    !value.best ||
    !Array.isArray(value.trophies) ||
    !Array.isArray(value.career) ||
    value.career.length > 200
  )
    throw Error("Invalid save data");
  for (const field of ["minutes", "best"])
    for (const [id, n] of Object.entries(value[field]))
      if (
        !["football", "runner", "puzzle", "racing", "shooter"].includes(id) ||
        !Number.isFinite(n) ||
        n < 0
      )
        throw Error("Invalid game record");
  if (
    value.trophies.some(
      (id) =>
        !["football", "runner", "puzzle", "racing", "shooter"].includes(id),
    )
  )
    throw Error("Invalid achievement");
  if (
    value.career.some(
      (m) =>
        !m ||
        !Number.isInteger(m.home) ||
        !Number.isInteger(m.away) ||
        m.home < 0 ||
        m.away < 0 ||
        m.home > 200 ||
        m.away > 200 ||
        typeof m.date !== "string" ||
        ["homeName", "awayName", "competition"].some(
          (k) =>
            m[k] !== undefined &&
            (typeof m[k] !== "string" || m[k].length > 120),
        ),
    )
  )
    throw Error("Invalid match record");
  if (
    value.project !== undefined &&
    (!value.project ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
        value.project.id || "",
      ) ||
      typeof value.project.name !== "string" ||
      !value.project.name.trim() ||
      value.project.name.length > 100 ||
      /[\u0000-\u001f]/u.test(value.project.name) ||
      !Number.isSafeInteger(value.project.revision) ||
      value.project.revision < 0 ||
      (value.project.destination !== undefined &&
        !["browser", "cloud", "file"].includes(value.project.destination)))
  )
    throw Error("Invalid project metadata");
  return structuredClone({
    ...(value.project
      ? {
          project: {
            id: value.project.id,
            name: value.project.name,
            revision: value.project.revision,
            ...(value.project.destination
              ? { destination: value.project.destination }
              : {}),
          },
        }
      : {}),
    version: 1,
    name: value.name,
    volume: value.volume,
    vibration: value.vibration,
    quality: value.quality,
    minutes: value.minutes,
    trophies: [...new Set(value.trophies)],
    best: value.best,
    career: value.career,
  });
}
export function loadSave(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    return raw
      ? { save: validateSave(JSON.parse(raw)), error: null }
      : { save: freshSave(), error: null };
  } catch {
    return {
      save: freshSave(),
      error: "Saved data could not be read. Export or replace it in Settings.",
    };
  }
}
export function shuffledPuzzle(random = Math.random) {
  const a = Array.from({ length: 16 }, (_, i) => (i + 1) % 16);
  let blank = 15,
    prev = -1;
  for (let i = 0; i < 120; i++) {
    const opts = [
      blank - 4,
      blank + 4,
      blank % 4 ? blank - 1 : -1,
      blank % 4 < 3 ? blank + 1 : -1,
    ].filter((n) => n >= 0 && n < 16 && n !== prev);
    const next = opts[Math.floor(random() * opts.length)];
    [a[blank], a[next]] = [a[next], a[blank]];
    prev = blank;
    blank = next;
  }
  return a;
}
