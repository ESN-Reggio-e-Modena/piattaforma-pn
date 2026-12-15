# Modular PN platform — general plan for phases 1–7

**Spec:** [progetto.md](progetto.md) (in Italian) · the per-phase detailed plans are not kept in this repository.

This document says **what is done in each phase and how to tell it is finished**. It is not the execution plan: the step-by-step plan (tests, signatures, commands) of each phase is written **at the start of that phase**, with the planning skill, after the previous phase's report. That way each plan starts from what the previous phase actually produced, and Phase 0 can still change everything (spec §9).

**Language convention:** this plan is in English; the project's code, comments, error messages and commit messages stay in **Italian**, and identifiers (`edizione`, `moduli`, `generato`, `colazioni`, `navette`…) are Italian on purpose.

Path abbreviations used in the appendix: `F` = `functions/src`, `L` = `functions/src/lib`, `T` = `functions/test`, `C` = `app/src/components/area/Contenuto.astro`, `S` = `app/src/scripts/area`, `Y` = `comunicazione/contenuti/area.yaml`, `AT` = `app/test`, `ST` = `strumenti`.

**Rules valid in every phase**

- Until `v1.0` the construction repo is private, publishes nothing and never touches il progetto Firebase del 2026.
- At the end of every task: `npm run valida && npm run tipi && npm test` green, and the matrix (`npm run matrice`) green from Phase 1.
- Tests move first, then code: every 2026 test must pass unchanged (apart from names) on the moved code.
- Security rules are never weakened: the 2026 rules tests pass against the **generated** rules in every phase.
- Branches and Pull Requests from Phase 1: `main` of the temporary repo stays green.

---

## Phase 1 — Skeleton and complete generator

**Goal:** 2026 works identically, but is now **generated** from `edizione/`, `nucleo/`, `moduli/`.
**Depends on:** Phase 0 report with verdict "si continua".

Tasks:

1. **Edition schemas** (`strumenti/genera/` + `app/src/schemi.ts`): `edizione.yaml`, `firebase.yaml`, `gruppi.yaml`, `sito.yaml`, `moduli.yaml` with `zod` and Italian messages; a single reader used by the app, the Functions (through `generato/edizione.generata.ts`) and the tools.
2. **Complete manifest** (spec §5.2): all fields, including `opzioni`, `richiedeGruppi`, `fontiDrive`, `interruttori`, `linkLive`, `indici`, `headerHosting`.
3. **Texts:** merge of each module's `testi.yaml` with `edizione/contenuti` (the edition wins); the validator reports missing keys **and unused keys** (gap L2).
4. **Single registry** that produces: area sections, panel tabs, live switches and links, sections reachable from Bacheca notices, roles. It replaces `SEZIONI`, `INTERRUTTORI`, `LINK_DOCUMENTI`, `SEZIONI_AVVISO`, `RUOLI_PANNELLO` and fixes bug B2.
5. **Hosting headers, Firestore indexes and `.firebaserc`** composed from the manifests and from `edizione/firebase.yaml`.
6. **Guardian tests** (like `app/test/sezioni-spente.test.ts`) rewritten against the registry; new test: every `data-sezione` of the app is in the registry and vice versa.
7. **CI:** the `Controlli` workflow runs the matrix (subset: all, core only, touched modules); the full matrix runs with "Run workflow".
8. **Commands:** `npm run moduli` (lists enabled and disabled modules and their dependencies); the guided flow (`controlla`, `salva`) runs `genera`.
9. **Move the core** into the `nucleo/` folders (functions, rules, lib, app) only if Phase 0 confirmed the generator holds; otherwise it stays where it is.

**Exit:** build and tests green with the matrix; no hand-written list of sections outside the registry.

## Phase 2 — Cleaned-up core and removed features

**Goal:** a small core, with dates, time zone, groups and project read from the edition, and without the removed features.
**Depends on:** Phase 1.

Tasks (in this order: remove first, split after):

