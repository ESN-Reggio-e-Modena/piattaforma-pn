// Firestore finto, in memoria, con il solo pezzo di API che usa Flappy Canary (doc, collection.where.get, count, transazioni, batch).
// Serve a provare la logica delle Functions anche dove non girano gli emulatori (es. senza Java). Le transazioni leggono lo stato
// precedente e applicano le scritture alla fine, come quelle vere (senza i tentativi in caso di conflitto).
type Dati = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const creaDbFinto = () => {
  const archivio = new Map<string, Dati>();
  let contatore = 0;
  let letture = 0;   // orologio delle letture: come il readTime vero, cresce sempre (anche se i test spostano l'ora indietro)

  const snap = (path: string) => {
    const dati = archivio.get(path);
    return {
      id: path.split("/").pop()!, exists: dati !== undefined, ref: riferimento(path),
      data: () => (dati ? structuredClone(dati) : undefined),
      get: (campo: string) => dati?.[campo],
    };
  };
  const scrivi = (path: string, dati: Dati, merge: boolean) => archivio.set(path, merge ? { ...(archivio.get(path) ?? {}), ...structuredClone(dati) } : structuredClone(dati));
  const aggiorna = (path: string, dati: Dati) => {
    if (!archivio.has(path)) throw Object.assign(new Error(`NOT_FOUND: ${path}`), { code: 5 });
    archivio.set(path, { ...archivio.get(path)!, ...structuredClone(dati) });
  };

  const riferimento = (path: string): any => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
    id: path.split("/").pop()!, path,
    get: async () => snap(path),
    set: async (d: Dati, o?: { merge?: boolean }) => { scrivi(path, d, !!o?.merge); },
    update: async (d: Dati) => { aggiorna(path, d); },
    delete: async () => { archivio.delete(path); },
  });

  const query = (nome: string, filtri: ((d: Dati) => boolean)[] = [], ord?: { campo: string; dir: string }, max?: number): any => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
    orderBy: (campo: string, dir = "asc") => query(nome, filtri, { campo, dir }, max),
    limit: (n: number) => query(nome, filtri, ord, n),
    where: (campo: string, op: string, v: unknown) => query(nome, [...filtri, (d) => (op === ">" ? d[campo] > (v as number) : op === "==" ? d[campo] === v : false)], ord, max),
    get: async () => {
      let docs = [...archivio.keys()].filter((p) => p.startsWith(`${nome}/`) && !p.slice(nome.length + 1).includes("/") && filtri.every((f) => f(archivio.get(p)!))).map(snap);
      if (ord) docs = docs.sort((a, b) => ((a.get(ord.campo) as number) - (b.get(ord.campo) as number)) * (ord.dir === "desc" ? -1 : 1));
      if (max !== undefined) docs = docs.slice(0, max);
      const rt = ++letture;
      return { docs, size: docs.length, readTime: { seconds: Math.floor(rt / 1e6), nanoseconds: (rt % 1e6) * 1000 } };
    },
    count: () => ({ get: async () => ({ data: () => ({ count: [...archivio.keys()].filter((p) => p.startsWith(`${nome}/`)).length }) }) }),
  });

  type Scrittura = () => void;
  const scritture = (): { coda: Scrittura[]; set: any; update: any; delete: any } => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const coda: Scrittura[] = [];
    return {
      coda,
      set: (r: { path: string }, d: Dati) => { coda.push(() => scrivi(r.path, d, false)); },
      update: (r: { path: string }, d: Dati) => { coda.push(() => aggiorna(r.path, d)); },
      delete: (r: { path: string }) => { coda.push(() => { archivio.delete(r.path); }); },
    };
  };

  return {
    archivio,
    doc: (p: string) => riferimento(p),
    collection: (n: string) => ({ ...query(n), doc: (id: string) => riferimento(`${n}/${id}`), add: async (d: Dati) => { const id = `auto${++contatore}`; scrivi(`${n}/${id}`, d, false); return riferimento(`${n}/${id}`); } }),
    runTransaction: async <T>(fn: (t: unknown) => Promise<T>): Promise<T> => {
      const s = scritture();
      const t = { ...s, get: async (x: { path?: string; get?: () => Promise<unknown> }) => (x.path ? snap(x.path) : x.get!()) };
      const r = await fn(t);
      s.coda.forEach((w) => w());
      return r;
    },
    batch: () => {
      const s = scritture();
      return { set: s.set, update: s.update, delete: s.delete, commit: async () => { s.coda.forEach((w) => w()); } };
    },
  };
};
