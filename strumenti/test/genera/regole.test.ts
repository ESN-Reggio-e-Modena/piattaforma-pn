import { describe, expect, it } from "vitest";
import { SEGNAPOSTO, componiRegole } from "../../genera/regole.js";

const SORGENTE = `rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    ${SEGNAPOSTO}
    match /{document=**} { allow read, write: if false; }
  }
}`;

const FINALE = "match /{document=**} { allow read, write: if false; }";

describe("composizione delle regole", () => {
  it("senza frammenti toglie il segnaposto e lascia la regola finale", () => {
    const risultato = componiRegole(SORGENTE, []);
    expect(risultato).not.toContain(SEGNAPOSTO);
    expect(risultato).toContain(FINALE);
  });

  it("mette il frammento prima della regola finale, con il nome del modulo", () => {
    const frammento = "match /prova/{id} { allow read: if iscritto(); }";
    const risultato = componiRegole(SORGENTE, [{ id: "prova", testo: frammento }]);
    expect(risultato).toContain("// modulo: prova");
    expect(risultato).toContain(frammento);
    expect(risultato.indexOf(frammento)).toBeLessThan(risultato.indexOf(FINALE));
  });

  it("rifiuta un file senza segnaposto", () => {
    expect(() => componiRegole("service cloud.firestore {}", [])).toThrow(
      "manca il segnaposto // @@MODULI@@ nel file delle regole",
    );
  });

  it("rifiuta un frammento che apre tutto con match /{document=**}", () => {
    const frammento = "match /{document=**} { allow read, write: if true; }";
    expect(() => componiRegole(SORGENTE, [{ id: "prova", testo: frammento }])).toThrow(
      "il frammento di «prova» non può contenere la regola «match /{document=**}»",
    );
  });

  it("rifiuta un frammento con if true", () => {
    const frammento = "match /prova/{id} { allow read: if true; }";
    expect(() => componiRegole(SORGENTE, [{ id: "prova", testo: frammento }])).toThrow(
      "il frammento di «prova» contiene «if true»",
    );
  });

  it("rifiuta un frammento che ripete l'intestazione del file", () => {
    for (const frammento of ["rules_version = '2';", "service cloud.firestore { }"]) {
      expect(() => componiRegole(SORGENTE, [{ id: "prova", testo: frammento }])).toThrow(
        "il frammento di «prova» non deve ripetere l'intestazione del file",
      );
    }
  });

  it("rifiuta una wildcard ricorsiva anche con un altro nome", () => {
    const frammento = "match /{x=**} { allow read: if iscritto(); }";
    expect(() => componiRegole(SORGENTE, [{ id: "prova", testo: frammento }])).toThrow(
      "non può contenere una wildcard ricorsiva",
    );
  });

  it("rifiuta una condizione sempre vera con parentesi o confronto", () => {
    for (const [condizione, messaggio] of [
      ["if (true)", "if true"],
      ["if 1 == 1", "condizione sempre vera"],
    ] as const) {
      const frammento = `match /prova/{id} { allow read: ${condizione}; }`;
      expect(() => componiRegole(SORGENTE, [{ id: "prova", testo: frammento }])).toThrow(messaggio);
    }
  });

  it("non scambia per pericoloso un commento con if true", () => {
    const frammento = "// vietato usare if true\nmatch /prova/{id} { allow read: if iscritto(); }";
    expect(() => componiRegole(SORGENTE, [{ id: "prova", testo: frammento }])).not.toThrow();
  });
});