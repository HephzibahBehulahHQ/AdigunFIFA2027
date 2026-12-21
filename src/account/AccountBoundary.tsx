import {
  acceptedEpoch,
  acceptedGuest,
  acceptGuest,
  retireGuest,
  guestConsentKey,
  acceptedEpochKey,
  signedOutKey,
  locallySignedOut,
  denyLocalRestore,
  acceptVerifiedEpoch,
} from "./continuity.js";
import { useCallback, useEffect, useRef, useState } from "react";
import App from "../App";
import GuestExport from "./GuestExport";
import { readGuestRecovery } from "./guest-recovery.js";
import { AccountSessionContext } from "./AccountProfile";
import AccountDialog, { accountRequest } from "./AccountDialog";
import { getPreferences, setPreferences, translate } from "../locale.js";
import { accountsEnabled, setOwner, setGuest } from "./owner.js";
export default function AccountBoundary() {
  const [identity, setIdentity] = useState<any>(null),
    [checking, setCheckingState] = useState(accountsEnabled),
    [open, setOpen] = useState(false),
    [message, setMessage] = useState(""),
    [guestStatus, setGuestStatus] = useState<any>(null),
    [guestSnapshot, setGuestSnapshot] = useState<any>(null),
    [remaining, setRemaining] = useState(0);
  const current = useRef<any>(null),
    epoch = useRef(0),
    signedOut = useRef(locallySignedOut());
  const channel = useRef<BroadcastChannel | null>(null);
  const checkingRef = useRef(accountsEnabled);
  function setChecking(value: boolean) {
    checkingRef.current = value;
    setCheckingState(value);
  }
  const guestClock = useRef<any>(null),
    guestDraft = useRef<any>(null);
  const captureGuest = useCallback((snapshot: any) => {
    if (current.current?.step === "guest")
      guestDraft.current = {
        continuityID: current.current.continuityID,
        snapshot,
      };
  }, []);
  function retireGuestView() {
    retireGuest();
    guestDraft.current = null;
    setGuestSnapshot(null);
  }
  function expireGuest() {
    if (current.current?.step !== "guest") return;
    if (guestDraft.current?.continuityID === current.current.continuityID)
      setGuestSnapshot(guestDraft.current);
    setGuestStatus((value: any) => ({
      ...value,
      remainingMs: 0,
      trialAvailable: false,
    }));
    clear();
    setChecking(false);
  }
  function verifiedGuest(
    value: any,
    interactive = false,
    started = performance.now(),
  ) {
    if (value.step !== "guest") {
      retireGuestView();
      clear();
      setChecking(false);
      return;
    }
    setGuestStatus(value);
    if (
      value.remainingMs === 0 &&
      Number.isSafeInteger(value.expiresAt) &&
      value.continuityID === acceptedGuest()
    ) {
      if (
        current.current?.step === "guest" &&
        current.current.continuityID === value.continuityID
      )
        expireGuest();
      else {
        clear();
        const snapshot = readGuestRecovery(
          value.continuityID,
          acceptedGuest(),
          window.localStorage,
        );
        guestDraft.current = { continuityID: value.continuityID, snapshot };
        setGuestSnapshot(guestDraft.current);
      }
      setChecking(false);
      return;
    }
    if (
      !Number.isSafeInteger(value.expiresAt) ||
      !Number.isFinite(value.remainingMs) ||
      value.remainingMs <= 0 ||
      typeof value.continuityID !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(value.continuityID)
    ) {
      if (
        current.current?.step === "guest" &&
        value.continuityID === current.current.continuityID
      )
        expireGuest();
      else {
        retireGuestView();
        clear();
      }
      setChecking(false);
      return;
    }
    if (interactive) acceptGuest(value.continuityID);
    if (acceptedGuest() !== value.continuityID) {
      clear();
      setChecking(false);
      return;
    }
    const stopAt = started + Math.min(240000, value.remainingMs);
    guestClock.current = {
      expiresAt: value.expiresAt,
      stopAt:
        guestClock.current?.expiresAt === value.expiresAt
          ? Math.min(guestClock.current.stopAt, stopAt)
          : stopAt,
    };
    if (
      current.current?.step !== "guest" ||
      current.current.continuityID !== value.continuityID
    ) {
      clear();
      setGuest(value.continuityID);
      guestDraft.current = null;
      setGuestSnapshot(null);
    }
    current.current = value;
    setIdentity(value);
    setRemaining(Math.max(0, guestClock.current.stopAt - performance.now()));
    setChecking(false);
    if (interactive) setOpen(false);
  }
  async function startGuest() {
    const token = ++epoch.current,
      started = performance.now();
    setChecking(true);
    setMessage("");
    try {
      const value = await accountRequest({ step: "guest", allowStart: true });
      if (token !== epoch.current) return;
      if (value.step === "signed-in") verified(value);
      else {
        verifiedGuest(value, true, started);
        channel.current?.postMessage("changed");
      }
    } catch {
      if (token === epoch.current) {
        clear();
        setMessage("Account service unavailable. Try again later.");
        setChecking(false);
      }
    }
  }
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
    retireGuestView();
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
    if ((signedOut.current || locallySignedOut()) && !acceptedGuest()) {
      clear();
      setChecking(false);
      return;
    }
    const requestEpoch = ++epoch.current,
      started = performance.now();
    setChecking(true);
    try {
      const value = await accountRequest({ step: "guest", allowStart: false });
      if (requestEpoch !== epoch.current) return;
      if (value.step === "signed-in") verified(value);
      else verifiedGuest(value, false, started);
    } catch {
      if (requestEpoch === epoch.current) {
        if (
          current.current?.step === "guest" &&
          guestDraft.current?.continuityID === current.current.continuityID
        ) {
          setGuestSnapshot(guestDraft.current);
          setMessage(
            "Trial verification is unavailable. Gameplay is locked; download your guest progress if needed.",
          );
        }
        clear();
      }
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
          retireGuestView();
          clear();
          setChecking(false);
          setOpen(false);
        } else {
          signedOut.current = locallySignedOut();
          restore();
        }
      };
    const continuity = (event: StorageEvent) => {
      if (
        [acceptedEpochKey, signedOutKey, guestConsentKey].includes(
          event.key || "",
        )
      ) {
        signedOut.current = locallySignedOut();
        if (event.key === guestConsentKey && !acceptedGuest()) {
          guestDraft.current = null;
          setGuestSnapshot(null);
        }
        if (signedOut.current && !acceptedGuest()) {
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
    if (!identity || identity.step === "guest") return;
    const timer = setTimeout(
      () => {
        clear();
        setChecking(false);
      },
      Math.max(0, Number(identity.remainingMs) || 0),
    );
    return () => clearTimeout(timer);
  }, [identity]);
  useEffect(() => {
    if (identity?.step !== "guest") return;
    const tick = () => {
      const left = Math.max(
        0,
        (guestClock.current?.stopAt || 0) - performance.now(),
      );
      setRemaining(left);
      if (left <= 0) expireGuest();
    };
    tick();
    const timer = setInterval(tick, 250),
      deadline = setTimeout(
        tick,
        Math.max(0, (guestClock.current?.stopAt || 0) - performance.now()),
      );
    return () => {
      clearInterval(timer);
      clearTimeout(deadline);
    };
  }, [identity]);
  async function signOut() {
    signedOut.current = true;
    retireGuestView();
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
            value={
              identity.step === "guest"
                ? null
                : { email: identity.email || "", signOut }
            }
          >
            {identity.step === "guest" && (
              <aside className="guest-trial-banner">
                <p role="status">
                  {t("Guest trial")} · {Math.ceil(remaining / 1000)}{" "}
                  {t("seconds remaining")}
                </p>
                <p>
                  {t(
                    "Export before ending this guest session. Sign-in does not adopt guest work.",
                  )}
                </p>
                <button className="outline" onClick={() => setOpen(true)}>
                  {t("Sign in")}
                </button>
                <button className="outline" onClick={signOut}>
                  {t("End guest session")}
                </button>
              </aside>
            )}
            <App
              key={
                identity.step === "guest"
                  ? identity.continuityID
                  : identity.userID + identity.identityEpoch
              }
              guest={identity.step === "guest"}
              onGuestSnapshot={captureGuest}
            />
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
            <>
              <button className="primary" onClick={() => setOpen(true)}>
                {t("Sign in")}
              </button>
              {(guestStatus?.trialAvailable ||
                guestStatus?.remainingMs > 0 ||
                guestStatus === null) && (
                <button className="outline" onClick={startGuest}>
                  {t("Continue as guest")}
                </button>
              )}
              {guestStatus?.trialAvailable === false &&
                guestStatus?.remainingMs === 0 && (
                  <p>
                    {t(
                      "Your four-minute guest trial has ended. Sign in to continue.",
                    )}
                  </p>
                )}
            </>
          )}
          {guestSnapshot && (
            <div hidden={checking}>
              <GuestExport
                key={guestSnapshot.continuityID}
                snapshot={guestSnapshot.snapshot}
                continuityID={guestSnapshot.continuityID}
                language={getPreferences().language}
                allowed={() =>
                  !checkingRef.current &&
                  !current.current &&
                  acceptedGuest() === guestSnapshot.continuityID &&
                  guestDraft.current === guestSnapshot
                }
              />
            </div>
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
