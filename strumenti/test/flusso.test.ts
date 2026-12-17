// Il flusso di lavoro per chi non è programmatore: cosa non si salva, nomi dei rami, messaggi, consigli, e gli hook di Git come li lancia Git.
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  AUTORIZZATI_SU_MAIN, consiglio, fileDaFermare, leggiTestoSicuro, loginDa, motivoContenutoVietato, motivoFileVietato, nomeRamo, problemaMessaggio,
  puoPubblicareSuMain, ramoProtetto,
} from "../flusso/regole.mjs";

describe("file che non vanno mai salvati", () => {
  it("dati personali e fogli di calcolo", () => {
    for (const p of ["iscritti.xlsx", "dati/lista.csv", "badge/x/fronte.webp", "private/badges.json", "public/b/uno.html", "vecchio.XLS"]) {
      expect(motivoFileVietato(p), p).toBeTruthy();
    }
  });
  it("segreti e file generati", () => {
    for (const p of ["functions/.env", ".env.local", "chiavi/chiave-deploy.json", "service-account.json", "a/b.pem", "app/dist/index.html", "node_modules/x/y.js", "app/node_modules", "functions/lib/index.js", "functions/.vitest/json/output.json", ".DS_Store"]) {
      expect(motivoFileVietato(p), p).toBeTruthy();
    }
  });
  it("l'unico .env ammesso e i file normali passano", () => {
    for (const p of ["docs/GUIDA-LAVORO.md", "app/src/pages/area.astro", "comunicazione/materiali/survival-guide.pdf", "app/public/gioco/icon-192.png", "comunicazione/contenuti/home.yaml"]) {
      expect(motivoFileVietato(p), p).toBeNull();
    }
  });
  it(".env.example (solo nomi di variabili, nessun valore segreto) è ammesso; ogni altro .env resta vietato", () => {
    expect(motivoFileVietato(".env.example")).toBeNull();
    for (const p of [".env", ".env.production", ".env.example.local", "functions/.env.pn-2027-prod", "functions/.env.example", "app/.env.example"]) expect(motivoFileVietato(p), p).toBeTruthy();
  });
  it(".env.example è controllato anche nel contenuto: una chiave Google al suo interno ferma il salvataggio", () => {
    expect(motivoContenutoVietato(".env.example", "PUBLIC_FIREBASE_API_KEY=" + "AIza" + "x".repeat(35))).toMatch(/chiave/);
    expect(motivoContenutoVietato(".env.example", "PUBLIC_AMBIENTE=locale\n")).toBeNull();
  });
  it("capisce anche i percorsi di Windows", () => {
    expect(motivoFileVietato("badge\\x\\fronte.webp")).toBeTruthy();
  });
  it("elenca solo quelli da fermare", () => {
    expect(fileDaFermare(["a.ts", "b.xlsx", "c.md"]).map((x: { percorso: string }) => x.percorso)).toEqual(["b.xlsx"]);
  });
});

describe("segreti dentro i file di testo", () => {
  // gli esempi si costruiscono a pezzi: scritti interi, questo stesso file verrebbe fermato dal controllo
  const INIZIO = "-----BEGIN ";
  it("riconosce chiavi private e token", () => {
    expect(motivoContenutoVietato("x.json", '{"private' + '_key": "' + INIZIO + 'PRIVATE KEY-----"}')).toMatch(/credenziali|chiave/);
    expect(motivoContenutoVietato("x.ts", "const k = `" + INIZIO + "RSA PRIVATE KEY-----`")).toMatch(/chiave privata/);
    expect(motivoContenutoVietato("x.mjs", "ghp" + "_" + "a".repeat(36))).toMatch(/GitHub/);
  });
  it("il testo normale e le immagini passano", () => {
    expect(motivoContenutoVietato("x.ts", "export const ciao = 'mondo';")).toBeNull();
    expect(motivoContenutoVietato("foto.webp", INIZIO + "PRIVATE KEY-----")).toBeNull();   // i binari non si leggono
  });
});

describe("lettura sicura", () => {
  it("un file che non si può leggere (cartella, collegamento) non è un errore: non c'è nulla da controllare", () => {
    expect(leggiTestoSicuro(() => { throw new Error("EISDIR"); }, "x")).toBeNull();
    expect(leggiTestoSicuro(() => "ciao", "x")).toBe("ciao");
  });
});

