// Indirizzo per aprire una pagina del sito nel browser vero del telefono, uscendo dall'app della PN installata sulla Home.
// Serve per «aggiungi il gioco alla Home»: dentro l'app della PN il telefono non offre di installare un'altra app
// (su Android l'app della PN, che copre tutto il sito, si prenderebbe anche la pagina del gioco).
// Android: un intent che apre Chrome (se manca Chrome, la pagina normale). iPhone: x-safari-https apre Safari. Altrove: la pagina.
export const indirizzoNelBrowser = (percorso: string): string => {
  const pagina = new URL(percorso, location.origin);
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return `intent://${pagina.host}${pagina.pathname}${pagina.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(pagina.href)};end`;
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return `x-safari-${pagina.href}`;
  return pagina.href;
};
