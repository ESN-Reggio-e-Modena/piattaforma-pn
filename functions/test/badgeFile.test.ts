// Badge da Canva: nomi inventati, immagini generate al momento.
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { badgeInWebp } from "../src/lib/convertiBadge.js";
import { raggruppaBadge } from "../src/lib/badgeFile.js";

describe("raggruppaBadge", () => {
  it("cartella per persona con Fronte/Retro, con il nome nel file, con 1/2, o file sciolti", () => {
    const { persone, ignorati } = raggruppaBadge([
      "Mario Rossi/Fronte.png", "Mario Rossi/Retro.png",
      "Anna Bianchi/Anna Bianchi - Fronte.png", "Anna Bianchi/Anna Bianchi - Retro.png",
      "Luca Verdi/1.png", "Luca Verdi/2.png",
      "Zoe Neri - Fronte.png", "Zoe Neri - Retro.png",
      "Paola Gialli/Pagina 1.jpg",
      "__MACOSX/._x.png", ".DS_Store", "avanzo.zip", "note.txt",
    ]);
    const per = Object.fromEntries(persone.map((p) => [p.nome, p]));
    expect(Object.keys(per).sort()).toEqual(["Anna Bianchi", "Luca Verdi", "Mario Rossi", "Paola Gialli", "Zoe Neri"]);
    expect(per["Mario Rossi"]).toMatchObject({ fronte: "Mario Rossi/Fronte.png", retro: "Mario Rossi/Retro.png", dubbi: [] });
    expect(per["Anna Bianchi"]).toMatchObject({ fronte: "Anna Bianchi/Anna Bianchi - Fronte.png", retro: "Anna Bianchi/Anna Bianchi - Retro.png", dubbi: [] });
    expect(per["Zoe Neri"]).toMatchObject({ fronte: "Zoe Neri - Fronte.png", retro: "Zoe Neri - Retro.png" });
    // senza parole del lato: l'ordine decide e viene segnalato
    expect(per["Luca Verdi"]).toMatchObject({ fronte: "Luca Verdi/1.png", retro: "Luca Verdi/2.png" });
    expect(per["Luca Verdi"]!.dubbi).toHaveLength(2);
    expect(per["Paola Gialli"]).toMatchObject({ fronte: "Paola Gialli/Pagina 1.jpg" });
    expect(per["Paola Gialli"]!.retro).toBeUndefined();
    expect(ignorati).toEqual(["note.txt"]);
  });
  it("zip esportati come «10_Nome Cognome» con Fronte.png e Retro.png: il numero davanti non fa parte del nome", () => {
    const { persone } = raggruppaBadge(["Gruppo/10_Mario Rossi/Fronte.png", "Gruppo/10_Mario Rossi/Retro.png", "Gruppo/8_Anna De Luca/Fronte.png", "Gruppo/8_Anna De Luca/Retro.png"]);
    expect(persone.map((p) => p.nome)).toEqual(["Anna De Luca", "Mario Rossi"]);
    expect(persone[1]).toMatchObject({ fronte: "Gruppo/10_Mario Rossi/Fronte.png", retro: "Gruppo/10_Mario Rossi/Retro.png", dubbi: [] });
  });
  it("lati doppi: usa il primo e lo segnala", () => {
    const [p] = raggruppaBadge(["Mario Rossi/Fronte.png", "Mario Rossi/Fronte (2).png"]).persone;
    expect(p!.fronte).toMatch(/^Mario Rossi\/Fronte/);
    expect(p!.dubbi.join()).toContain("due file");
  });
});

describe("badgeInWebp", () => {
  it("converte un PNG in WebP largo 1000 px", async () => {
    const png = await sharp({ create: { width: 400, height: 600, channels: 3, background: "#c00" } }).png().toBuffer();
    const meta = await sharp(await badgeInWebp(png)).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(1000);
  });
});
