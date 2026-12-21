import {
  acceptedEpoch,
  locallySignedOut,
} from "../../src/account/continuity.js";
import { accountsEnabled, setOwner } from "../../src/account/owner.js";
import { prepareOpeningSelection } from "./attract.js";
async function boot() {
  if (accountsEnabled && !new URLSearchParams(location.search).has("attract")) {
    if (locallySignedOut() || !acceptedEpoch())
      throw Error(
        "Sign in through the console before opening a private match.",
      );
    const response = await fetch("/api/account", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "X-Account-Epoch": acceptedEpoch(),
      },
      body: JSON.stringify({ step: "guest", allowStart: false }),
    });
    const account = await response.json();
    if (!response.ok || account.step !== "signed-in")
      throw Error(
        "Sign in through the console before opening a private match.",
      );
    setOwner(account.userID, account.identityEpoch);
    const conceal = () => {
      document.body.hidden = true;
      setOwner(null);
    };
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
    await prepareOpeningSelection(sessionStorage);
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