describe("messaggio di salvataggio", () => {
  it("accetta una frase che spiega cosa è cambiato", () => {
    expect(problemaMessaggio("Corretto il testo del programma di sabato")).toBeNull();
  });
  it("rifiuta messaggi vuoti, corti o generici", () => {
    expect(problemaMessaggio("")).toMatch(/corto/);
    expect(problemaMessaggio("fix")).toMatch(/corto/);
    expect(problemaMessaggio("aggiornamento")).toMatch(/generico/);
    expect(problemaMessaggio(undefined)).toMatch(/corto/);
  });
  it("lascia passare i messaggi automatici di Git", () => {
    expect(problemaMessaggio("Merge branch 'main' into lavoro/x")).toBeNull();
    expect(problemaMessaggio("Revert \"qualcosa\"")).toBeNull();
  });
});

describe("nome del ramo", () => {
  it("toglie accenti e simboli e usa il prefisso lavoro/", () => {
    expect(nomeRamo("Correggo il programma di sabato!")).toBe("lavoro/correggo-il-programma-di-sabato");
    expect(nomeRamo("  È già così  ")).toBe("lavoro/e-gia-cosi");
  });
  it("accorcia i nomi lunghi senza finire con un trattino", () => {
    const n = nomeRamo("a".repeat(30) + " " + "b".repeat(30))!;
    expect(n.length).toBeLessThanOrEqual("lavoro/".length + 40);
    expect(n.endsWith("-")).toBe(false);
  });
  it("senza parole utili non c'è nome", () => {
    expect(nomeRamo("")).toBeNull();
    expect(nomeRamo("!!!")).toBeNull();
    expect(nomeRamo(undefined)).toBeNull();
  });
});

describe("rami protetti e consigli", () => {
  it("main è protetto, gli altri no", () => {
    expect(ramoProtetto("main")).toBe(true);
    expect(ramoProtetto("lavoro/x")).toBe(false);
  });
  const base = { ramo: "lavoro/x", modifiche: 0, avanti: 0, dietro: 0, pubblicato: true };
  it("su main dice di iniziare un lavoro nuovo", () => {
    expect(consiglio({ ...base, ramo: "main" }).join(" ")).toContain("npm run nuovo");
  });
  it("con modifiche non salvate dice di salvare", () => {
    expect(consiglio({ ...base, modifiche: 2 }).join(" ")).toMatch(/2 file modificati.*npm run salva/s);
    expect(consiglio({ ...base, modifiche: 1 }).join(" ")).toContain("1 file modificato");
  });
  it("con salvataggi non pubblicati dice di pubblicare", () => {
    expect(consiglio({ ...base, avanti: 3 }).join(" ")).toContain("3 salvataggi non ancora pubblicati");
    expect(consiglio({ ...base, avanti: 1 }).join(" ")).toContain("1 salvataggio non ancora pubblicato");
    expect(consiglio({ ...base, avanti: 3 }).join(" ")).toContain("npm run pubblica");
    expect(consiglio({ ...base, pubblicato: false }).join(" ")).toContain("npm run pubblica");
  });
  it("a lavoro pubblicato rimanda alla richiesta di unione, e segnala le novità di main", () => {
    expect(consiglio(base).join(" ")).toMatch(/Pull Request/);
    expect(consiglio({ ...base, dietro: 4 }).join(" ")).toContain("npm run aggiorna");
  });
});

