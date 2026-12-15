// Effetti dell'area (aggiungi alla Home, canarino).
  (function () {
    var sez = document.getElementById("app-home"); if (!sez) return;
    var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    if (standalone) sez.classList.add("installata");
    var richiesta = null;
    // Se il browser offre l'installazione, l'app NON è installata: vale anche dopo una disinstallazione, quindi toglie un «già installata» rimasto in cache.
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); richiesta = e; sez.classList.remove("installata-fuori"); });
    window.addEventListener("appinstalled", function () { sez.classList.remove("installata-fuori"); sez.classList.add("installata"); richiesta = null; });
    var ua = navigator.userAgent || "";
    var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    // iPhone: nei browser interni di altre app (Instagram, Facebook, WhatsApp...) «Aggiungi alla Home» non c'è. Non hanno la sigla «Safari/» o portano quella dell'app.
    var iosInApp = ios && (!/Safari\//.test(ua) || /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|Twitter|LinkedInApp|GSA\//.test(ua));
    // Android: app già installata (anche reinstallata) ma il sito è aperto in una scheda di Chrome. Il browser dice «installata» solo
    // con related_applications nel manifest (comunicazione/immagini/manifest.webmanifest). iPhone non ha un modo per saperlo.
    if (!standalone && navigator.getInstalledRelatedApps) {
      navigator.getInstalledRelatedApps().then(function (app) {
        if (app && app.length && !richiesta) sez.classList.add("installata-fuori");
      }).catch(function () {});
    }
    var guida = document.getElementById("app-guida");
    function apriGuida() {
      var soloAndroid = android && !ios;
      document.getElementById("app-ios").hidden = !ios;
      document.getElementById("app-android").hidden = !soloAndroid;
      document.getElementById("app-pc").hidden = ios || android;
      document.getElementById("app-ios-inapp").hidden = !iosInApp;
      document.getElementById("app-ios-nota").hidden = !ios;
      document.getElementById("app-android-nota").hidden = !soloAndroid;
      guida.hidden = false; document.getElementById("app-g-ok").focus();
    }
    function chiudiGuida() { guida.hidden = true; }
    document.getElementById("app-btn").addEventListener("click", function () {
      var r = richiesta;
      if (!r) return apriGuida();
      richiesta = null;   // l'evento si usa una volta sola: se si rifiuta, il tocco dopo mostra le istruzioni a mano
      r.prompt();
      r.userChoice.then(function (s) { if (s.outcome === "accepted") sez.classList.add("installata"); });
    });
    document.getElementById("app-g-x").addEventListener("click", chiudiGuida);
    document.getElementById("app-g-ok").addEventListener("click", chiudiGuida);
    guida.addEventListener("click", function (e) { if (e.target === guida) chiudiGuida(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !guida.hidden) chiudiGuida(); });
  })();
  // canarino che arriva in volo e si posa: anima .volo-in lungo un arco e poi lo sostituisce con .posato
  window.atterraggio = function (scena, ritardo) {
    if (!scena) return;
    var volo = scena.querySelector(".volo-in"), posato = scena.querySelector(".posato");
    if (!volo || !posato) return;
    var ridotto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (ridotto || !volo.animate) { posato.classList.add("fermo"); return; }
    posato.classList.remove("fermo"); posato.style.opacity = 0;
    var P = [[-560, -70], [-390, -170], [-140, -120], [0, 0]], N = 90, F = [], ARR = 0.88;
    function bez(t, k) { var u = 1 - t; return u*u*u*P[0][k] + 3*u*u*t*P[1][k] + 3*u*t*t*P[2][k] + t*t*t*P[3][k]; }
    for (var i = 0; i <= N; i++) {
      var t = i / N, tt = Math.min(1, t / ARR), s = 1 - Math.pow(1 - tt, 2.2);
      var x = bez(s, 0), y = bez(s, 1), s2 = Math.min(1, s + 0.01), dx = bez(s2, 0) - x, dy = bez(s2, 1) - y;
      var ang = (dx === 0 && dy === 0) ? 0 : Math.atan2(dy, dx) * 180 / Math.PI * 0.35;
      var e = tt < 0.7 ? 0 : (tt - 0.7) / 0.3; e = e * e * (3 - 2 * e); ang = ang * (1 - e);
      var bob = Math.sin(tt * 2 * Math.PI * 5) * 6 * (1 - tt);
      var op = t < 0.04 ? t / 0.04 : t < 0.9 ? 1 : Math.max(0, 1 - (t - 0.9) / 0.1);
      F.push({ offset: t, opacity: op, transform: "translate(" + x.toFixed(1) + "px," + (y + bob).toFixed(1) + "px) rotate(" + ang.toFixed(1) + "deg)" });
    }
    var D = ritardo || 500, T = 2100;
    volo.animate(F, { duration: T, delay: D, easing: "linear", fill: "both" });
    posato.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T * 0.14, delay: D + T * 0.86, easing: "ease-in-out", fill: "forwards" })
      .finished.then(function () { posato.style.opacity = ""; posato.classList.add("fermo"); });
  };
  // ricerca nelle sigle (attivata quando l'area è caricata)
  window.attivaSigle = function (C) {
    var inp = C.querySelector("#sigle-cerca"); if (!inp) return;
    var righe = [].slice.call(C.querySelectorAll(".sigle-tab tbody tr:not(.sg-gruppo)")), vuoto = C.querySelector(".sigle-vuoto");
    inp.addEventListener("input", function () {
      var q = inp.value.trim().toLowerCase(), n = 0;
      righe.forEach(function (r) { var ok = !q || r.textContent.toLowerCase().indexOf(q) >= 0; r.hidden = !ok; if (ok) n++; });
      C.querySelectorAll(".sigle-tab tbody").forEach(function (tb) { var g = tb.querySelector(".sg-gruppo"); if (g) g.hidden = !tb.querySelector("tr:not(.sg-gruppo):not([hidden])"); });
      vuoto.hidden = n > 0;
    });
  };
  (function () {
    var btns = document.querySelectorAll("[data-set-lang]");
    function apply(l) {
      var h = document.documentElement; h.setAttribute("data-lang", l); h.lang = l;
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-set-lang") === l ? "true" : "false"); });
      document.querySelectorAll("[data-label-en]").forEach(function (el) { el.setAttribute("aria-label", el.getAttribute(l === "en" ? "data-label-en" : "data-label-it")); });
      try { localStorage.setItem("pn-lang", l); } catch (e) {}
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-set-lang")); }); });
    apply(document.documentElement.getAttribute("data-lang") || "it");
  })();

