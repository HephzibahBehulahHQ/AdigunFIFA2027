const LICENSES = new Set([
  "CC BY-SA 4.0",
  "CC BY-SA 3.0",
  "CC BY-SA 2.0",
  "CC BY 4.0",
  "CC BY 3.0",
  "CC BY 2.0",
]);
const HASH = /^[a-f0-9]{64}$/;
export function validatePortraits(value) {
  if (
    value?.version !== 1 ||
    !Array.isArray(value.players) ||
    !value.players.length ||
    value.players.length > 5000
  )
    throw Error("Invalid player portrait catalogue");
  const ids = new Set();
  for (const p of value.players) {
    if (
      typeof p.id !== "string" ||
      !/^\d{1,12}$/.test(p.id) ||
      ids.has(p.id) ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      p.name.length > 120 ||
      p.image?.file !== `${p.id}.webp` ||
      !HASH.test(p.image?.sha256) ||
      !Number.isInteger(p.image?.bytes) ||
      p.image.bytes < 500 ||
      p.image.bytes > 200000 ||
      p.image.width !== 320 ||
      p.image.height !== 400
    )
      throw Error("Invalid player portrait identity or image");
    const s = p.source;
    if (
      !s ||
      !LICENSES.has(s.license) ||
      typeof s.author !== "string" ||
      !s.author.trim() ||
      !Number.isSafeInteger(s.revision) ||
      s.revision < 1 ||
      !HASH.test(s.originalSha256) ||
      !/^[a-f0-9]{40}$/.test(s.originalSha1) ||
      !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(s.page) ||
      !/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(s.url) ||
      !/^https?:\/\/creativecommons\.org\/licenses\//.test(s.licenseUrl)
    )
      throw Error("Missing player portrait provenance");
    ids.add(p.id);
  }
  return value;
}
let catalogue;
export function loadPortraits() {
  if (!catalogue)
    catalogue = fetch("/football/portraits/manifest.json")
      .then(async (r) => {
        if (!r.ok) throw Error("Player portrait catalogue unavailable");
        return validatePortraits(await r.json());
      })
      .catch((e) => {
        catalogue = null;
        throw e;
      });
  return catalogue;
}

// Photographs identify the selected player. They do not replace the 3D model.
export function attachPlayerPortrait(element) {
  let selected = null,
    serial = 0,
    controller,
    objectURL,
    disposed = false;
  const state = {
    status: "idle",
    selectedId: null,
    displayedId: null,
    error: null,
  };
  function clear() {
    element.hidden = true;
    element.removeAttribute("src");
    element.removeAttribute("title");
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
    state.displayedId = null;
  }
  clear();
  async function show(id, request, signal) {
    const record = (await loadPortraits()).players.find((p) => p.id === id);
    if (request !== serial || disposed) return;
    if (!record) {
      state.status = "unavailable";
      return;
    }
    const response = await fetch(`/football/portraits/${record.image.file}`, {
      signal,
    });
    if (!response.ok) throw Error("Player portrait image unavailable");
    const bytes = await response.arrayBuffer();
    const hash = [
      ...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    ]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    if (bytes.byteLength !== record.image.bytes || hash !== record.image.sha256)
      throw Error("Player portrait integrity mismatch");
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
    try {
      const probe = new Image();
      probe.src = url;
      await probe.decode();
      if (
        probe.naturalWidth !== record.image.width ||
        probe.naturalHeight !== record.image.height
      )
        throw Error("Player portrait dimensions mismatch");
      if (request !== serial || disposed) return;
      objectURL = url;
      element.src = url;
      element.alt = `Portrait of ${record.name}`;
      element.title = `${record.source.author} · ${record.source.license}`;
      element.hidden = false;
      state.status = "ready";
      state.displayedId = record.id;
    } finally {
      if (objectURL !== url) URL.revokeObjectURL(url);
    }
  }
  return {
    update(value) {
      if (disposed) return;
      const id = typeof value === "string" ? value : null;
      if (id === selected && state.status !== "idle") return;
      selected = id;
      serial++;
      controller?.abort();
      clear();
      Object.assign(state, {
        status: id ? "loading" : "unavailable",
        selectedId: id,
        error: null,
      });
      if (!id) return;
      controller = new AbortController();
      const request = serial;
      void show(id, request, controller.signal).catch((error) => {
        if (request !== serial || disposed) return;
        clear();
        state.status = "error";
        state.error = error.message;
      });
    },
    diagnostics() {
      return { ...state, visible: !element.hidden };
    },
    dispose() {
      disposed = true;
      serial++;
      controller?.abort();
      clear();
      state.status = "disposed";
    },
  };
}
