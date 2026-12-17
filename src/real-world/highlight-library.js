const localMedia = /^\/football\/(highlights|footage)\/[a-z0-9-]+\.(mp4|jpg)$/;

export function validateHighlights(value) {
  if (
    value?.schemaVersion !== 1 ||
    !Array.isArray(value.clips) ||
    value.clips.length < 1 ||
    value.clips.length > 100
  )
    throw Error("The highlight catalogue is unavailable or invalid.");
  const ids = new Set();
  for (const clip of value.clips) {
    if (
      !clip ||
      typeof clip.id !== "string" ||
      !/^[a-z0-9-]+$/.test(clip.id) ||
      ids.has(clip.id)
    )
      throw Error("Invalid highlight identity.");
    ids.add(clip.id);
    for (const key of ["title", "home", "away", "author", "changes"])
      if (
        typeof clip[key] !== "string" ||
        !clip[key].trim() ||
        clip[key].length > 500
      )
        throw Error("Missing highlight source details.");
    const date = new Date(clip.date);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(clip.date) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== clip.date ||
      date.getUTCFullYear() !== clip.year
    )
      throw Error("Invalid highlight date.");
    if (
      !localMedia.test(clip.video) ||
      !clip.video.endsWith(".mp4") ||
      !localMedia.test(clip.poster) ||
      !clip.poster.endsWith(".jpg")
    )
      throw Error("Invalid highlight media.");
    if (
      clip.license !== "CC BY-SA 4.0" ||
      clip.licenseUrl !== "https://creativecommons.org/licenses/by-sa/4.0/" ||
      !clip.sourcePage?.startsWith(
        "https://commons.wikimedia.org/wiki/File:",
      ) ||
      !clip.authorUrl?.startsWith("https://commons.wikimedia.org/wiki/User:") ||
      !clip.sourceFile?.startsWith(
        "https://upload.wikimedia.org/wikipedia/commons/",
      ) ||
      !Number.isSafeInteger(clip.sourceRevision) ||
      clip.sourceRevision <= 0 ||
      !/^[a-f0-9]{64}$/.test(clip.sourceSha256)
    )
      throw Error("Unverified highlight provenance.");
    if (
      !Number.isFinite(clip.durationSeconds) ||
      clip.durationSeconds <= 0 ||
      clip.durationSeconds > 180 ||
      !Number.isInteger(clip.width) ||
      !Number.isInteger(clip.height) ||
      clip.width < 320 ||
      clip.height < 240 ||
      clip.silent !== true
    )
      throw Error("Invalid highlight presentation.");
  }
  return [...value.clips].sort(
    (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
  );
}

const fold = (value) =>
  String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("ı", "i");
export function filterHighlights(clips, query = "", year = "") {
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  return clips.filter(
    (clip) =>
      (!year || String(clip.year) === String(year)) &&
      terms.every((term) =>
        fold(`${clip.home} ${clip.away} ${clip.title} ${clip.date}`).includes(
          term,
        ),
      ),
  );
}
