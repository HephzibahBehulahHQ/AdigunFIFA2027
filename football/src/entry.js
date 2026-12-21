import {
  acceptedEpoch,
  acceptedGuest,
  locallySignedOut,
} from "../../src/account/continuity.js";
import {
  accountsEnabled,
  setOwner,
  setGuest,
  ownerStorage,
} from "../../src/account/owner.js";
import { prepareOpeningSelection } from "./attract.js";
async function boot() {
  if (accountsEnabled) {
    if ((locallySignedOut() || !acceptedEpoch()) && !acceptedGuest())
      throw Error(
        "Sign in through the console before opening a private match.",
      );
    const started = performance.now();
    const response = await fetch("/api/account", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(acceptedEpoch() ? { "X-Account-Epoch": acceptedEpoch() } : {}),
      },
      body: JSON.stringify({ step: "guest", allowStart: false }),
    });
    const account = await response.json();
    const guest =
      response.ok &&
      account.step === "guest" &&
      account.continuityID === acceptedGuest() &&
      account.remainingMs > 0;
    if (
      !response.ok ||
      (!guest && (account.step !== "signed-in" || locallySignedOut()))
    )
      throw Error(
        "Sign in through the console before opening a private match.",
      );
    if (guest) setGuest(account.continuityID);
    else setOwner(account.userID, account.identityEpoch);
    const conceal = () => {
      document.body.hidden = true;
      setOwner(null);
    };
    if (guest)
      setTimeout(
        () => {
          conceal();
          location.replace("/#profile");
        },
        Math.max(
          0,
          started + Math.min(240000, account.remainingMs) - performance.now(),
        ),
      );
    const check = () => {
      if (parent === window) location.replace("/#profile");
    };
    addEventListener("blur", () => {
      if (parent === window && !document.hasFocus()) conceal();
    });
    addEventListener("pagehide", conceal);
    addEventListener("focus", check);
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("adigunfifa2027-account");
      channel.onmessage = conceal;
    }
  }
  if (new URLSearchParams(location.search).has("attract")) {
    document.body.classList.add("attract");
    await prepareOpeningSelection(
      accountsEnabled ? ownerStorage(sessionStorage) : sessionStorage,
    );
  }
  await import("./studio.js");
}
boot().catch((error) => {
  const message = document.getElementById("error");
  if (message.hidden) {
    message.hidden = false;
    message.textContent =
      error.message || "The football scene could not start.";
  }
});
