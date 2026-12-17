import * as THREE from "three";
import { readXRInput } from "./xr-input.js";
export function createImmersiveFootball({
  renderer,
  scene,
  camera,
  button,
  status,
  view,
  getMatch,
  isPaused,
  onPause,
  onLeave,
  clock,
  t,
}) {
  const rig = new THREE.Group(),
    controllers = new THREE.Group();
  rig.add(camera, controllers);
  scene.add(rig);
  controllers.visible = false;
  const rayGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(0, 0, -1.2),
  ]);
  const rayMaterial = new THREE.LineBasicMaterial({ color: 0xd4af37 });
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    c.add(new THREE.Line(rayGeometry, rayMaterial));
    controllers.add(c);
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const context = canvas.getContext("2d"),
    texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const geometry = new THREE.PlaneGeometry(1.35, 0.34),
    hud = new THREE.Mesh(geometry, material);
  hud.position.set(0, 2.1, -2.8);
  hud.renderOrder = 1000;
  hud.visible = false;
  rig.add(hud);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local-floor");
  let session = null,
    pending = false,
    supported = false,
    disposed = false,
    snap = 0,
    previous = {},
    hudText = "",
    statusKey = "Checking immersive VR support…",
    statusDetail = "";
  const normalPosition = new THREE.Vector3(),
    normalQuaternion = new THREE.Quaternion();
  function setStatus(key, detail = "") {
    statusKey = key;
    statusDetail = detail;
    status.textContent =
      t(statusKey) + (statusDetail ? ": " + statusDetail : "");
  }
  function labels() {
    button.textContent = t(session ? "Exit VR" : "Enter VR");
    button.disabled = pending || (!session && !supported);
    setStatus(statusKey, statusDetail);
  }
  function ended(event) {
    if (event.target !== session) return;
    session = null;
    previous = {};
    snap = 0;
    controllers.visible = false;
    hud.visible = false;
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    camera.position.copy(normalPosition);
    camera.quaternion.copy(normalQuaternion);
    camera.updateMatrixWorld(true);
    setStatus(
      supported
        ? "A compatible headset can enter immersive VR."
        : "Immersive VR is unavailable on this browser/device.",
    );
    labels();
    if (!disposed) queueMicrotask(onLeave);
  }
  async function end() {
    if (session) await session.end();
  }
  async function toggle() {
    if (pending || disposed) return;
    if (session) {
      try {
        await end();
      } catch (e) {
        setStatus("VR could not end", e.message);
      }
      return;
    }
    if (!supported) return;
    pending = true;
    labels();
    setStatus("Starting immersive VR…");
    let candidate;
    try {
      normalPosition.copy(camera.position);
      normalQuaternion.copy(camera.quaternion);
      candidate = await navigator.xr.requestSession("immersive-vr", {
        requiredFeatures: ["local-floor"],
        optionalFeatures: ["bounded-floor"],
      });
      if (disposed) {
        await candidate.end();
        return;
      }
      session = candidate;
      session.addEventListener("end", ended);
      session.addEventListener("visibilitychange", (event) => {
        if (event.target === session && session.visibilityState !== "visible")
          onPause();
      });
      await renderer.xr.setSession(session);
      if (!renderer.xr.isPresenting)
        throw Error("The headset did not start an immersive session");
      controllers.visible = true;
      hud.visible = true;
      previous = {};
      snap = 0;
      setStatus("Immersive VR active");
    } catch (error) {
      if (candidate) {
        try {
          await candidate.end();
        } catch {}
      }
      if (session === candidate) {
        session = null;
        controllers.visible = false;
        hud.visible = false;
        rig.position.set(0, 0, 0);
        rig.rotation.set(0, 0, 0);
        camera.position.copy(normalPosition);
        camera.quaternion.copy(normalQuaternion);
      }
      setStatus("VR could not start", error.message);
    } finally {
      pending = false;
      labels();
    }
  }
  button.onclick = toggle;
  button.disabled = true;
  let probeVersion = 0;
  async function probe() {
    const version = ++probeVersion;
    try {
      const available = !!(
        isSecureContext &&
        navigator.xr &&
        (await navigator.xr.isSessionSupported("immersive-vr"))
      );
      if (disposed || version !== probeVersion) return;
      supported = available;
      labels();
      if (!session && !pending)
        setStatus(
          supported
            ? "A compatible headset can enter immersive VR."
            : "Immersive VR is unavailable on this browser/device.",
        );
    } catch (error) {
      if (!disposed && version === probeVersion) {
        supported = false;
        labels();
        if (!session && !pending)
          setStatus("VR could not start", error.message);
      }
    }
  }
  probe();
  navigator.xr?.addEventListener?.("devicechange", probe);
  return {
    get presenting() {
      return !!session && renderer.xr.isPresenting;
    },
    labels,
    end,
    input() {
      const data = readXRInput(
        session?.inputSources || [],
        previous,
        isPaused(),
      );
      previous = data.state;
      if (data.turn) snap -= (data.turn * Math.PI) / 6;
      return data;
    },
    update() {
      if (!session || !renderer.xr.isPresenting) return;
      const m = getMatch(),
        p = m.players[m.controlled],
        follow = view.value === "follow";
      rig.position.set(
        follow ? p.x - m.attackDirection(p.team) * 2.5 : 0,
        0,
        follow ? p.z : 40,
      );
      rig.rotation.y =
        (follow ? (-m.attackDirection(p.team) * Math.PI) / 2 : 0) + snap;
      const label =
        m.phase === "halftime"
          ? t("Half time")
          : m.phase === "finished"
            ? t("Full time")
            : isPaused()
              ? t("Paused")
              : clock();
      const heading = `${m.teams[0].short || m.teams[0].name} ${m.score[0]} : ${m.score[1]} ${m.teams[1].short || m.teams[1].name} · ${label}`;
      const text = heading + "|" + isPaused();
      if (text !== hudText) {
        context.clearRect(0, 0, 1024, 256);
        context.fillStyle = "#071426e8";
        context.fillRect(0, 0, 1024, 256);
        context.strokeStyle = "#d4af37";
        context.lineWidth = 5;
        context.strokeRect(3, 3, 1018, 250);
        context.fillStyle = "#f5eddc";
        context.textAlign = "center";
        context.font = "bold 35px Arial";
        context.fillText(heading, 512, 75, 980);
        context.font = "27px Arial";
        context.fillText(
          t(
            isPaused()
              ? "Left secondary/stick/pad: resume · Right secondary/stick/pad: exit VR"
              : "Left stick: move · Right trigger: hold/release shot",
          ),
          512,
          145,
          980,
        );
        context.fillText(
          t("Left secondary/stick/pad: pause · Right stick: snap turn"),
          512,
          205,
          980,
        );
        texture.needsUpdate = true;
        hudText = text;
      }
      rig.updateMatrixWorld(true);
    },
    diagnostics() {
      return {
        supported,
        presenting: !!session && renderer.xr.isPresenting,
        view: view.value,
        referenceSpace: "local-floor",
        inputSources: session?.inputSources.length || 0,
      };
    },
    dispose() {
      disposed = true;
      navigator.xr?.removeEventListener?.("devicechange", probe);
      button.onclick = null;
      end().catch(() => {});
      rayGeometry.dispose();
      rayMaterial.dispose();
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
