// Libro degli eventi: le scene di vita ESN da collezionare (Nono in plenaria, i furti, Patricia, Envolver, Ettore ed Enea).
// Chi disegna una scena la segnala con segnalaEvento() di 00-fondamenta quando è nell'inquadratura: se si sta giocando,
// qui si sblocca (si ricorda sul telefono) e compare l'avviso. Il libro si apre dal menu (icona) e dalla pausa:
// è un libro aperto: un evento per volta, a sinistra la foto grande con la sua animazione (molto sfondo), a destra titolo, luogo e racconto.
// Le pagine si girano con un'animazione, e all'apertura si gira la copertina: i disegni della pagina nuova compaiono solo a giro finito (sfumando).

import { EVENTI_VISTI, LANG, P, store, text, textW, tr, W, X } from "./00-fondamenta.js";
import { personRaw } from "./04-rasterizzazione-e-duomo.js";
import { cuoricino, ragazzaCorpetto, relatoreCartello } from "./07-scene-savage-e-plenaria.js";
import { BLU, HAIRS, ROSSO_SCURO, SKINS } from "./15-acetaia.js";
import { maialinoG, mantello, tipo } from "./16-aula-plenaria-e-club.js";
import { zone, zoneFade } from "./21-luci-e-giorno-notte.js";
import { AMB, sfx } from "./23-audio-base.js";
import { libroAudio, plankCerchio } from "./24-audio-campioni-e-scene.js";
import { buttons, setState, state } from "./25-stato-e-regole.js";
import { dim, roundRect } from "./26-elementi-grafici.js";

const LIBRO_KEY = 'fc_libro_eventi', NUOVI_KEY = 'fc_libro_nuovi';
// gli eventi, nell'ordine del tour: titolo, dove si trova e il racconto (italiano / inglese)
export const EVENTI = [
  { id: 'nono', corto: ['NO NO!', 'NO NO!'], titolo: ['NO NO, GRAZIE A TE!', 'NO NO, THANK YOU!'], luogo: ['AULA PLENARIA', 'PLENARY HALL'],
    testo: ['In plenaria qualcuno ringrazia e il relatore alza il cartello: NO NO, GRAZIE A TE! E salgono i cuori.',
      'Someone says thanks in the plenary and the speaker holds up a sign: NO NO, THANK YOU! Hearts all around.'] },
  { id: 'bandiera', corto: ['BANDIERA', 'FLAG'], titolo: ['IL FURTO DELLA BANDIERA', 'THE FLAG HEIST'], luogo: ['COFFEE BREAK', 'COFFEE BREAK'],
    testo: ["Al coffee break c'è chi porta la bandiera come un mantello. Un attimo di distrazione e gliela rubano!",
      'At the coffee break someone wears the flag like a cape. One distracted moment and it is stolen!'] },
  { id: 'mascotte', corto: ['MASCOTTE', 'MASCOT'], titolo: ['IL FURTO DELLA MASCOTTE', 'THE MASCOT HEIST'], luogo: ['VIA GALLUCCI', 'VIA GALLUCCI'],
    testo: ["Ogni sezione porta la sua mascotte. In Via Gallucci il maialino rosa cambia mano: parte l'inseguimento!",
      'Every section brings its mascot. In Via Gallucci the pink piglet changes hands: the chase is on!'] },
  { id: 'patricia', corto: ['PATRICIA', 'PATRICIA'], titolo: ['PATRICIA', 'PATRICIA'], luogo: ['SOCIAL PROGRAMME SABATO', 'SATURDAY SOCIAL PROGRAMME'],
    testo: ['Chioma platino, sguardo fiero e carrozzeria rossa come una Ferrari: al social del sabato Patricia attraversa la sala con calma.',
      'Platinum hair, a proud look and a red body like a Ferrari: at the Saturday social Patricia slowly crosses the room.'] },
  { id: 'brindisino', corto: ['BRINDISINO', 'BRINDISINO'], titolo: ['IL BRINDISINO', 'THE BRINDISINO'], luogo: ['SOCIAL PROGRAMME VENERDÌ', 'FRIDAY SOCIAL PROGRAMME'],
    testo: ["All'Osteria Modenese tutti seduti alla tavolata, Lambrusco alzato: parte il brindisino!",
      'At the Osteria Modenese everyone at the long table raises their Lambrusco: the brindisino starts!'] },
  { id: 'envolver', corto: ['ENVOLVER', 'ENVOLVER'], titolo: ['ENVOLVER', 'ENVOLVER'], luogo: ['SOCIAL PROGRAMME SABATO', 'SATURDAY SOCIAL PROGRAMME'],
    testo: ['Dopo il DJ parte Envolver: i ragazzi in cerchio battono il pugno a terra a tempo.',
      'After the DJ, Envolver starts: the guys in a circle punch the floor to the beat.'] },
  { id: 'maialini', corto: ['MAIALINI', 'PIGLETS'], titolo: ['ETTORE ED ENEA', 'ETTORE AND ENEA'], luogo: ['SEDE ESN', 'ESN OFFICE'],
    testo: ['Ettore ed Enea, le mascotte di ESN MoRe: un maialino rosa e uno azzurro sulla scrivania della sede.',
      'Ettore and Enea, the ESN MoRe mascots: a pink and a blue piglet on the office desk.'] },
];
let trovati, nuovi, libroPagina = 0,   // libroPagina: 0, 1, … l'evento mostrato (una doppia pagina ciascuno)
  libroRitorno = 'menu', avviso = null, giro = null, giroFinito = 0;   // giro: la pagina che si sta girando; giroFinito: quando è finito l'ultimo giro (per far comparire i disegni)
const L = (coppia) => coppia[LANG === 'en' ? 1 : 0];
function salva() { store.set(LIBRO_KEY, JSON.stringify([...trovati])); store.set(NUOVI_KEY, JSON.stringify([...nuovi])); }
export const eventiNuovi = () => nuovi && nuovi.size > 0;

