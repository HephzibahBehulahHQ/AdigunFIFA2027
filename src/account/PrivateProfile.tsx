import { useEffect, useRef, useState } from "react";
import { ownerFence } from "./owner.js";
import {
  privateDataEnabled,
  privateRequest,
  uploadAvatar,
} from "./private-client";
import { getPreferences, translate } from "../locale.js";
export default function PrivateProfile() {
  const [profile, setProfile] = useState<any>(null),
    [name, setName] = useState(""),
    [photo, setPhoto] = useState("");
  const [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [saving, setSaving] = useState(false),
    [message, setMessage] = useState("");
  const fence = useRef(ownerFence()),
    pending = useRef(false),
    input = useRef<HTMLInputElement>(null);
  const t = (text: string) => translate(text, getPreferences().language);
  async function photoFromServer() {
    const value = await privateRequest("avatar", { operation: "read" });
    fence.current.assert();
    if (!value.avatar) {
      setPhoto("");
      return;
    }
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(value.avatar.mime) ||
      typeof value.avatar.data !== "string" ||
      value.avatar.data.length > 349528 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(value.avatar.data)
    )
      throw Error("Profile image could not be loaded.");
    setPhoto("data:" + value.avatar.mime + ";base64," + value.avatar.data);
  }
  async function load() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const value = await privateRequest("profile", { operation: "read" });
      fence.current.assert();
      setProfile(value.profile);
      setName(value.profile?.displayName || "");
      await photoFromServer();
    } catch (error) {
      if (fence.current.current())
        setMessage(
          error instanceof Error
            ? error.message
            : "Profile could not be loaded.",
        );
    } finally {
      pending.current = false;
      if (fence.current.current()) setBusy(false);
    }
  }
  useEffect(() => {
    if (privateDataEnabled) load();
  }, []);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setSaving(true);
    setMessage("");
    let committed = false;
    try {
      fence.current.assert();
      const avatarPath = file
        ? (await uploadAvatar(file)).avatarPath
        : profile?.avatarPath || null;
      fence.current.assert();
      const value = await privateRequest("profile", {
        operation: "save",
        revision: profile?.revision || 0,
        displayName: name.trim(),
        avatarPath,
      });
      fence.current.assert();
      if (
        !value.profile ||
        typeof value.profile.displayName !== "string" ||
        !Number.isSafeInteger(value.profile.revision) ||
        value.profile.revision < 1
      )
        throw Error("Profile could not be saved.");
      committed = true;
      setProfile(value.profile);
      setName(value.profile.displayName);
      setFile(null);
      if (input.current) input.current.value = "";
      setMessage("Profile saved.");
      await photoFromServer();
    } catch (error) {
      if (fence.current.current())
        setMessage(
          committed
            ? "Profile saved. Its image could not be loaded."
            : error instanceof Error
              ? error.message
              : "Profile could not be saved.",
        );
    } finally {
      pending.current = false;
      if (fence.current.current()) {
        setBusy(false);
        setSaving(false);
      }
    }
  }
  if (!privateDataEnabled) return null;
  return (
    <form className="private-profile" onSubmit={save}>
      {photo && (
        <img className="private-avatar" src={photo} alt={t("Profile image")} />
      )}
      <label>
        {t("Account display name")}
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
        />
      </label>
      <label>
        {t("Private profile image")}
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
        />
      </label>
      <p>
        {t(
          "PNG, JPEG or WebP, up to 256 KB and 4096 × 4096 pixels. Your image is private to your verified account.",
        )}
      </p>
      <p role="status">{t(message)}</p>
      <button className="outline" disabled={busy}>
        {t(saving ? "Saving…" : "Save profile")}
      </button>
      <button type="button" className="outline" disabled={busy} onClick={load}>
        {t("Reload profile")}
      </button>
    </form>
  );
}
