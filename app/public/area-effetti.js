// Effetti dell'area: installazione dell'app con la sua guida, ricerca nelle sigle e scelta della lingua.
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