// --- le animazioni: ognuna in un riquadro di 78 x FH (terra a y = 50, sopra c'è tutto lo sfondo, da y = -DY), disegnata con le stesse figure del gioco, che restano in scala ---
const FH = 112, DY = FH - 52;
function cielo(c1, c2) { P(0, -DY, 78, 52 + DY, c1); P(0, 44, 78, 8, c2); }
function nota(x, y, c) { P(x, y, 1, 4, c); P(x - 2, y + 3, 2, 2, c); P(x + 1, y, 2, 1, c); }
// gli sfondi: l'ambientazione intera di ogni foto (soffitto o cielo, pareti, arredi, luci), dietro ai personaggi; y da -DY a 50
const finestra = (x, y, w, h, vetro) => { P(x - 1, y - 1, w + 2, h + 2, '#6a4a32'); P(x, y, w, h, vetro); P(x + Math.floor(w / 2), y, 1, h, '#6a4a32'); P(x, y + Math.floor(h / 2), w, 1, '#6a4a32'); };
const bottiglia = (x, y, c) => { P(x, y + 2, 2, 5, c); P(x, y, 1, 3, c); };
const SFONDI = {
  nono(t) {   // l'Aula Plenaria: soffitto con i faretti, parete di legno, schermo con il cuore, tende rosse, file di poltrone, tavolo dei relatori
    cielo('#3a3550', '#5a4632'); P(0, -DY, 78, 10, '#25213a');
    for (let x = 6; x < 78; x += 14) { P(x, -DY + 10, 6, 2, '#ffe9a8'); X.fillStyle = 'rgba(255,233,168,0.10)'; X.fillRect(x - 3, -DY + 12, 12, 40); }
    P(0, -28, 78, 50, '#4a3a56'); for (let x = 0; x < 78; x += 6) P(x, -28, 1, 50, '#42344e');   // pannelli di legno scuro
    P(13, -46, 52, 32, '#e8e4f0'); P(12, -47, 54, 1, '#222'); P(12, -14, 54, 1, '#222'); P(12, -47, 1, 34, '#222'); P(65, -47, 1, 34, '#222');   // lo schermo di proiezione
    for (const [dx, dy, w] of [[-5, 0, 4], [3, 0, 4], [-6, 1, 14], [-5, 3, 12], [-3, 5, 8], [-1, 7, 4]]) P(39 + dx, -36 + dy, w, 2, '#e8202a');   // il cuore sullo schermo
    P(0, -50, 9, 70, '#8a1c24'); P(69, -50, 9, 70, '#8a1c24'); for (let y = -50; y < 20; y += 5) { P(2, y, 1, 4, '#a82832'); P(72, y, 1, 4, '#a82832'); }   // le tende
    P(0, 30, 78, 3, '#7a5432'); P(0, 33, 78, 2, '#5a3a20');   // il tavolo dei relatori
    for (let x = 4; x < 78; x += 9) { P(x, 38, 7, 12, '#3a2a48'); P(x + 1, 36, 5, 3, '#46345a'); }   // la prima fila di poltrone, davanti
  },
  mascotte(t) {   // Via Gallucci: palazzi ocra con persiane e tende, bandierine, biciclette al muro, selciato
    cielo('#8fb8e0', '#9a8a78');
    for (const [cx0, cy0] of [[6, -54], [44, -48]]) { P(cx0, cy0, 20, 4, '#fff'); P(cx0 + 4, cy0 - 3, 11, 4, '#fff'); }
    for (const [bx, bw, c, tetto] of [[0, 28, '#d8a050', '#9a4a2a'], [26, 26, '#c8785a', '#8a3a22'], [52, 26, '#e0b878', '#9a4a2a']]) {
      P(bx, -44, bw, 90, c); P(bx - 1, -48, bw + 2, 4, tetto); P(bx, -44, bw, 2, '#a87038');
      for (let wy = -36; wy < 8; wy += 15) for (let wx = bx + 4; wx < bx + bw - 6; wx += 11) { P(wx - 2, wy, 2, 10, '#4a7a5a'); P(wx + 6, wy, 2, 10, '#4a7a5a'); P(wx, wy, 6, 10, '#5a3a22'); P(wx + 1, wy + 1, 4, 8, '#7aa0c0'); P(wx - 1, wy + 10, 8, 1, '#a87038'); }
      P(bx, 14, bw, 3, '#5a3a22');   // la fascia del primo piano
    }
    for (let k = 0; k < 6; k++) { const x = 3 + k * 7 * 2; P(x, 22, 12, 6, k % 2 ? '#e8e0d0' : '#c0342c'); P(x, 28, 12, 1, '#7a1c18'); }   // le tende a strisce dei negozi
    P(3, 29, 20, 21, '#3a2a22'); P(5, 31, 16, 14, '#ffe4a0'); P(30, 29, 18, 21, '#2a3a4a'); P(32, 31, 14, 14, '#9ac4e0'); P(56, 29, 18, 21, '#4a2a22'); P(58, 31, 14, 14, '#ffe4a0');   // vetrine
    for (let x = 0; x < 78; x += 5) { P(x, 18 + Math.round(Math.sin(x / 5) * 1), 3, 4, ['#e8202a', '#ffd21f', '#2e3192', '#fff'][(x / 5) % 4]); }   // le bandierine tra i palazzi
    P(0, 46, 78, 6, '#9a8a78'); for (let x = 0; x < 78; x += 6) { P(x + ((x / 6) % 2) * 3, 46, 1, 6, '#7a6a58'); } P(0, 49, 78, 1, '#7a6a58');
    P(58, 44, 3, 3, '#222'); P(66, 44, 3, 3, '#222'); P(60, 40, 7, 1, '#222'); P(62, 38, 1, 3, '#222');   // una bici appoggiata al muro
  },
  bandiera(t) {   // il coffee break: sala con vetrate sul cortile, striscione, buffet con le tazzine, bandiere ESN, luci
    cielo('#8a7a94', '#8a6a4a'); P(0, -DY, 78, 8, '#4a3e58');
    for (let x = 6; x < 78; x += 16) { P(x, -DY + 8, 5, 2, '#fff3c4'); X.fillStyle = 'rgba(255,243,196,0.10)'; X.fillRect(x - 3, -DY + 10, 11, 36); }
    P(0, -44, 78, 64, '#d8cdb8'); for (let x = 0; x < 78; x += 13) P(x, -44, 1, 64, '#c8bca6');   // le pareti color sabbia
    for (const wx of [4, 28, 52]) { P(wx, -34, 22, 40, '#6a5a4a'); P(wx + 2, -32, 18, 36, '#a8d0e8'); P(wx + 10, -32, 2, 36, '#6a5a4a'); P(wx + 2, -14, 18, 2, '#6a5a4a'); P(wx + 4, -28, 6, 4, '#fff'); P(wx + 12, -22, 7, 4, '#fff'); }   // le vetrate
    P(8, -50, 62, 9, '#2e3192'); P(8, -50, 62, 1, '#fff'); text('COFFEE BREAK', 39, -49, { c: '#ffd21f', o: null });   // lo striscione
    for (const bx of [2, 70]) { P(bx, -26, 1, 40, '#555'); P(bx + 1, -26, 5, 3, '#2e3192'); P(bx + 1, -23, 5, 3, '#ffd21f'); P(bx + 1, -20, 5, 3, '#e8202a'); }   // bandiere ESN
    P(0, 30, 78, 4, '#f4f0e8'); P(0, 34, 78, 16, '#e4ded2'); for (let x = 3; x < 78; x += 7) { P(x, 26, 3, 4, '#fff'); P(x, 28, 3, 2, '#7a4a28'); }   // il buffet con le tazzine
    for (let x = 10; x < 78; x += 22) { P(x, 22, 4, 8, '#b8b0a0'); P(x + 1, 21, 2, 1, '#fff'); }   // le caffettiere
  },
  patricia(t) {   // il club del sabato: soffitto con le luci che girano, palla a specchi, cabina del DJ, casse, schermo a led, pista luminosa
    cielo('#1a1226', '#2a1e30'); P(0, -DY, 78, 6, '#0e0816');
    for (let i = 0; i < 4; i++) { const x = Math.round(39 + Math.sin(t * 1.3 + i * 1.6) * 34); X.fillStyle = ['rgba(255,60,90,0.30)', 'rgba(60,140,255,0.30)', 'rgba(255,210,60,0.25)', 'rgba(170,80,255,0.28)'][i]; X.beginPath(); X.moveTo(x, -DY + 6); X.lineTo(x - 9, 50); X.lineTo(x + 9, 50); X.closePath(); X.fill(); }   // i fasci
    P(38, -DY + 6, 1, 12, '#888'); X.fillStyle = '#c8d0e8'; X.beginPath(); X.arc(38.5, -DY + 24, 7, 0, 7); X.fill();   // palla a specchi
    for (let k = 0; k < 8; k++) { const a = t * 2 + k, sx = 38 + Math.round(Math.cos(a) * 12), sy = -DY + 24 + Math.round(Math.sin(a * 1.3) * 10); P(sx, sy, 1, 1, '#fff'); }
    P(4, -26, 70, 30, '#120c1e'); for (let x = 4; x < 74; x += 3) for (let y = -26; y < 4; y += 3) { const v = Math.sin(t * 2 + x * 0.3 + y * 0.2); if (v > 0.2) P(x, y, 2, 2, ['#ff3c5a', '#3c8cff', '#ffd23c', '#aa50ff'][(x + y) % 4]); }   // lo schermo a led
    P(24, 14, 30, 12, '#2a2236'); P(26, 12, 26, 3, '#3a3050'); P(30, 10, 3, 2, '#e8202a'); P(44, 10, 3, 2, '#3c8cff'); P(28, 20, 22, 1, '#ffd23c');   // la cabina del DJ
    for (const bx of [0, 66]) { P(bx, 8, 12, 30, '#16101f'); P(bx + 2, 12, 8, 8, '#2a2236'); P(bx + 3, 13, 6, 6, '#0e0a14'); P(bx + 2, 24, 8, 8, '#2a2236'); P(bx + 3, 25, 6, 6, '#0e0a14'); }   // le casse
    for (let x = 0; x < 78; x += 6) P(x, 46, 5, 4, ((x / 6) % 2 ? 'rgba(255,60,90,0.35)' : 'rgba(60,140,255,0.35)'));   // la pista
    for (let k = 0; k < 9; k++) { const x = 4 + k * 8 + Math.round(Math.sin(t * 3 + k) * 1); P(x, 34 - (k % 2) * 2, 4, 14, '#0a0610'); P(x + 1, 31 - (k % 2) * 2, 2, 3, '#0a0610'); }   // il pubblico, in controluce
  },
  envolver(t) {   // la discoteca: pareti scure con colonne, insegna al neon, faretti, fumo sul pavimento di piastrelle
    cielo('#1a1830', '#2e2a40'); P(0, -DY, 78, 8, '#0e0c1e');
    for (let k = 0; k < 5; k++) { const x = 8 + k * 15; P(x, -DY + 8, 3, 3, '#fff'); X.fillStyle = `rgba(${['120,180,255', '255,120,200', '255,220,120', '120,255,200', '200,140,255'][k]},${(0.10 + 0.05 * Math.sin(t * 3 + k)).toFixed(3)})`; X.beginPath(); X.moveTo(x + 1, -DY + 11); X.lineTo(x - 10, 46); X.lineTo(x + 12, 46); X.closePath(); X.fill(); }
    for (const cx0 of [4, 33, 62]) { P(cx0, -DY + 8, 10, 100, '#2a2640'); P(cx0 + 8, -DY + 8, 2, 100, '#1a1830'); P(cx0 - 1, 0, 12, 3, '#3a3658'); }   // le colonne del club
    const lampeggia = Math.floor(t * 3) % 2; P(14, -36, 50, 12, '#0a0818'); text('ENVOLVER', 39, -34, { c: lampeggia ? '#ff5ac8' : '#ff8fe0', o: null }); P(14, -37, 50, 1, '#ff5ac8'); P(14, -24, 50, 1, '#5ad8ff');   // il neon
    for (let x = 0; x < 78; x += 8) for (let y = 44; y < 52; y += 4) P(x + ((y / 4) % 2) * 4, y, 7, 3, '#2a2644');   // le piastrelle
    X.fillStyle = 'rgba(200,210,255,0.10)'; for (let k = 0; k < 4; k++) { const x = Math.round(((t * 6 + k * 22) % 90) - 6); X.beginPath(); X.ellipse(x, 47, 16, 3, 0, 0, 7); X.fill(); }   // il fumo
  },
  brindisino(t) {   // l'osteria: soffitto a travi, pareti crema con zoccolo di legno, mensole di bottiglie, quadri, botti, finestre, lampade
    cielo('#6a4022', '#e8d0a0');
    P(0, -DY, 78, DY, '#f0e0c0'); P(0, -DY, 78, 8, '#5a3418'); for (let x = 0; x < 78; x += 12) P(x, -DY, 3, 12, '#4a2a14');   // il soffitto
    P(0, 0, 78, 6, '#6a4022'); P(0, 30 - DY, 78, 6, '#d8c49c');
    for (const wx of [4, 56]) { finestra(wx, -DY + 18, 16, 24, '#9ad0f0'); P(wx - 2, -DY + 14, 20, 3, '#c0342c'); }   // finestre con la tendina a quadretti
    P(26, -50, 24, 2, '#6a4022'); P(26, -36, 24, 2, '#6a4022'); for (let k = 0; k < 6; k++) { bottiglia(28 + k * 4, -57, ['#7a1c22', '#2f5a3a', '#f2c84a'][k % 3]); bottiglia(28 + k * 4, -43, ['#f2c84a', '#7a1c22', '#2f5a3a'][k % 3]); }   // le mensole di bottiglie
    for (const [qx, qy, c] of [[26, -26, '#c8785a'], [40, -24, '#5a8a6a']]) { P(qx - 1, qy - 1, 12, 14, '#4a2a14'); P(qx, qy, 10, 12, c); P(qx + 3, qy + 3, 4, 5, '#f6e4c0'); }   // i quadri
    P(0, -2, 78, 4, '#6a4022'); for (let x = 2; x < 78; x += 18) { P(x, 4, 12, 6, '#d8c49c'); P(x + 3, 10, 6, 3, '#c0342c'); }   // la trave con i prosciutti
    P(0, 22, 78, 20, '#7a4a28'); P(0, 22, 78, 2, '#9a6a3a'); for (const bx of [0, 66]) { P(bx, 26, 12, 16, '#8a5a30'); P(bx, 29, 12, 1, '#3a2410'); P(bx, 37, 12, 1, '#3a2410'); P(bx + 5, 32, 2, 3, '#3a2410'); }   // lo zoccolo e le botti
    for (let i = 0; i < 3; i++) { const x = 14 + i * 26; P(x, -DY, 1, 62, '#2a2a2a'); P(x - 3, 9, 7, 3, '#2f5a3a'); P(x - 2, 12, 5, 1, '#ffe4a0'); X.fillStyle = 'rgba(255,228,160,0.12)'; X.fillRect(x - 8, 12, 17, 28); }   // le lampade
  },
  maialini(t) {   // l'ufficio ESN MoRe: parete con i poster, finestra sul cortile, libreria, pianta, orologio, scrivania con computer e lampada
    cielo('#e8dcc4', '#c8aa7e');
    P(0, -DY, 78, 4, '#d4c8ac'); P(0, 28, 78, 2, '#b8a888');   // battiscopa e cornice
    finestra(48, -38, 22, 28, '#a8d8f4'); P(52, -30, 6, 3, '#fff'); P(60, -24, 7, 3, '#fff'); P(48, -10, 22, 3, '#b8a888');   // la finestra
    P(2, -52, 20, 42, '#8a5a30'); for (let r = 0; r < 4; r++) { P(3, -50 + r * 10, 18, 1, '#6a4020'); for (let k = 0; k < 6; k++) P(4 + k * 3, -58 + r * 10 + 14 - 6 + 2, 2, 6 - ((k + r) % 3), ['#2e3192', '#ec008c', '#7ac143', '#f47b20', '#00aeef'][(k + r) % 5]); }   // la libreria con i raccoglitori ESN
    P(26, -52, 16, 14, '#fff'); P(26, -52, 16, 3, '#2e3192'); P(29, -46, 10, 2, '#ec008c'); P(29, -42, 6, 2, '#00aeef');   // il poster
    X.fillStyle = '#fff'; X.beginPath(); X.arc(34, -24, 6, 0, 7); X.fill(); X.strokeStyle = '#333'; X.lineWidth = 1; X.beginPath(); X.arc(34, -24, 6, 0, 7); X.stroke(); P(34, -29, 1, 5, '#333'); P(34, -24, 4, 1, '#333');   // l'orologio
    P(0, -2, 8, 32, '#4a7a3a'); P(2, -10, 4, 10, '#5a8a4a'); P(-2, 12, 8, 6, '#6a9a58'); P(1, 22, 6, 8, '#a8603a');   // la pianta
    P(0, 30, 78, 4, '#7a6a5a'); P(0, 34, 78, 18, '#bc9c70');
    P(60, 16, 14, 12, '#222'); P(61, 17, 12, 9, '#7ac8f0'); P(65, 28, 4, 2, '#444'); P(2, 26, 12, 3, '#fff'); P(3, 24, 10, 2, '#e8e0d0');   // il computer e i fogli
    P(30, 14, 1, 14, '#444'); P(26, 12, 9, 3, '#f2c84a');   // la lampada
  },
};
const VIGNETTE = {
  nono(t) {
    SFONDI.nono(t);
    relatoreCartello(36, 50, t, 1);
    for (let i = 0; i < 5; i++) { const u = (t * 0.45 + i * 0.2) % 1, x = 12 + i * 13 + Math.round(Math.sin(t * 2 + i) * 2); if (u < 0.9) cuoricino(x, Math.round(48 - u * 46), i % 2 ? '#e8202a' : '#ff6a8a'); }
  },
  mascotte(t) {
    SFONDI.mascotte(t);
    const u = (t * 20) % 100, xg = Math.round(u + 6), xb = xg - 22;
    tipo(xg, 50, BLU, SKINS[2], '#6b3a1e', '#2a2a3a', t * 1.4, 1, 1.1); P(xg - 1, 34, 5, 2, '#6b3a1e'); P(xg - 2, 35, 1, 6, '#6b3a1e');
    maialinoG(xg - 1, 29, 1); P(xg, 33, 1, 6, SKINS[2]); P(xg + 3, 33, 1, 6, SKINS[2]);   // il maialino alzato sopra la testa
    tipo(xb, 50, ROSSO_SCURO, SKINS[0], HAIRS[1], '#2f3a4a', t * 1.4, 1, 0.3);
    const f = Math.floor(t * 5) % 2; P(xb - 2, 32 - f, 1, 6, SKINS[0]); P(xb + 4, 33 + f, 1, 6, SKINS[0]);
    if (Math.floor(t * 2) % 2) text('!!', xb + 1, 20, { c: '#ffd21f', o: null });
  },
  bandiera(t) {
    SFONDI.bandiera(t);
    for (let i = 0; i < 6; i++) personRaw(6 + i * 13, 44, [BLU, ROSSO_SCURO, '#3a3a5a'][i % 3], SKINS[i % 4], HAIRS[i % 5]);   // la folla del coffee break, dietro: stessa altezza dei ladri
    const u = (t * 20) % 100, xt = Math.round(u + 8), xv = xt - 24;
    mantello(xt, 50, t, 0.7, 1, 1); tipo(xt, 50, ROSSO_SCURO, SKINS[3], HAIRS[0], '#3a4a6a', t * 1.3, 1, 0.5); P(xt - 1, 37, 5, 1, '#ffffff');
    tipo(xv, 50, BLU, SKINS[2], HAIRS[1], '#2f3a4a', t * 1.3, 1, 0.2);
    const f = Math.floor(t * 5) % 2; P(xv - 2, 33 - f, 1, 5, SKINS[2]); P(xv + 4, 34 + f, 1, 5, SKINS[2]);
  },
  patricia(t) {
    SFONDI.patricia(t);
    const x = Math.round(64 - ((t * 5) % 60));   // cammina piano, sempre dentro il riquadro
    ragazzaCorpetto(x, 50, t);
  },
  envolver(t) {
    SFONDI.envolver(t);
    const keep = [AMB.plankX, AMB.plankT];   // la canzone non deve partire per il disegno nel libro
    plankCerchio(39, 46, t); AMB.plankX = keep[0]; AMB.plankT = keep[1];
    for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i * 0.25) % 1; nota(10 + i * 18 + Math.round(Math.sin(t * 3 + i) * 2), Math.round(30 - u * 26), ['#ffd21f', '#ff6a8a', '#7fd6f5', '#ffffff'][i]); }
  },
  brindisino(t) {
    SFONDI.brindisino(t);
    for (let q = 0; q < 6; q++) {   // in piedi, il bicchiere in alto, cantano e ondeggiano
      const ph = t * 3.2 + q * 0.9, sw = Math.round(Math.sin(ph) * 1.4), hop = Math.sin(ph * 2) > 0.6 ? 1 : 0, x = 6 + q * 13 + sw, y = 50 - hop, sk = SKINS[q % 4], sh = [ROSSO_SCURO, BLU, '#f2f2ee', ROSSO_SCURO, '#1a1a1a', BLU][q];
      tipo(x, y, sh, sk, HAIRS[q % 5], '#2f3a4a', t, 0, q);
      const alt = Math.floor(ph / 1.6) % 2; P(x - 2, y - 20, 1, 9, sk); P(x + 4, y - 20 + (alt ? 0 : 3), 1, 9 - (alt ? 0 : 3), sk);
      P(x - 3, y - 23, 3, 3, 'rgba(230,235,240,0.92)'); P(x - 3, y - 22, 3, 2, q % 2 ? '#f2c84a' : '#7a1c22');
      if (Math.floor(t * 4 + q) % 2) P(x + 1, y - 13, 2, 1, '#5a1a1a');   // la bocca che canta
    }
    P(0, 41, 80, 11, '#f2ede4'); for (let x = 0; x < 80; x += 4) { P(x, 41 + (x / 4 % 2) * 2, 2, 2, '#d03a32'); P(x + 2, 45 + (x / 4 % 2) * 2, 2, 2, '#d03a32'); }   // seduti alla tavolata: la tovaglia a quadretti
    for (let n = 0; n < 4; n++) { const u = (t * 0.5 + n / 4) % 1, nx = 8 + n * 19, ny = Math.round(24 - u * 22), c = ['#ffd21f', '#ec008c', '#7fd6f5', '#ffffff'][n]; P(nx + 1, ny, 1, 4, c); P(nx - 1, ny + 3, 2, 2, c); P(nx + 2, ny, 1, 1, c); }
  },
  maialini(t) {
    SFONDI.maialini(t);
    const piggy = (x, y, c, d, sn, fl) => { const px = (i, j, w, h, k) => P(fl ? x + 18 - i - w : x + i, y + j, w, h, k);   // un maialino grande (3 volte)
      px(9, 0, 3, 3, d); px(0, 3, 15, 9, c); px(3, 3, 6, 3, '#ffffff55'); px(15, 6, 3, 6, sn); px(16, 8, 1, 2, d); px(12, 6, 2, 2, '#2a1a1a'); px(3, 12, 3, 3, d); px(10, 12, 3, 3, d); px(-2, 5, 2, 2, d); };
    const s = Math.round(Math.sin(t * 2) * 1);
    piggy(14, 15 + s, '#f4a6c0', '#d87a9a', '#e88aa8', 0); piggy(46, 15 - s, '#b4dcf2', '#7eb0d2', '#94c4e4', 1);
    const u = (t * 0.6) % 1; cuoricino(37, Math.round(18 - u * 16), '#e8202a');
  },
};
function vignetta(id, x, y, scala, sbloccato) {
  const t = performance.now() / 1000;
  X.save(); X.beginPath(); X.rect(x, y, 78 * scala, FH * scala); X.clip(); X.translate(x, y + DY * scala); X.scale(scala, scala);
  VIGNETTE[id](t);
  X.restore();
  if (!sbloccato) {
    X.fillStyle = '#2a2236'; X.fillRect(x, y, 78 * scala, FH * scala);
    const cx = Math.round(x + 39 * scala), cy = Math.round(y + FH / 2 * scala) - 2;
    P(cx - 5, cy - 1, 11, 9, '#e7c17a'); P(cx - 4, cy, 9, 7, '#c9a056'); P(cx - 3, cy - 7, 2, 6, '#e7c17a'); P(cx + 2, cy - 7, 2, 6, '#e7c17a'); P(cx - 2, cy - 8, 5, 2, '#e7c17a'); P(cx, cy + 2, 1, 3, '#5b351d');   // lucchetto
  }
}
// il timbro «TROVATO»: come un timbro di gomma, un po' storto, con il doppio bordo, le stelline ai lati e l'inchiostro un po' consumato
function timbroTrovato(cx, cy) {
  const parola = tr('TROVATO', 'FOUND'), c = '#c0392b', w = Math.round(textW(parola, 1, false)) + 22, h = 17;
  X.save(); X.translate(cx, cy); X.rotate(-0.12); X.globalAlpha = 0.88;
  roundRect(-w / 2, -h / 2, w, h, 4, c); roundRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 3, '#f6ecd2');   // bordo esterno
  roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 2, c); roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 1, '#f6ecd2');   // bordo interno
  text(parola, 0, -3, { c, o: null });
  const stella = (sx) => { P(sx, -2, 1, 3, c); P(sx - 1, -1, 3, 1, c); };
  stella(-w / 2 + 7); stella(w / 2 - 8);
  for (const [dx, dy] of [[-w / 2 + 9, -5], [w / 2 - 14, 3], [-4, 4], [w / 2 - 6, -6]]) P(dx, dy, 2, 1, '#f6ecd2');   // l'inchiostro consumato
  X.restore();
}
// le scritte del libro sono piccole, a 3/4 del carattere del gioco: la tela è 4 volte più fitta, quindi restano nitide
const K = 0.75, kW = (str) => textW(str, 1, false) * K;
function txt(str, x, y, style) { X.save(); X.translate(Math.round(x * 4) / 4, Math.round(y * 4) / 4); X.scale(K, K); text(str, 0, 0, style); X.restore(); }
function aCapo(str, x, y, maxW, lineH, style, maxY) {
  const parole = []; let riga = '', yy = y;
  for (const w of String(str).split(' ')) {   // una parola più larga della riga si spezza con il trattino
    let r = w; while (kW(r) > maxW) { let k = r.length - 1; while (k > 1 && kW(r.slice(0, k) + '-') > maxW) k--; parole.push(r.slice(0, k) + '-'); r = r.slice(k); }
    parole.push(r);
  }
  for (const w of parole) { const prova = riga ? riga + ' ' + w : w; if (kW(prova) > maxW && riga) { if (yy < maxY) txt(riga, x, yy, style); yy += lineH; riga = w; } else riga = prova; }
  if (riga && yy < maxY) txt(riga, x, yy, style);
  return yy + lineH;   // dove comincia la riga dopo
}