describe("chi può pubblicare direttamente su main", () => {
  const LIA = { nome: "LiaBianchi", email: "1001+LiaBianchi@users.noreply.github.com" };
  const MARCO = { nome: "Marco Rossi", email: "marco.rossi@example.com" };
  const ESTRANEO = { nome: "Estraneo", email: "estraneo@example.com" };
  const SOLO_LORO = ["LiaBianchi", "MarcoRossi"];
  it("oggi possono tutti (il jolly «*»), anche chi ha un'identità vuota", () => {
    expect(AUTORIZZATI_SU_MAIN).toEqual(["*"]);
    for (const p of [LIA, MARCO, ESTRANEO, { nome: "", email: "" }, undefined]) expect(puoPubblicareSuMain(p)).toBe(true);
  });
  it("con un elenco di persone si riconoscono dall'email noreply di GitHub, anche con un nome diverso in Git", () => {
    expect(puoPubblicareSuMain({ nome: "Lia", email: LIA.email }, SOLO_LORO)).toBe(true);
    expect(loginDa(LIA)).toBe("liabianchi");
  });
  it("con un elenco di persone si riconoscono dal nome in Git, senza badare a maiuscole e spazi, anche con un'altra email", () => {
    expect(puoPubblicareSuMain(MARCO, SOLO_LORO)).toBe(true);
    expect(puoPubblicareSuMain({ nome: "MARCOROSSI", email: "altra@example.com" }, SOLO_LORO)).toBe(true);
    expect(puoPubblicareSuMain({ nome: "liabianchi", email: "" }, SOLO_LORO)).toBe(true);
  });
  it("con un elenco di persone gli altri no, e un nome simile non basta", () => {
    expect(puoPubblicareSuMain(ESTRANEO, SOLO_LORO)).toBe(false);
    expect(puoPubblicareSuMain({ nome: "LiaBianchi2", email: "999+LiaBianchi2@users.noreply.github.com" }, SOLO_LORO)).toBe(false);
    expect(puoPubblicareSuMain({ nome: "", email: "" }, SOLO_LORO)).toBe(false);
    expect(puoPubblicareSuMain(undefined, SOLO_LORO)).toBe(false);
  });
  it("l'elenco si può cambiare", () => {
    expect(puoPubblicareSuMain({ nome: "Nuova Persona", email: "" }, ["NuovaPersona"])).toBe(true);
  });
  it("su main un autorizzato riceve consigli per salvare e pubblicare, non l'invito a cambiare ramo", () => {
    const base = { ramo: "main", modifiche: 0, avanti: 0, dietro: 0, pubblicato: true, autorizzato: true };
    expect(consiglio({ ...base, modifiche: 2 }).join(" ")).toMatch(/2 file modificati non ancora salvati.*npm run salva/s);
    expect(consiglio({ ...base, avanti: 1 }).join(" ")).toMatch(/1 salvataggio non ancora pubblicato.*npm run pubblica/s);
    expect(consiglio(base).join(" ")).toContain("Tutto è salvato e pubblicato");
    expect(consiglio({ ...base, dietro: 3 }).join(" ")).toContain("npm run aggiorna");
    expect(consiglio({ ...base, autorizzato: false }).join(" ")).toContain("qui non si lavora");
  });
});

describe("hook di Git, lanciati come li lancia Git", () => {
  const hook = fileURLToPath(new URL("../flusso/hook.mjs", import.meta.url));
  const lancia = (nome: string, opzioni: { input?: string; args?: string[]; env?: Record<string, string> } = {}) =>
    spawnSync("node", [hook, nome, ...(opzioni.args ?? [])], { input: opzioni.input ?? "", encoding: "utf8", env: { ...process.env, PN_PUBBLICA: "", PN_IDENTITA: "Estraneo|estraneo@example.com", ...opzioni.env } });

  it("pre-push lascia pubblicare su main a chiunque, finché l'elenco è «tutti»", () => {
    expect(lancia("pre-push", { input: "refs/heads/main abc refs/heads/main def\n" }).status).toBe(0);
  });
  it("pre-push ferma il push su main di chi non è nell'elenco, quando l'elenco è limitato a delle persone", () => {
    const r = lancia("pre-push", { input: "refs/heads/lavoro/x abc123 refs/heads/main def456\n", env: { PN_AUTORIZZATI: "LiaBianchi,MarcoRossi" } });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("npm run pubblica");
  });
  it("pre-push lascia passare i rami di lavoro", () => {
    expect(lancia("pre-push", { input: "refs/heads/lavoro/x abc123 refs/heads/lavoro/x 0000\n" }).status).toBe(0);
  });
  it("con l'elenco limitato, pre-push lascia pubblicare su main a Lia e a Marco", () => {
    const riga = "refs/heads/main abc refs/heads/main def\n", limitato = { PN_AUTORIZZATI: "LiaBianchi,MarcoRossi" };
    expect(lancia("pre-push", { input: riga, env: { ...limitato, PN_IDENTITA: "LiaBianchi|1001+LiaBianchi@users.noreply.github.com" } }).status).toBe(0);
    expect(lancia("pre-push", { input: riga, env: { ...limitato, PN_IDENTITA: "Marco Rossi|marco.rossi@example.com" } }).status).toBe(0);
  });
  it("pre-push lascia pubblicare su main a chi lo dichiara (PN_PUBBLICA=si)", () => {
    expect(lancia("pre-push", { input: "refs/heads/main abc refs/heads/main def\n", env: { PN_PUBBLICA: "si" } }).status).toBe(0);
  });
  it("commit-msg ferma i messaggi troppo corti e accetta quelli buoni", () => {
    const dir = mkdtempSync(join(tmpdir(), "pn-hook-"));
    const f = join(dir, "MSG");
    writeFileSync(f, "fix\n");
    expect(lancia("commit-msg", { args: [f] }).status).toBe(1);
    writeFileSync(f, "Corretto il testo del programma di sabato\n\n# commento di Git\n");
    expect(lancia("commit-msg", { args: [f] }).status).toBe(0);
  });
});
