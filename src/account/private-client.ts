import { accountsEnabled, ownerFence } from "./owner.js";
export const privateDataEnabled =
  accountsEnabled &&
  (import.meta as any).env?.VITE_FIFA_PRIVATE_DATA === "true";
export async function privateRequest(
  kind: "projects" | "profile" | "avatar",
  body: object,
) {
  const fence = ownerFence();
  fence.assert();
  if (!fence.identityEpoch) throw Error("Account verification required");
  if (!privateDataEnabled)
    throw Error("Private cloud services are not connected.");
  const response = await fetch("/api/account/" + kind, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Account-Epoch": fence.identityEpoch,
    },
    body: JSON.stringify(body),
  });
  fence.assert();
  if (response.status === 401) {
    dispatchEvent(new Event("adigun-account-invalid"));
    throw Error("Account verification required");
  }
  const value = await response.json();
  fence.assert();
  if (value.error === "account-changed") {
    dispatchEvent(new Event("adigun-account-invalid"));
    throw Error("Account verification required");
  }
  if (!response.ok)
    throw Error(
      value.error === "revision-conflict"
        ? "This project changed in another tab. Reload before saving."
        : value.error === "invalid-image" || value.error === "image-too-large"
          ? "Choose a PNG, JPEG or WebP image up to 256 KB."
          : "Private cloud operation failed. Your saved work is unchanged.",
    );
  return value;
}
export async function uploadAvatar(file: File) {
  const fence = ownerFence();
  fence.assert();
  if (file.size > 262144)
    throw Error("Choose a PNG, JPEG or WebP image up to 256 KB.");
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    const valid = bitmap.width <= 4096 && bitmap.height <= 4096;
    bitmap.close();
    fence.assert();
    if (!valid) throw Error("Choose an image up to 4096 × 4096 pixels.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  fence.assert();
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768)
    binary += String.fromCharCode(...bytes.slice(i, i + 32768));
  return privateRequest("avatar", { operation: "upload", data: btoa(binary) });
}
export function cloudContent(content: any) {
  return { ...content, project: { ...content.project, destination: "cloud" } };
}
