import PrivateProfile from "./PrivateProfile";
import { createContext, useContext } from "react";
import { getPreferences, translate } from "../locale.js";
export const AccountSessionContext = createContext<{
  email: string;
  signOut: () => void;
} | null>(null);
export default function AccountProfile() {
  const session = useContext(AccountSessionContext);
  if (!session) return null;
  const t = (text: string) => translate(text, getPreferences().language);
  return (
    <section className="settings-card">
      <h2>{t("Account")}</h2>
      <p>{session.email}</p>
      <PrivateProfile />
      <button className="outline" onClick={session.signOut}>
        {t("Sign out")}
      </button>
    </section>
  );
}
