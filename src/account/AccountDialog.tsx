import { acceptedEpoch } from "./continuity.js";
import { useEffect, useRef, useState } from "react";
import { translate } from "../locale.js";
import "./account.css";
export async function accountRequest(body: object) {
  const response = await fetch("/api/account", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(acceptedEpoch() ? { "X-Account-Epoch": acceptedEpoch()! } : {}),
    },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    const retry = response.headers.get("Retry-After");
    throw Error(
      (result.error || "account-unavailable") +
        (retry ? ` · Retry-After: ${retry}` : ""),
    );
  }
  return result;
}
export default function AccountDialog({
  language,
  onVerified,
  onClose,
}: {
  language: string;
  onVerified: (value: any) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const mounted = useRef(true);
  const interaction = useRef(0);
  const [mode, setMode] = useState("sign-in"),
    [challenge, setChallenge] = useState("");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [code, setCode] = useState("");
  const [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const t = (text: string) => translate(text, language);
  useEffect(() => {
    mounted.current = true;
    dialog.current?.showModal();
    let live = true;
    const generation = interaction.current;
    setBusy(true);
    accountRequest({ step: "resume" })
      .then((value) => {
        if (!live || generation !== interaction.current) return;
        if (value.challengePending) {
          setMode(value.mode);
          setChallenge(value.challengeID);
        }
      })
      .catch(() => {
        if (live && generation === interaction.current)
          setMessage("Account service unavailable. Try again later.");
      })
      .finally(() => {
        if (live && generation === interaction.current && !pending.current)
          setBusy(false);
      });
    return () => {
      live = false;
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!busy)
      dialog.current
        ?.querySelector<HTMLInputElement>(
          "input:not([type=checkbox]):not(:disabled)",
        )
        ?.focus();
  }, [busy, mode, challenge]);
  async function change(next: string) {
    if (pending.current) return;
    interaction.current++;
    pending.current = true;
    setBusy(true);
    try {
      await accountRequest({ step: "cancel" });
      setChallenge("");
      setCode("");
      setPassword("");
      setMessage("");
      setMode(next);
    } catch {
      setMessage("Account service unavailable. Try again later.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    interaction.current++;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const value = await accountRequest(
        challenge
          ? { step: "verify", challengeID: challenge, code }
          : { step: "begin", mode, email, password },
      );
      if (!mounted.current) return;
      setPassword("");
      setCode("");
      if (value.step === "verify") setChallenge(value.challengeID);
      else if (value.step === "signed-in") onVerified(value);
      else {
        setChallenge("");
        setMode("sign-in");
        setMessage(
          value.step === "registered"
            ? "Account created. Sign in with a fresh email code."
            : "Password reset. Sign in with a fresh email code.",
        );
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : "";
      const [code, retry] = raw.split(" · Retry-After: ");
      const messages: Record<string, string> = {
        "invalid-email-or-password":
          "Use a valid email and a password of 12–256 characters.",
        "invalid-product-credentials": "The email or password is incorrect.",
        "invalid-or-expired-email-code":
          "The email code is incorrect or expired.",
        "invalid-email-code": "Enter the email code using 6–10 digits.",
        "email-code-request-required":
          "Request a fresh email code before verifying.",
        "wait-and-retry": "Too many attempts. Please try again later.",
        "product-account-not-authorized":
          "This account request could not be completed. Return to Sign in or Reset password.",
        "email-code-unavailable":
          "The verification email could not be sent. Please try again later.",
      };
      setMessage(
        t(messages[code] || "Account service unavailable. Try again later.") +
          (retry ? " · " + t("Server retry time") + ": " + retry : ""),
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="account-dialog"
      aria-labelledby="account-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        className="account-close"
        onClick={onClose}
        aria-label={t("Close")}
      >
        ×
      </button>
      <small>ADIGUNFIFA2027</small>
      <h2 id="account-title">
        {t(
          challenge
            ? "Verify email code"
            : mode === "register"
              ? "Create account"
              : mode === "reset-password"
                ? "Reset password"
                : "Sign in",
        )}
      </h2>
      <form onSubmit={submit}>
        {challenge ? (
          <label>
            {t("Email code")}
            <input
              autoFocus
              aria-label={t("Email code")}
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6,10}"
              value={code}
              disabled={busy}
              onChange={(event) => setCode(event.target.value)}
              required
            />
          </label>
        ) : (
          <>
            <label>
              {t("Email")}
              <input
                autoFocus
                type="email"
                autoComplete="email"
                value={email}
                disabled={busy}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
                required
              />
            </label>
            <label>
              {t(mode === "reset-password" ? "New password" : "Password")}
              <input
                type={visible ? "text" : "password"}
                autoComplete={
                  mode === "sign-in" ? "current-password" : "new-password"
                }
                minLength={12}
                maxLength={256}
                value={password}
                disabled={busy}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <label className="account-visible">
              <input
                type="checkbox"
                checked={visible}
                disabled={busy}
                onChange={(event) => setVisible(event.target.checked)}
              />
              {t("Show password")}
            </label>
          </>
        )}
        <p role="status" aria-live="polite">
          {t(message)}
        </p>
        <button className="primary" disabled={busy}>
          {t(
            busy
              ? "Please wait…"
              : challenge
                ? "Verify email code"
                : mode === "sign-in"
                  ? "Sign in"
                  : mode === "register"
                    ? "Create account"
                    : "Reset password",
          )}
        </button>
      </form>
      <div className="account-actions">
        {challenge || mode !== "sign-in" ? (
          <button disabled={busy} onClick={() => change("sign-in")}>
            {t("Back")}
          </button>
        ) : (
          <>
            <button disabled={busy} onClick={() => change("register")}>
              {t("Create account")}
            </button>
            <button disabled={busy} onClick={() => change("reset-password")}>
              {t("Forgot password?")}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
