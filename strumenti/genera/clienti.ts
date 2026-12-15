// Client dei moduli accesi: il generatore importa solo i moduli che hanno app/modulo.ts.
import type { Manifesto } from "./manifesto.js";

export const componiClienti = (moduli: readonly Manifesto[]): string => {
  const conClient = moduli.filter((m) => m.app?.modulo);
  const importazioni = conClient
    .map((m, i) => `import * as modulo${i} from "../moduli/${m.id}/${m.app!.modulo!.replace(/\.ts$/, ".js")}";`)
    .join("\n");
  const voci = conClient.map((m, i) => `  ${JSON.stringify(m.id)}: modulo${i},`).join("\n");
  return `// File generato da npm run genera: non modificare a mano.
import type { ModuloClient } from "../app/src/scripts/area/moduli";
${importazioni}
export const MODULI: Record<string, ModuloClient> = {
${voci}
};
`;
};
