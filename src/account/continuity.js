// Deny-only continuity metadata. None of these values grants authentication:
// the Worker still verifies its sealed cookie, provider and product session.
export const acceptedEpochKey = "adigunfifa2027:account:accepted-epoch";
export const signedOutKey = "adigunfifa2027:account:signed-out";
const epochCookie = "__Host-adigunfifa2027-continuity";
const denyCookie = "__Host-adigunfifa2027-local-signout";
const validEpoch = (value) =>
  typeof value === "string" && /^[A-Za-z0-9._-]{1,128}$/.test(value);
function readCookie(name) {
  try {
    return (
      document.cookie
        .split(";")
        .map((value) => value.trim())
        .find((value) => value.startsWith(name + "="))
        ?.slice(name.length + 1) || null
    );
  } catch {
    return null;
  }
}
function writeCookie(name, value, age) {
  try {
    document.cookie =
      name + "=" + value + "; Path=/; Secure; SameSite=Strict; Max-Age=" + age;
  } catch {}
}
export function acceptedEpoch() {
  let value;
  try {
    value = localStorage.getItem(acceptedEpochKey);
  } catch {}
  if (!validEpoch(value)) value = readCookie(epochCookie);
  return validEpoch(value) ? value : null;
}
export function locallySignedOut() {
  let denied = false;
  try {
    denied = localStorage.getItem(signedOutKey) === "1";
  } catch {}
  return denied || readCookie(denyCookie) === "1";
}
export function denyLocalRestore() {
  try {
    localStorage.removeItem(acceptedEpochKey);
  } catch {}
  try {
    localStorage.setItem(signedOutKey, "1");
  } catch {}
  writeCookie(denyCookie, "1", 31536000);
  writeCookie(epochCookie, "", 0);
}
export function acceptVerifiedEpoch(epoch) {
  if (!validEpoch(epoch)) throw Error("Account verification required");
  // Only called after an explicit fresh-code verified response. Removing an old
  // record first prevents quota failure from retaining a previous identity.
  try {
    localStorage.removeItem(acceptedEpochKey);
    localStorage.setItem(acceptedEpochKey, epoch);
  } catch {}
  writeCookie(epochCookie, epoch, 31536000);
  try {
    localStorage.removeItem(signedOutKey);
  } catch {}
  writeCookie(denyCookie, "", 0);
}

export const guestConsentKey = "adigunfifa2027:account:guest-continuity";
const guestConsentCookie = "__Host-adigunfifa2027-guest-continuity";
export function acceptedGuest() {
  let value;
  try {
    value = localStorage.getItem(guestConsentKey);
  } catch {}
  value ||= readCookie(guestConsentCookie);
  return typeof value === "string" && /^[a-f0-9-]{36}$/i.test(value)
    ? value
    : null;
}
export function acceptGuest(continuityID) {
  if (
    typeof continuityID !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(continuityID)
  )
    throw Error("Trial verification required");
  try {
    localStorage.setItem(guestConsentKey, continuityID);
  } catch {}
  writeCookie(guestConsentCookie, continuityID, 31536000);
}
export function retireGuest() {
  try {
    localStorage.removeItem(guestConsentKey);
  } catch {}
  writeCookie(guestConsentCookie, "", 0);
}
