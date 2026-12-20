import {
  acceptedEpoch,
  acceptedEpochKey,
  signedOutKey,
  locallySignedOut,
  denyLocalRestore,
  acceptVerifiedEpoch,
} from "./continuity.js";
import { useEffect, useRef, useState } from "react";
import App from "../App";
import { AccountSessionContext } from "./AccountProfile";
import AccountDialog, { accountRequest } from "./AccountDialog";
import { getPreferences, setPreferences, translate } from "../locale.js";
import { accountsEnabled, setOwner } from "./owner.js";
export default function AccountBoundary() {
  const [identity, setIdentity] = useState<any>(null),
    [checking, setChecking] = useState(accountsEnabled),
    [open, setOpen] = useState(false),
    [message, setMessage] = useState("");
  const current = useRef<any>(null),
    epoch = useRef(0),
    signedOut = useRef(locallySignedOut());
  const channel = useRef<BroadcastChannel | null>(null);
  const t = (text: string) => translate(text, getPreferences().language);
  function clear() {
    epoch.current++;
    setOwner(null);
    current.current = null;
    setIdentity(null);
  }
  function verified(value: any, interactive = false) {
    if (
      value.step !== "signed-in" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
        value.userID || "",
      )
    )
      return;
    if (
      !interactive &&
      (locallySignedOut() || acceptedEpoch() !== value.identityEpoch)
    ) {
      clear();
      setChecking(false);
      return;
    }
    if (interactive) acceptVerifiedEpoch(value.identityEpoch);
    if (
      current.current?.userID !== value.userID ||
      current.current?.identityEpoch !== value.identityEpoch
    ) {
      clear();
      setOwner(value.userID, value.identityEpoch);
    }
    current.current = value;
    setIdentity(value);
    setChecking(false);
    setOpen(false);
    signedOut.current = false;
  }
  async function restore() {
    if (signedOut.current || locallySignedOut() || !acceptedEpoch()) {
      clear();
      setChecking(false);
      return;
    }
    const requestEpoch = ++epoch.current;
    setChecking(true);
    try {
      const value = await accountRequest({ step: "guest", allowStart: false });
      if (requestEpoch !== epoch.current) return;
      if (value.step === "signed-in") verified(value);
      else clear();
    } catch {
      if (requestEpoch === epoch.current) clear();
    } finally {
      if (requestEpoch === epoch.current || !current.current)
        setChecking(false);
    }
  }
  useEffect(() => {
    if (!accountsEnabled) return;
    setPreferences(getPreferences());
    restore();
    const hide = () => {
      if (current.current && !document.hasFocus()) setChecking(true);
    };
    const focus = () => {
      if (!document.hidden) restore();
    };
    const openAccount = () => setOpen(true);
    const invalid = () => {
      clear();
      setChecking(false);
      setOpen(false);
    };
    const bc =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("adigunfifa2027-account")
        : null;
    channel.current = bc;
    if (bc)
      bc.onmessage = (event) => {
        if (event.data === "signed-out") {
          signedOut.current = true;
          clear();
          setChecking(false);
          setOpen(false);
        } else {
          signedOut.current = locallySignedOut();
          restore();
        }
      };
    const continuity = (event: StorageEvent) => {
      if ([acceptedEpochKey, signedOutKey].includes(event.key || "")) {
        signedOut.current = locallySignedOut();
        if (signedOut.current) {
          clear();
          setChecking(false);
          setOpen(false);
        } else restore();
      }
    };
    addEventListener("storage", continuity);
    addEventListener("blur", hide);
    addEventListener("focus", focus);
    addEventListener("pagehide", hide);
    addEventListener("pageshow", focus);
    document.addEventListener("visibilitychange", focus);
    addEventListener("adigun-account", openAccount);
    addEventListener("adigun-account-invalid", invalid);
    const timer = setInterval(focus, 30_000);
    return () => {
      clearInterval(timer);
      bc?.close();
      removeEventListener("storage", continuity);
      removeEventListener("blur", hide);
      removeEventListener("focus", focus);
      removeEventListener("pagehide", hide);
      removeEventListener("pageshow", focus);
      document.removeEventListener("visibilitychange", focus);
      removeEventListener("adigun-account", openAccount);
      removeEventListener("adigun-account-invalid", invalid);
    };
  }, []);
  useEffect(() => {
    if (!identity) return;
    const timer = setTimeout(
      () => {
        clear();
        setChecking(false);
      },
      Math.max(0, Number(identity.remainingMs) || 0),
    );
    return () => clearTimeout(timer);
  }, [identity]);
  async function signOut() {
    signedOut.current = true;
    clear();
    denyLocalRestore();
    setOpen(false);
    setChecking(true);
    setMessage("");
    channel.current?.postMessage("signed-out");
    try {
      const result = await accountRequest({ step: "sign-out" });
      if (!result.remoteRevocationConfirmed)
        setMessage(
          "Remote sign-out could not be confirmed. Your local workspace is locked.",
        );
    } catch {
      setMessage(
        "Remote sign-out could not be confirmed. Your local workspace is locked.",
      );
    } finally {
      setChecking(false);
    }
  }
  if (!accountsEnabled) return <App />;
  return (
    <>
      {identity && (
        <div hidden={checking}>
          <AccountSessionContext.Provider
            value={{ email: identity.email || "", signOut }}
          >
            <App key={identity.userID + identity.identityEpoch} />
          </AccountSessionContext.Provider>
        </div>
      )}
      {(!identity || checking) && (
        <main className="account-lock">
          <h1>ADIGUNFIFA2027</h1>
          {message && <p role="alert">{t(message)}</p>}
          <p role="status">
            {t(
              checking
                ? "Checking account…"
                : "Sign in to open your private game progress.",
            )}
          </p>
          {!checking && (
            <button className="primary" onClick={() => setOpen(true)}>
              {t("Sign in")}
            </button>
          )}
        </main>
      )}
      {open && (
        <AccountDialog
          language={getPreferences().language}
          onClose={() => setOpen(false)}
          onVerified={(value) => {
            verified(value, true);
            channel.current?.postMessage("changed");
          }}
        />
      )}
    </>
  );
}