1. **Remove the features listed in spec §2bis**, one at a time with green tests between each: Notifiche (keeping the Bacheca's **automatic translation of notices**, separated from `notificaAvviso`), Presenze and check-in (the informational section stays), Mappa, Aiuto, Playlist, the Assemblea section and **ODG live** (with `adessoDopo.ts` reduced to the programme only and the `assemblea` field removed from the programme schema), the canary tutorial (Guida). The acronyms (sigle) come out of the Assemblea block as a section of their own.
2. **Dates and time zone (B8):** helper `oraLocale(giorno, "HH:MM")` and `giorniEvento()` from the edition, with tests on a winter and a summer date; replace the hand-written spots (list in the inventory: `turni.ts`, `turniBibbia.ts`, `turniAltriFogli.ts`, `presenze*` if still present, `flappyConfig.ts`, `flappyLogica.ts`, `registraConsensi.ts`, `schemi.ts` regex `2026-12-1[1-3]`, `scripts/turni.ts`, `notificheCalendario.ts` if still present, `liveArea.ts`, `social.ts`, `conto.ts`, `public/sito.js`, the `data-dal/data-al` of `C`).
3. **Groups and roles (B5):** `edizione/gruppi.yaml` (ids `partecipante` and `oc` fixed, others free); Firestore rules generated from the groups; one single definition of "staff" and of `GRUPPI` (today in 4 copies); a test that keeps client and server identical.
4. **Firebase configuration** from `edizione/firebase.yaml` (`app/src/lib/config.ts`, `ST/lib/progetto.ts`, `functions/.env.*`).
5. **Split the large files:** `C` (631 lines) into one component per section plus a single `SezioneContenuto` component driven by YAML for text-only sections; `avvio.ts` (308), `liveArea.ts`, `admin.astro` (397) and `admin.ts`; `area.css` (1207) and `sito.css` (575) by section. Target: no file over 400 lines. The OC contacts (today phone numbers written in `C`) move to `edizione/contatti.yaml`, with a validator that rejects personal numbers and emails not marked as public (spec §8).
6. **Generic subscriber import (B3):** `lista.ts` with column mapping in `edizione/` and `campiProfilo` declared by the modules ("always / only if present" rule: the pack is no longer zeroed).
7. **`lib/excel` and `nomi`** in the core: the `Foglio` type, `roomingExcel`, `excelUnioni`.
8. **Missing core tests (L1):** `avvio.ts`, `stato.ts`, `accessiAdmin.ts`, `statoAccessi`, `esportaConsensi`, `invitaPartecipanti`, `traduci.ts`.

**Exit:** the "core only" matrix is green; a `grep` for `2026`, `Modena`, `pn-2026` in the core finds only the sample edition; no code file over 400 lines in the core.

## Phase 3 — Modules, one at a time

**Goal:** each of the 11 remaining modules is a self-contained folder, enabled and disabled without breakage.
**Depends on:** Phase 2. **Order:** `colazioni` → `navette` → `alloggi-oc` → `rooming` → `pack-fee` → `badge` → `intolleranze` → `turni` → `drive-sync` (sources registry) → `programma` (with the content sections) → `gioco`.

**Recipe for each module** (repeated; one plan per module, written before starting it):

1. Inventory of the module's files from the appendix, and a `grep` check that none is missing.
2. Move the module's tests **first** into `moduli/<id>/test/` and verify they still run (on code not yet moved).
3. Move the code into `moduli/<id>/{app,functions,regole}/`; detach the shared hooks (registry, `sincronizzaFile`, rules, subscriber import) and carry them into the manifest.
4. Write `modulo.yaml`, `testi.yaml`, `opzioni` (visibility, window, title, links) and `LEGGIMI.md`.
5. Fix the bugs assigned to the module (spec §10) and add the missing tests.
6. Code review (`/code-review`) of the moved module.
7. Matrix: build and tests green with the module enabled, disabled and with the core only; a `grep` of the module's id outside its folder finds only the generated registry.
8. Commit and Pull Request.

Notes per module:

- `drive-sync`: after `turni`, `rooming`, `navette` and `alloggi-oc` because their sources register with it; the registry is born here and the sources already moved are connected to it.
- `gioco`: last; it is isolated with the Modena theme as a sample theme, **only if the asset rights are clear** (spec §9bis); otherwise it stays in the archive. It loses the automatic ODG pauses (they are set by hand).
- `programma` and the content sections are not in the 14/12 inventory: they are inventoried at the start.

**Exit:** the full matrix is green; every module has a `LEGGIMI.md` and a valid manifest.

## Phase 4 — Block-based public site

**Goal:** the public site is composed from `edizione/sito.yaml` and no longer contains Modena or 2026 in the code.
**Depends on:** Phase 2 (edition and time zone).

Tasks: configurable blocks (Hero, Evento, Programma, Conferenza, Volontariato, a single **Città** block in place of Modena and Reggio, "Chi organizza" in place of EsnMore and Valori, Meet the OC, partners); a title component with the logo image from `edizione/immagini/` and a text fallback (instead of the hand-drawn SVG); the "Add to calendar" link, meta tags and description generated from the edition; the countdown in `public/sito.js` from the edition; a test of every block enabled/disabled.

**Exit:** a `sito.yaml` with only three blocks produces a valid site.

## Phase 5 — Zero edition, leftover cleanup and publication audit

**Goal:** the repo contains a **neutral sample edition** and no 2026 leftover.
**Depends on:** Phases 1–4.

Tasks:

1. **Neutral sample edition:** fictitious name, city, dates and texts in IT/EN; neutral images; the "2026 example" modules disabled by default.
2. **`controlla-edizione` (leftover hunter):** a word list (`2026`, `Modena`, `Reggio`, `MoRe`, `pn-2026`, `esnmore`), phone-number shapes, Canva/Drive/Forms/WhatsApp links, emails; it fails if it finds them outside the sample folder; it flags "DA FORNIRE" placeholders.
3. **Parameterised workflows** (no id or domain written inside; they read `edizione/firebase.yaml`; they run `genera`): `Pubblica`, `Anteprima`, `Controlli` for the **edition repos**.
4. **Guided procedure** `npm run nuova-edizione` and `npm run nuovo-modulo`; `docs/NUOVA-EDIZIONE.md` in Italian for people who don't program; generic `CLAUDE.md` and flow (`AUTORIZZATI_SU_MAIN`); the 2026 guides replaced (`GUIDA-LOGIN.md` and similar).
5. **Publication audit (spec §9bis):** OC photos and names replaced by placeholders; licences of audio, images and fonts (`harmoni.woff2`, canaries, letter); logos and trademarks; a secrets scan of the final tree; a dedicated review of the security rules (mandatory).
6. **Public repo:** `LICENSE` (open decision §13.6), a `README` for teams, `CONTRIBUTING.md`, report templates, `SECURITY.md`.

**Exit:** `controlla-edizione` clean; audit signed off by Mario.

## Phase 6 — Fresh-start trial and `v1.0`

**Goal:** a team that doesn't know the project gets to a live site following the guide alone.
**Depends on:** Phase 5.

Tasks: a throwaway Firebase project with its own secret; a non-technical person or a Claude session **with no context** follows `docs/NUOVA-EDIZIONE.md` from the start; every snag becomes a fix to the guide or to the guided procedure; the temporary guard `strumenti/test/costruzione.test.ts` is removed; the repo name is decided (§13.1) and `ESN-Reggio-e-Modena/<name>` is created public with **a single commit** from the final tree, marked as a template repo; tag `v1.0`; the 2026 repo is archived.

**Exit:** the trial edition's site is live, reached without touching code.

## Phase 7 — After the first release (outside the initial scope)

A themable game (engine separated from theme); a possible versioned engine and thin edition repos (approach 3 of the spec); new modules proposed by teams.

---

## Appendix — file map per module (14/12 inventory)

Drawn from reading the code; the removed features (Notifiche, Presenze, Mappa, Aiuto, Playlist, Assemblea, ODG, Guida) are already left out of these lists. Lines are indicative: re-verify them at the start of each module (step 1 of the recipe).

**colazioni** — Module-only: `L/colazioni.ts`, `T/colazioni.test.ts`, `ST/importa-colazioni.ts`, keys `colazione-*` of `Y`. Shared: `S/alloggio.ts` (lines 5–7 and 23–35: shows breakfast together with the rooming, tested in `AT/alloggio.test.ts`). Data: field `colazione[]`. Depends on: `nomi`, the `Foglio` type, `roomingExcel`. Not part of the Drive sync.

**navette** — Module-only: `L/navette.ts`, `T/navette.test.ts`, `S/navetta.ts`, `AT/navetta.test.ts`, keys `navetta-*` of `Y`. Shared: `F/sincronizzaFile.ts` (source `navette`, lines ~243–282, `CAMPO_NAVETTA="navettaSab"`), `S/liveArea.ts` (lines ~56–68), `C` (lines ~170–171 and the copies ~332 and ~388), `S/live.ts` (`navetteUrl`), `admin.astro`/`admin.ts` (field `live-navette-url`). Data: `partecipanti.navettaSab`, `impostazioni/navette`, `report/navette`. Warning: `leggiNavette` also exists in `L/turniAltriFogli.ts` with another meaning (B10).

**alloggi-oc** — Module-only: `L/alloggiCeneOc.ts`, `T/alloggiCeneOc.test.ts`, `S/alloggiOc.ts`, `AT/alloggiOc.test.ts`, `ST/importa-alloggi-oc.ts`, keys `oc-*` and `guida-alloggi-oc*` (the latter disappear with the tutorial). Shared: source in `sincronizzaFile.ts` (lines ~144–188), `S/liveArea.ts` (lines ~71–75), `C` (lines ~175–180), `L/accessi.ts` (`alloggiDelProfilo`, `ocNotti`). Data: `ocNotti`, `ocOspiti`, `ocCene`, `impostazioni/alloggiOc`, `report/alloggiOc`.

**rooming** — Module-only: `L/rooming.ts`, `L/roomingExcel.ts` and `L/excelUnioni.ts` (these two move to the core `lib/excel`), `T/rooming.test.ts`, `S/alloggio.ts`, `ST/importa-rooming.ts`, `docs/CHECK-ROOMING.md`, keys `rooming-*`. Shared: source in `sincronizzaFile.ts` (lines ~110–138), `S/liveArea.ts` (switch `roomingPubblicato`), `S/live.ts` (`roomingUrl`, `INTERRUTTORI`), `C` (section `sez-rooming`, lines ~478–488), `L/lista.ts` (columns hotel, camera, compagni), `F/confermaImport.ts` (`datiProfilo`), `L/accessi.ts`. Data: `alloggio`, `alloggioPre`, `alloggioPost`, `impostazioni/rooming`, `report/rooming`, `live/area.roomingPubblicato`.

**pack-fee** (Pre/Post packages and Fee Feste) — Module-only: `L/packFee.ts`, `T/packFee.test.ts`, `S/pack.ts`, `AT/pack.test.ts`, `ST/aggiorna-pack-fee.ts`, `ST/lib/convertiRiassunto.ts`, `ST/converti-riassunto.ts`, keys `pacchetto-*`, `pre-*`, `post-*`, `fee-*`. Shared: `L/lista.ts` (catalogue `PRE_n`/`POST_n`, `numeroPack`), `F/confermaImport.ts`, `S/avvio.ts` (`mostraPack`, names of the evenings), `S/stato.ts`, `S/accessiAdmin.ts` (`SERATE`), `S/social.ts` (event `pn-pack`), `C` (sections pre, post, social-fee, sconti). Data: `pacchetti[]`, `pack`, `off`; group `fee`. Requires the `fee` group (`richiedeGruppi`). Bug B3 (an import that zeroes the pack).

**badge** (badges and tickets) — Module-only: `L/badgeFile.ts`, `L/convertiBadge.ts`, `T/badgeFile.test.ts`, `S/badge.ts`, `S/biglietto.ts`, `ST/carica-badge.ts`, ticket assets, keys `badge-*`. Shared: `C` (section `sez-badge` and the two copies of the ticket), `S/avvio.ts` (clearing the `badge-v1` cache), `S/statoAccessi`/`L/accessi.ts` (counting), `firebase/storage.rules` (`badge/{uid}/{file}` and `badge/{file}`) with `firebase/test/storage.test.ts`. Data: field `badge{fronte,retro}`, Storage `badge/**`. `S/badge.ts` also shows the intolerances.

**intolleranze** — More a subscriber field than an isolated module: `S/intolleranze.ts` and `AT/intolleranze.test.ts`; parsing in `L/lista.ts`; `F/confermaImport.ts`; `F/statoAccessi.ts`, `L/accessi.ts`, `F/esportaConsensi.ts`, `S/accessiAdmin.ts`; section in `C` (lines ~182–186); keys `intolleranze`, `preferenze-alimentari`. Data: `intolleranze[]` in the profile (read by the participant and by the OC, R15).

**turni** — Module-only: `L/turni.ts`, `turniBibbia.ts`, `turniAltriFogli.ts`, `turniImport.ts`, `turniCambio.ts`; `F/turniGestione.ts`; `S/turniAdmin.ts`; `app/src/scripts/turni.ts`; tests `T/turniBibbia`, `turniAltriFogli`, `turniGestione`, `AT/turni.test.ts`; `ST/importa-turni.ts`; keys `turni-*`. Shared: source in `sincronizzaFile.ts` (lines ~82–108), `S/liveArea.ts` (lines ~70–156, listening to `turni` with `persone array-contains uid`), `C` (lines ~167–174), `admin.astro` (Turni tab), Firestore rule `turni` with `firebase/test/firestore.test.ts`. Data: `turni`, `impostazioni/turni`, `report/turni`. It no longer has notifications (removed). Requires `drive-sync`. Bug B7 (calendar 11–13 versus shifts 9–14).

**drive-sync** — `F/sincronizzaFile.ts` (463 lines), `T/sincronizzaFile.test.ts` (with emulator), `S/fileDriveAdmin.ts`, the "File da Drive" tab in `admin.astro`, rule `report`. Sources today: turni, rooming, alloggi OC, navette (the ODG is removed). It becomes a registry: each module declares its source in `fontiDrive` (parser and write), `drive-sync` discovers them. Data: `impostazioni/{fonte}`, `report/{fonte}`; roles `organizzatore` and `iscrizioni`.

**programma** — Not inventoried on 14/12. To be mapped at the start: `comunicazione/contenuti/programma.yaml`, `Programma.astro`, `Giorni.astro`, `adessoDopo.ts` (and `AT/adessoDopo.test.ts`), the `programma` schema in `app/src/schemi.ts` (without the `assemblea` field), `public/sito.js` (countdown, "today at the PN"), `S/conto.ts`, and the area's content sections (lettera, survival, trasporti, contatti, codice, sigle, volontariato, social programme, pranzo, check-in).

**gioco** — All of `app/src/gioco/` (`gioco.js`, 33 modules in `motore/`, `gioco.css`, `accesso.ts`, `dati/datiGioco.ts`), `app/src/scripts/gioco.ts`, `S/flappyAdmin.ts`, `S/flappyGioca.ts`, `app/src/pages/gioco.astro`, `app/src/components/gioco/corpo.html`, `app/public/gioco/*` and `gioco-sw.js`, `F/flappy.ts` (without the push callables, removed), `L/flappyConfig.ts`, `flappyFisica.ts`, `flappyLogica.ts`, `flappyNomi.ts`, tests `flappy*.test.ts`, `AT/accesso.test.ts`, `datiGioco.test.ts`, `dipendenze.test.ts`, `docs/FLAPPY-CANARY.md`. Shared: `S/avvio.ts` (`preparaGioco`), `C` (section `flappy`), `admin.astro` (Flappy tab) and `admin.ts`, `S/ruoliAdmin.ts`, `firebase.json` (headers of `/gioco` and `/gioco-sw.js`), rules `flappy/*` and `flappyGiocatori`. Data: `flappy/impostazioni`, `flappy/classifica`, `flappyGiocatori`, `flappyNomi`, `flappyConsensi`, `flappyCorse`. Asset rights to verify (spec §9bis).
