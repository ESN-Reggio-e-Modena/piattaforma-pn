// Regole per i nomi in classifica di Flappy Canary.
// Il carattere del gioco ha solo lettere maiuscole, numeri, vocali accentate
// e pochi segni: i nomi usano solo quelli, così si possono disegnare nel gioco.

const LETTERA = "A-Z0-9ÀÁÈÉÌÍÒÓÙÚ";
const FORMATO = new RegExp(`^[${LETTERA}][${LETTERA} .'!\\-]{1,10}[${LETTERA}.!]$`);

export const NOME_MIN = 3, NOME_MAX = 12;

export function pulisciNome(s: unknown): string {
  return String(s ?? "").normalize("NFC").toUpperCase().replace(/\s+/g, " ").trim();
}

// Chiave per l'unicità: "Mario", "MARIO." e "Màrio" sono lo stesso nome.
export function chiaveNome(n: unknown): string {
  return pulisciNome(n).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]/g, "");
}

export function formatoValido(n: string): boolean {
  return n.length >= NOME_MIN && n.length <= NOME_MAX && FORMATO.test(n) && chiaveNome(n).length >= 3;
}

// Filtro di base per parolacce, bestemmie e insulti (italiano e inglese).
// Non è perfetto: per il resto c'è la pagina di gestione.
const VIETATE = [
  "CAZO", "MERDA", "STRONZ", "TROIA", "PUTAN", "VAFAN", "FANCUL", "COGLION", "MINCHI",
  "FIGA", "FICA", "CULO", "FROCI", "RICHION", "ZOCOL", "BOCHIN", "POMPIN", "SBORA",
  "PORCOD", "PORCAMADON", "DIOCAN", "DIOPORC", "DIOBOI", "MADONAPUT", "DIOMERD",
  "NEGRO", "NEGRA", "NIGER", "NIGA", "TERON", "MONGOL", "HANDICAP",
  "FUCK", "SHIT", "BITCH", "CUNT", "DICK", "PUSY", "FAGOT", "WHORE", "SLUT",
  "BASTARD", "ASSHOLE", "MOTHERFUCK", "JERKOFF", "DILDO", "WANKER", "BLOWJOB",
  "PORCATRO", "PORCODIO", "DIOCAN", "DIOCANE", "MADONNAPUT", "TESTADICAZ",
  "SPASTI", "RITARD", "FROCIO", "FROCIA", "PEDOF", "STUPR", "VIOLENZ",
  "KYS", "SUICID", "ISIS" ,
  "NAZI", "HITLER", "MUSOLIN", "SEX", "PORN", "PENE", "VAGIN"
];
// Pezzi di nomi normali che contengono una delle parole sopra: non vanno bloccati.
const ECCEZIONI = ["PENELOP", "FICAR", "DICKENS", "SEXTON"];

function scheletro(n: string): string {
  const leet: Record<string, string> = { "0": "O", "1": "I", "3": "E", "4": "A", "5": "S", "7": "T", "8": "B", "@": "A", "$": "S" };
  return pulisciNome(n).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[01345789@$]/g, (c) => leet[c]!)
    .replace(/[^A-Z]/g, "")
    .replace(/(.)\1+/g, "$1");
}

export function nomeVietato(n: string): boolean {
  let s = scheletro(n);
  for (const e of ECCEZIONI) s = s.split(e).join("-");
  return VIETATE.some((p) => s.includes(p));
}
