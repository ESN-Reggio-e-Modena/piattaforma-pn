import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { leggiManifesto } from "../../genera/manifesto.js";
import { chiaviNonUsate, unisciTesti } from "../../genera/testi.js";
import { creaRadiceFinta } from "./fixture.js";

const cartella = () => mkdtempSync(join(tmpdir(), "pn-testi-"));
const scrivi = (radice: string, rel: string, testo: string) => {
  const file = join(radice, rel);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, testo);
};

describe("testi", () => {
  it("l'edizione vince, il default del modulo riempie solo le chiavi mancanti", () => {
    const radice = creaRadiceFinta();
    const base = cartella(), edizione = cartella(), uscita = cartella();
    scrivi(base, "area.yaml", "comune:\n  it: Base\n  en: Base\nsolo-base:\n  it: Base\n  en: Base\n");
    scrivi(edizione, "area.yaml", "comune:\n  it: Edizione\n  en: Edition\n");
    writeFileSync(
      join(radice, "moduli", "prova", "testi.yaml"),
      "prova-titolo:\n  it: Prova\n  en: Test\ncomune:\n  it: Modulo\n  en: Module\n",
    );
    const modulo = leggiManifesto(join(radice, "moduli", "prova"));
    const esito = unisciTesti({ base, edizione, moduli: [modulo], uscita });
    const area = parse(readFileSync(join(uscita, "area.yaml"), "utf8")) as Record<string, { it: string }>;
    expect(area.comune.it).toBe("Edizione");
    expect(area["solo-base"].it).toBe("Base");
    expect(area["prova-titolo"].it).toBe("Prova");
    expect(esito.chiavi).toEqual(expect.arrayContaining(["comune", "solo-base", "prova-titolo"]));
  });

  it("segnala le chiavi di area.yaml non citate dall'app", () => {
    const testi = { usata: {}, nonUsata: {} };
    expect(chiaviNonUsate(testi, ['const x = t("area.yaml", "usata");'])).toEqual(["nonUsata"]);
  });

  it("riconosce le chiavi costruite con un pezzo di template", () => {
    const testi = { "colazione-sab": {}, "pacchetto-pre-1": {}, altra: {} };
    const sorgenti = ["const k = `colazione-${giorno}`;", "const p = `pacchetto-${codice}`;"];
    expect(chiaviNonUsate(testi, sorgenti)).toEqual(["altra"]);
  });

  it("rifiuta un testi.yaml che non è una mappa", () => {
    const radice = creaRadiceFinta();
    writeFileSync(join(radice, "moduli", "prova", "testi.yaml"), "- non\n- una mappa\n");
    const modulo = leggiManifesto(join(radice, "moduli", "prova"));
    expect(() => unisciTesti({ base: cartella(), edizione: cartella(), moduli: [modulo], uscita: cartella() })).toThrow(
      "deve essere una mappa chiave → testo",
    );
  });
});
