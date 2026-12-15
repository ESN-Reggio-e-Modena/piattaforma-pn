// Pagina /accesso: verifica il codice del link, fa scegliere la password, poi entra nell'area.
import { confirmPasswordReset, signInWithEmailAndPassword, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "../lib/firebase";

const testi = JSON.parse(document.getElementById("testi-accesso")!.textContent!) as Record<string, { it: string; en: string }>;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const testo = (k: string) => (document.documentElement.getAttribute("data-lang") === "en" ? testi[k].en : testi[k].it).replace(/<[^>]*>/g, "");
const messaggio = (k: string) => { $("msg").textContent = k ? testo(k) : ""; $("msg").className = k ? "msg err" : "msg"; };

const parametri = new URLSearchParams(location.search);
const modo = parametri.get("mode"), codice = parametri.get("oobCode") ?? "";
const continua = parametri.get("continueUrl");

const scaduto = () => { $("caricamento").hidden = true; $("scaduto").hidden = false; };

(async () => {
  // "verifyEmail" e simili non li usiamo: si va all'area
  if (modo !== "resetPassword" || !codice) { location.replace("/area"); return; }
  let email: string;
  try { email = await verifyPasswordResetCode(auth, codice); } catch { scaduto(); return; }
  $("account-email").textContent = email;
  $<HTMLInputElement>("email-nascosta").value = email; // aiuta i gestori di password a salvarla
  $("caricamento").hidden = true; $("f-scegli").hidden = false; $("pw1").focus();

  $("f-scegli").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p1 = $<HTMLInputElement>("pw1").value, p2 = $<HTMLInputElement>("pw2").value;
    if (p1.length < 8) return messaggio("password-corta");
    if (p1 !== p2) return messaggio("password-diverse");
    const b = (e.target as HTMLFormElement).querySelector("button") as HTMLButtonElement;
    b.disabled = true; messaggio("");
    try {
      await confirmPasswordReset(auth, codice, p1); // aprire il link conferma anche l'email
      await signInWithEmailAndPassword(auth, email, p1);
      location.replace(continua && new URL(continua, location.origin).origin === location.origin ? continua : "/area");
    } catch (er) {
      const c = (er as { code?: string }).code ?? "";
      if (c === "auth/weak-password" || c === "auth/password-does-not-meet-requirements") messaggio("password-corta");
      else if (c === "auth/expired-action-code" || c === "auth/invalid-action-code") scaduto();
      else messaggio("errore-rete");
      b.disabled = false;
    }
  });
})();
