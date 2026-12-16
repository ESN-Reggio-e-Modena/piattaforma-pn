// Client dei moduli accesi: il generatore importa solo i moduli con app/modulo.ts.
import { MODULI } from "../../../../generato/moduli-clienti.generati";
import type { Fs } from "./liveArea";

type Testo = (chiave: string) => string;
type Esc = (v: unknown) => string;

export type ModuloClient = {
  avvia?: () => void;
  caricaBadge?: (p: Record<string, any>, gruppo: string) => Promise<void>;
  htmlAlloggio?: (p: Record<string, any>, testo: Testo, esc: Esc) => string | null;
  htmlAlloggiOc?: (p: Record<string, any>, testo: Testo, esc: Esc) => string | null;
  htmlNavetta?: (p: Record<string, any>, testo: Testo, esc: Esc) => string;
  scriviNomeBiglietto?: (nome: string) => void;
  avviaBigliettoGrande?: () => void;
  scriviIntolleranze?: (p: Record<string, any>) => void;
  avviaConto?: () => void;
  preparaGioco?: (uid: string, claims: Record<string, unknown>) => void;
  avviaFlappyAdmin?: (radice: HTMLElement) => void;
  avviaTurniLive?: (fs: Fs, uid: string) => void;
  avviaTurniAdmin?: (radice: HTMLElement) => void;
  mostraPack?: (pack: number | null, pk: HTMLElement | null) => void;
};

export const avviaModuli = (): void => {
  for (const modulo of Object.values(MODULI)) modulo.avvia?.();
};

export const caricaBadge = async (p: Record<string, any>, gruppo: string): Promise<void> => {
  for (const modulo of Object.values(MODULI)) {
    if (modulo.caricaBadge) { await modulo.caricaBadge(p, gruppo); return; }
  }
};

export const htmlAlloggio = (p: Record<string, any>, testo: Testo, esc: Esc): string | null => {
  for (const modulo of Object.values(MODULI)) if (modulo.htmlAlloggio) return modulo.htmlAlloggio(p, testo, esc);
  return null;
};

export const htmlAlloggiOc = (p: Record<string, any>, testo: Testo, esc: Esc): string | null => {
  for (const modulo of Object.values(MODULI)) if (modulo.htmlAlloggiOc) return modulo.htmlAlloggiOc(p, testo, esc);
  return null;
};

export const htmlNavetta = (p: Record<string, any>, testo: Testo, esc: Esc): string => {
  for (const modulo of Object.values(MODULI)) if (modulo.htmlNavetta) return modulo.htmlNavetta(p, testo, esc);
  return "";
};

export const scriviNomeBiglietto = (nome: string): void => {
  for (const modulo of Object.values(MODULI)) modulo.scriviNomeBiglietto?.(nome);
};

export const avviaBigliettoGrande = (): void => {
  for (const modulo of Object.values(MODULI)) modulo.avviaBigliettoGrande?.();
};

export const scriviIntolleranze = (p: Record<string, any>): void => {
  for (const modulo of Object.values(MODULI)) modulo.scriviIntolleranze?.(p);
};

export const avviaConto = (): void => {
  for (const modulo of Object.values(MODULI)) modulo.avviaConto?.();
};

export const mostraPack = (pack: number | null, pk: HTMLElement | null): void => {
  for (const modulo of Object.values(MODULI)) modulo.mostraPack?.(pack, pk);
};

export const preparaGioco = (uid: string, claims: Record<string, unknown>): void => {
  for (const modulo of Object.values(MODULI)) modulo.preparaGioco?.(uid, claims);
};

export const avviaFlappyAdmin = (radice: HTMLElement): void => {
  for (const modulo of Object.values(MODULI)) modulo.avviaFlappyAdmin?.(radice);
};

export const avviaTurniLive = (fs: Fs, uid: string): void => {
  for (const modulo of Object.values(MODULI)) modulo.avviaTurniLive?.(fs, uid);
};

export const avviaTurniAdmin = (radice: HTMLElement): void => {
  for (const modulo of Object.values(MODULI)) modulo.avviaTurniAdmin?.(radice);
};
