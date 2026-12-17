// Script del sito pubblico.
  // ---- Lingua ----
  (function () {
    var btns = document.querySelectorAll("[data-set-lang]");
    function apply(l) {
      var h = document.documentElement;
      h.setAttribute("data-lang", l); h.lang = l;
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-set-lang") === l ? "true" : "false"); });
      document.querySelectorAll("[data-alt-en]").forEach(function (el) {
        if (!el.hasAttribute("data-alt-it")) el.setAttribute("data-alt-it", el.alt);
        el.alt = el.getAttribute(l === "en" ? "data-alt-en" : "data-alt-it");
      });
      document.querySelectorAll("[data-label-en]").forEach(function (el) {
        el.setAttribute("aria-label", el.getAttribute(l === "en" ? "data-label-en" : "data-label-it"));
      });
      try { localStorage.setItem("pn-lang", l); } catch (e) {}
      document.dispatchEvent(new Event("pn-lang"));
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-set-lang")); }); });
    apply(document.documentElement.getAttribute("data-lang") === "en" ? "en" : "it");
  })();

  // ---- Date dell'edizione, iniettate da Base.astro ----
  var ED = window.__PN_EDIZIONE__ || { inizioMs: 0, accoglienzaMs: 0, fineMs: 0 };
  var START = ED.inizioMs;
  // ---- Conto alla rovescia: inizio della PN (primo giorno, ore 10:30 del fuso dell'edizione) ----
  var ACCOGLIENZA = ED.accoglienzaMs;
  var END = ED.fineMs;
  var PROVA = parseInt(new URLSearchParams(location.search).get("anteprima"), 10); // ?anteprima=1/2/3 giorno, 4 = conclusa
  function countdownState(now) {
    if (PROVA >= 1 && PROVA <= 3) return { phase: "giorno", g: PROVA };
    if (PROVA === 4 || now >= END) return { phase: "fine" };
    if (now >= ACCOGLIENZA) return { phase: "giorno", g: Math.min(3, Math.floor((now - START) / 86400000) + 1) };
    var s = Math.floor((ACCOGLIENZA - now) / 1000);
    return { phase: "prima", d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  }
  (function () {
    var box = document.getElementById("countdown");
    if (!box) return;
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };
    var ultimo = "";
    function tick() {
      var st = countdownState(Date.now());
      if (st.phase !== "prima") {
        var chiave = st.phase + (st.g || "");
        if (chiave === ultimo) return; ultimo = chiave;
        box.classList.add("cd-stato");
        box.innerHTML = st.phase === "giorno"
          ? '<div class="label"><span class="it">La PN è iniziata</span><span class="en" lang="en">The PN has started</span></div><div class="msg"><span class="it">Giorno ' + st.g + '</span><span class="en" lang="en">Day ' + st.g + '</span></div>'
          : '<div class="msg"><span class="it">La PN si è conclusa</span><span class="en" lang="en">The PN is over</span></div><div class="label"><span class="it">Grazie a tutte le sezioni!</span><span class="en" lang="en">Thank you, sections!</span></div>';
        return;
      }
      document.getElementById("cd-d").textContent = st.d;
      document.getElementById("cd-h").textContent = pad(st.h);
      document.getElementById("cd-m").textContent = pad(st.m);
      document.getElementById("cd-s").textContent = pad(st.s);
    }
    tick();
    setInterval(tick, 1000);
  })();

  // ---- Comparsa morbida e cuori decorativi nelle fasce del sito ----
  (function () {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("anim");
    // comparsa morbida dei giorni del programma
    var gruppi = document.querySelectorAll(".giorno");
    var oss = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add("vis"); oss.unobserve(v.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    gruppi.forEach(function (el) {
      var fratelli = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.classList.add("rv"); el.style.setProperty("--rit", (fratelli % 5) * 90 + "ms"); oss.observe(el);
    });
    // uccellini e cuori
    var CUORE = '<svg viewBox="0 0 32 32"><use href="#i-cuore"/></svg>';
    var sezioni = document.querySelectorAll("section.band");
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function strato(sec) {
      var f = sec.querySelector(":scope > .fx");
      if (!f) { f = document.createElement("div"); f.className = "fx"; f.setAttribute("aria-hidden", "true"); sec.insertBefore(f, sec.firstChild); }
      return f;
    }
    var OSTACOLI = "h1,h2,h3,h4,p,li,img,svg,a,button,input,textarea,select,iframe,figure,article,.giorno,.orn,.section-head,table,label";
    function cuori(sec, quanti) {
      var f = sec.querySelector(":scope > .fx");
      var sr = sec.getBoundingClientRect();
      var ost = [];
      sec.querySelectorAll(OSTACOLI).forEach(function (el) {
        if (el.closest(".fx")) return;
        var r = el.getBoundingClientRect();
        if (r.width && r.height) ost.push([r.left - sr.left - 14, r.top - sr.top - 14, r.right - sr.left + 14, r.bottom - sr.top + 14]);
      });
      if (!f) f = strato(sec);
      var vtop = Math.max(0, -sr.top), vbot = Math.min(sr.height, window.innerHeight - sr.top);
      f._attivi = (f._attivi || []).filter(function (o) { return o[4] > Date.now(); });
      var messi = f._attivi, n = quanti || 2 + Math.floor(Math.random() * 2);
      for (var k = 0; k < n; k++) {
        var size = rnd(30, 56), x, y, ok = false;
        for (var t = 0; t < 40 && !ok; t++) {
          x = rnd(6, sr.width - size - 6); y = rnd(vtop + 10, Math.max(vtop + 11, vbot - size - 10));
          ok = ost.concat(messi.map(function (o) { return o.slice(0, 4); })).every(function (o) { return x + size < o[0] || x > o[2] || y + size < o[1] || y > o[3]; });
        }
        if (!ok) continue;
        messi.push([x - 40, y - 60, x + size + 40, y + size + 40, Date.now() + 3300]);
        (function (x, y, size, k) {
          setTimeout(function () {
            var d = document.createElement("div"); d.innerHTML = CUORE;
            var c = d.firstChild;
            c.setAttribute("class", "fx-cuore");
            c.style.width = c.style.height = size + "px";
            c.style.left = x + "px"; c.style.top = y + "px";
            c.style.rotate = rnd(-18, 18).toFixed(0) + "deg";
            f.appendChild(c);
            setTimeout(function () { c.remove(); }, 3200);
          }, k * 420 + rnd(0, 250));
        })(x, y, size, k);
      }
    }
    var visti = new WeakMap();
    var oss2 = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) {
        if (!v.isIntersecting) return;
        var t = Date.now(), prima = visti.get(v.target) || 0;
        if (t - prima < 15000) return;
        visti.set(v.target, t);
        cuori(v.target);
      });
    }, { threshold: 0.3 });
    sezioni.forEach(function (s) { oss2.observe(s); });
    // cuori continui anche restando fermi
    setInterval(function () {
      if (document.hidden) return;
      var vis = [].filter.call(sezioni, function (s) { var r = s.getBoundingClientRect(); return r.bottom > 80 && r.top < window.innerHeight - 80; });
      if (vis.length) cuori(vis[Math.floor(Math.random() * vis.length)], 1);
    }, 3200);
  })();