// --- l'icona del libro (per il menu): copertina rossa con il cuore; il pallino giallo se ci sono eventi nuovi da guardare ---
export function libroIcona(x, y) {
  roundRect(x, y + 1, 24, 16, 8, 'rgba(20,10,30,0.35)'); roundRect(x, y, 24, 15, 7, '#ffffff');
  P(x + 7, y + 2, 11, 11, '#d0312d'); P(x + 7, y + 2, 2, 11, '#9e1f1b'); P(x + 17, y + 3, 1, 9, '#f6ecd2');
  P(x + 11, y + 6, 2, 1, '#ffd21f'); P(x + 14, y + 6, 2, 1, '#ffd21f'); P(x + 11, y + 7, 5, 1, '#ffd21f'); P(x + 12, y + 8, 3, 1, '#ffd21f'); P(x + 13, y + 9, 1, 1, '#ffd21f');
  if (eventiNuovi()) { P(x + 19, y - 1, 5, 5, '#ffd21f'); P(x + 20, y, 3, 3, '#f5a91d'); }
}
export function apriLibro() { libroRitorno = state; libroPagina = 0; giro = { t0: performance.now(), dir: 1, copertina: true }; setState('libro'); }
// una doppia pagina per evento: a sinistra la foto, a destra il racconto
const DOPPIE = EVENTI.length;
const eventiDoppia = (n) => [EVENTI[n]];
// aprendo la doppia pagina si sente l'audio del primo evento trovato; toccando una pagina, il suo. Chiudendo il libro si spegne
function suonaEvento(e) { libroAudio(e && trovati.has(e.id) ? e.id : null); }
function vaiPagina(n) {
  if (n !== libroPagina) giro = { t0: performance.now(), dir: n > libroPagina ? 1 : -1 };
  libroPagina = n; setState('libro');
  suonaEvento(eventiDoppia(n).find(e => e && trovati.has(e.id)));
}
function chiudiLibro() { giro = null; libroAudio(null); setState(libroRitorno === 'libro' ? 'menu' : libroRitorno); }
// le due pagine del libro aperto: sinistra da x 8 a 88, destra da 92 a 172 (la costola al centro, a 90)
// il libro sta al centro dello schermo: copertina da BY, pagine (sinistra da x 8 a 88, destra da 92 a 172, costola a 90) da PY, alte PH
const BY = 52, PS = 8, PD = 92, PW = 80, PY = BY + 6, PH = 186, CS = PS + PW / 2, CD = PD + PW / 2, BOT = BY + PH + 18;
// i pulsanti del libro (li chiede setState in 25)
export function libroBottoni() {
  let visto = false;
  const e = EVENTI[libroPagina];
  if (trovati.has(e.id) && nuovi.delete(e.id)) visto = true;   // visto: non è più nuovo
  buttons.push({ x: PS, y: PY, w: PW * 2 + 4, h: PH, invisible: true, fn: () => suonaEvento(e) });   // tocchi le pagine: senti l'audio
  if (visto) salva();
  buttons.push({ x: 4, y: BOT, w: 44, h: 20, label: tr('PREC.', 'PREV'), on: () => libroPagina > 0, fn: () => vaiPagina(libroPagina - 1) });
  buttons.push({ x: 50, y: BOT, w: 80, h: 20, label: tr('CHIUDI', 'CLOSE'), primary: true, fn: chiudiLibro });
  buttons.push({ x: 132, y: BOT, w: 44, h: 20, label: tr('SUCC.', 'NEXT'), on: () => libroPagina < DOPPIE - 1, fn: () => vaiPagina(libroPagina + 1) });
}
export function esciLibro() { chiudiLibro(); }
// il libro aperto: copertina rossa con le cuciture, lo spessore delle pagine sotto e ai lati, due pagine color carta con le righe
// e l'ombra verso la costola. Con soloDestra (mentre si apre la copertina) c'è solo la metà destra
function libroAperto(soloDestra) {
  const x0 = soloDestra ? 90 : 2, w = soloDestra ? 88 : 176;
  roundRect(x0 + 1, BY + 1, w, PH + 12, 6, '#5a120e'); roundRect(x0, BY, w, PH + 12, 6, '#b0302a');
  for (let x = x0 + 6; x < x0 + w - 4; x += 6) { P(x, BY + 2, 3, 1, '#d85a4a'); P(x, BY + PH + 9, 3, 1, '#d85a4a'); }   // le cuciture della copertina
  for (let k = 3; k >= 1; k--) {   // lo spessore: i bordi delle pagine sotto quella aperta
    if (!soloDestra) P(PS - k, PY + k, PW + k, PH, k % 2 ? '#e2d4b0' : '#efe3c4');
    P(PD, PY + k, PW + k, PH, k % 2 ? '#e2d4b0' : '#efe3c4');
  }
  for (const px of soloDestra ? [PD] : [PS, PD]) {
    P(px, PY, PW, PH, '#f8eed6');
    for (let y = PY + 12; y < PY + PH - 6; y += 8) P(px + 3, y, PW - 6, 1, 'rgba(160,120,60,0.10)');
  }
  for (let i = 0; i < 7; i++) {   // l'ombra delle pagine che si curvano verso la costola
    const al = (0.2 - i * 0.028).toFixed(3);
    if (!soloDestra) P(PS + PW - 1 - i, PY, 1, PH, `rgba(110,70,30,${al})`);
    P(PD + i, PY, 1, PH, `rgba(110,70,30,${al})`);
  }
  if (!soloDestra) P(88, PY - 1, 4, PH + 4, '#7a1c16');   // la costola
}
// la pagina che si gira: un foglio che si stringe verso la costola e si riapre dall'altra parte (u da 0 a 1)
function paginaCheGira(u, dir, copertina) {
  const e = u * u * (3 - 2 * u), prima = e < 0.5, larg = Math.round(PW * Math.abs(1 - 2 * e)); if (larg < 1) return;
  const aDestra = dir > 0 ? prima : !prima, x = aDestra ? 90 : 90 - larg, alza = Math.round(Math.sin(e * Math.PI) * 6);
  if (copertina && prima) {   // la copertina vista da fuori: rossa, con il cuore giallo
    P(x, BY - alza, larg + (aDestra ? 2 : 0), PH + 12 + alza * 2, '#b0302a'); P(x, BY - alza, larg, 2, '#d85a4a');
    if (larg > 30) { const cx = x + Math.round(larg / 2); for (const [dx, dy, ww] of [[-6, 0, 4], [2, 0, 4], [-7, 1, 14], [-6, 3, 12], [-4, 5, 8], [-2, 7, 4]]) P(cx + dx, PY + PH / 2 - 4 + dy, ww, 2, '#ffd21f'); }
    return;
  }
  P(x, PY - alza, larg, PH + alza * 2, copertina ? '#f2e4c4' : '#fbf3de');
  const ombra = aDestra ? x + larg - 3 : x; P(ombra, PY - alza, 3, PH + alza * 2, 'rgba(110,70,30,0.18)');   // il bordo che si solleva
  X.fillStyle = `rgba(40,20,10,${(0.18 * Math.sin(e * Math.PI)).toFixed(3)})`; X.fillRect(aDestra ? x + larg : x - 6, PY, 6, PH);   // l'ombra sul foglio sotto
}
// una foto istantanea (polaroid): bordo bianco, ombra, nastro adesivo in alto, la scritta sotto
function polaroid(id, x, y, scala, ok, scritta, nuovo) {
  const fw = Math.round(78 * scala), fh = Math.round(FH * scala), b = Math.max(3, Math.round(3 * scala)), sotto = scala > 0.8 ? 10 : 9;
  P(x + 2, y + 2, fw + b * 2, fh + b + sotto, 'rgba(70,40,20,0.22)');
  P(x, y, fw + b * 2, fh + b + sotto, '#ffffff'); P(x, y + fh + b + sotto - 1, fw + b * 2, 1, '#e6e0d4');
  vignetta(id, x + b, y + b, scala, ok);
  const cx = x + b + Math.round(fw / 2); P(cx - 9, y - 3, 18, 6, 'rgba(240,226,170,0.85)'); P(cx - 9, y - 3, 18, 1, 'rgba(255,255,255,0.6)');   // il nastro adesivo
  if (scritta) txt(scritta, cx, y + fh + b + (sotto - 5) / 2, { c: ok ? '#2e3192' : '#8a7a6a', o: null });
  if (nuovo) { P(x + fw + b * 2 - 13, y + 4, 11, 8, '#ffd21f'); text('!', x + fw + b * 2 - 8, y + 4, { c: '#7a1a14', o: null }); }
}
// la pagina sinistra: la foto grande con l'animazione (molto sfondo) e il timbro; la destra: titolo, luogo e racconto
function paginaFoto(e, cx) {
  const ok = trovati.has(e.id), fy = PY + 24;
  polaroid(e.id, cx - 37, fy, 0.88, ok, '', false);
  const sotto = fy + Math.round(FH * 0.88) + 3 + 10 + 4;   // sotto la foto (cornice compresa)
  if (ok) timbroTrovato(cx, sotto + 10);
  else {
    const timbro = tr('DA TROVARE', 'LOCKED'), tw = Math.round(kW(timbro)) + 8, tc = '#8a5a3a', ty = sotto + 3;
    P(cx - tw / 2, ty, tw, 11, '#f8eed6'); P(cx - tw / 2, ty, tw, 1, tc); P(cx - tw / 2, ty + 10, tw, 1, tc); P(cx - tw / 2, ty, 1, 11, tc); P(cx + tw / 2 - 1, ty, 1, 11, tc);
    txt(timbro, cx, ty + 3, { c: tc, o: null });
  }
}
function paginaTesto(e, cx, px) {
  const ok = trovati.has(e.id);
  let yy = aCapo(ok ? L(e.titolo) : '???', cx, PY + 22, PW - 8, 8, { c: '#b0302a', o: null }, PY + 60);
  if (ok) yy = aCapo(L(e.luogo), cx, yy + 2, PW - 8, 7, { c: '#2e3192', o: null }, yy + 20);
  P(cx - 14, yy + 2, 28, 1, '#d8c49c');
  const desc = ok ? L(e.testo) : tr('Questo evento è ancora da trovare: lo vedi volando in ', 'This event is still locked: you will see it flying through ') + L(e.luogo) + '.';
  aCapo(desc, px + 5, yy + 10, PW - 10, 8, { c: '#4a321e', o: null, a: 'l' }, PY + PH - 12);
}
function numeriPagina(n) { txt(String(n), PS + 6, PY + PH - 9, { c: '#a08a6a', o: null, a: 'l' }); txt(String(n + 1), PD + PW - 6, PY + PH - 9, { c: '#a08a6a', o: null, a: 'r' }); }
export function drawLibro() {
  dim(0.5);
  text(tr('LIBRO EVENTI', 'EVENT BOOK'), W / 2, BY - 22, { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  txt(tr('TROVATI ', 'FOUND ') + trovati.size + '/' + EVENTI.length, W / 2, BY - 8, { c: '#ffe9a8', o: null });
  const ora = performance.now(), durata = giro ? (giro.copertina ? 750 : 560) : 1;
  const u = giro ? Math.min(1, (ora - giro.t0) / durata) : 1;
  if (u >= 1 && giro) { giro = null; giroFinito = ora; }
  const apertura = giro && giro.copertina && u < 0.5;
  libroAperto(apertura);
  // i disegni della pagina (foto con le animazioni, testi, numeri) aspettano che il foglio abbia finito di girare, poi sfumano dentro
  const visibile = giro ? 0 : Math.min(1, (ora - giroFinito) / 260);
  if (visibile > 0) {
    X.save(); X.globalAlpha = visibile;
    const e = EVENTI[libroPagina]; paginaFoto(e, CS); paginaTesto(e, CD, PD);
    numeriPagina(libroPagina * 2 + 1);
    X.restore();
  }
  if (giro) paginaCheGira(u, giro.dir, giro.copertina);
}

// --- durante il gioco: l'avviso «nuovo evento nel libro», in alto, per qualche secondo ---
export function drawAvvisoLibro() {
  if (!avviso || (state !== 'play' && state !== 'countdown' && state !== 'dying')) return;
  const dt = (performance.now() - avviso.t0) / 1000; if (dt > 3.2) { avviso = null; return; }
  const a = Math.min(1, dt * 4, (3.2 - dt) * 3), y = Math.round(24 - (1 - Math.min(1, dt * 4)) * 10);
  X.globalAlpha = a;
  roundRect(18, y, 144, 26, 8, 'rgba(20,10,30,0.45)'); roundRect(18, y - 1, 144, 26, 8, '#fff3d4');
  libroIcona(22, y + 4);
  text(tr('NUOVO NEL LIBRO!', 'NEW IN THE BOOK!'), 100, y + 2, { c: '#b0451f', o: null });
  // il titolo deve stare nel box, a destra del libretto (da x 49 a 157): se è lungo (IL FURTO DELLA BANDIERA) si rimpicciolisce
  const tit = L(avviso.e.titolo), k = Math.min(1, 108 / textW(tit, 1, false));
  if (k < 1) { X.save(); X.translate(103, y + 13 + (1 - k) * 3); X.scale(k, k); text(tit, 0, 0, { c: '#2e3192', o: null }); X.restore(); }
  else text(tit, 100, y + 13, { c: '#2e3192', o: null });
  X.globalAlpha = 1;
}
function sblocca(e) {
  if (trovati.has(e.id)) return;
  trovati.add(e.id); nuovi.add(e.id); salva();
  avviso = { e, t0: performance.now() };
  try { sfx.score(); } catch (er) {}
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaLibroEventi() {
  const leggi = (k) => { try { const a = JSON.parse(store.get(k) || '[]'); return new Set(Array.isArray(a) ? a.filter(id => EVENTI.some(e => e.id === id)) : []); } catch (er) { return new Set(); } };
  trovati = leggi(LIBRO_KEY); nuovi = leggi(NUOVI_KEY);
  setInterval(() => {
    if (state !== 'play') return;
    const ora = performance.now();
    if (zone === 'esn' && zoneFade >= 1) EVENTI_VISTI.maialini = ora;   // Ettore ed Enea stanno sulla scrivania della sede
    for (const e of EVENTI) if (ora - (EVENTI_VISTI[e.id] || -1e9) < 400) sblocca(e);
  }, 200);
}
