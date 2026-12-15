// Script del sito pubblico.
  function lang() { return document.documentElement.getAttribute("data-lang") === "en" ? "en" : "it"; }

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
    apply(lang());
  })();

  // ---- Movimento con lo scorrimento (torre, canarini, cuori) ----
  (function () {
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-par]"));
    var ridotto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (ridotto || !els.length) return;
    var pending = false;
    function update() {
      pending = false;
      var vh = window.innerHeight;
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var speed = parseFloat(el.getAttribute("data-par")) || 0;
        var max = parseFloat(el.getAttribute("data-max")) || 60;
        var c = r.top + r.height / 2 - vh / 2;
        var t = Math.max(-max, Math.min(max, -c * speed));
        el.style.translate = "0 " + t.toFixed(1) + "px";
      });
    }
    function req() { if (!pending) { pending = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    update();
  })();

  // ---- Date dell'edizione, iniettate da Base.astro ----
  var ED = window.__PN_EDIZIONE__ || { inizioMs: 0, accoglienzaMs: 0, fineMs: 0, giorni: [] };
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

  // ---- Menu su schermi stretti ----
  (function () {
    var btn = document.querySelector(".menu-btn");
    var nav = document.getElementById("menu");
    if (!btn || !nav) return;
    function set(open) { nav.classList.toggle("open", open); btn.setAttribute("aria-expanded", open ? "true" : "false"); }
    btn.addEventListener("click", function () { set(!nav.classList.contains("open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".top")) set(false); });
  })();

  (function () {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("anim");
    // comparsa morbida di schede e blocchi
    var gruppi = document.querySelectorAll(".stat, .giorno, .tile, .valore, .voce, .motor, .famosi, .membro, .loghi img, .chip");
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
    var OSTACOLI = "h1,h2,h3,h4,p,li,img,svg,a,button,input,textarea,select,iframe,figure,article,.stat,.giorno,.tile,.valore,.voce,.motor,.famosi,.chips,.loghi,.mappa-wrap,.poster,.orn,.membro,.section-head,table,label";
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
  (function () {
    document.querySelectorAll(".tile, .valore, .reggio .voce.con-foto").forEach(function (b) { b.tabIndex = 0; });
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  })();
  (function () {
    var motor = document.querySelector(".motor"); if (!motor) return;
    var box = motor.querySelector(".mv-box"), attivo = null;
    function mostra(pin) {
      var n = pin.getAttribute("data-n"), d = motor.querySelector('.mv-dati[data-n="' + n + '"]');
      motor.querySelectorAll(".pin.on").forEach(function (p) { p.classList.remove("on"); });
      pin.classList.add("on"); attivo = pin;
      box.innerHTML = d.innerHTML; box.hidden = false;
      box.style.animation = "none"; box.offsetWidth; box.style.animation = "";
      var mr = motor.getBoundingClientRect(), pr = pin.getBoundingClientRect();
      var bw = box.offsetWidth, bh = box.offsetHeight;
      var cx = pr.left + pr.width / 2 - mr.left, top = pr.top - mr.top - bh - 14;
      if (top < 0) top = pr.bottom - mr.top + 14;
      box.style.left = Math.max(8, Math.min(mr.width - bw - 8, cx - bw / 2)) + "px";
      box.style.top = top + "px";
    }
    function nascondi() { box.hidden = true; motor.querySelectorAll(".pin.on").forEach(function (p) { p.classList.remove("on"); }); attivo = null; }
    motor.querySelectorAll(".pin").forEach(function (pin) {
      pin.addEventListener("mouseenter", function () { mostra(pin); });
      pin.addEventListener("mouseleave", nascondi);
      pin.addEventListener("focus", function () { mostra(pin); });
      pin.addEventListener("blur", nascondi);
      pin.addEventListener("click", function (e) { e.stopPropagation(); if (attivo === pin) nascondi(); else mostra(pin); });
      pin.addEventListener("keydown", function (e) { if (e.key === "Escape") nascondi(); });
    });
    document.addEventListener("click", function (e) { if (attivo && !e.target.closest(".pin")) nascondi(); });
  })();
  (function () {
    var c = document.getElementById("carosello"); if (!c) return;
    var track = c.querySelector(".car-track"), dots = c.querySelectorAll(".car-dots button"), n = dots.length, i = 0, timer;
    var ridotto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function vai(k) { i = (k + n) % n; track.style.transform = "translateX(" + (-100 * i) + "%)"; dots.forEach(function (d, j) { d.classList.toggle("on", j === i); }); }
    function avvia() { if (ridotto) return; clearInterval(timer); timer = setInterval(function () { vai(i + 1); }, 5000); }
    c.querySelector(".car-prev").addEventListener("click", function () { vai(i - 1); avvia(); });
    c.querySelector(".car-next").addEventListener("click", function () { vai(i + 1); avvia(); });
    dots.forEach(function (d, j) { d.addEventListener("click", function () { vai(j); avvia(); }); });
    c.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") { vai(i - 1); avvia(); } if (e.key === "ArrowRight") { vai(i + 1); avvia(); } });
    c.addEventListener("mouseenter", function () { clearInterval(timer); });
    c.addEventListener("mouseleave", avvia);
    var x0 = null;
    c.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; x0 = e.clientX; });
    c.addEventListener("pointerup", function (e) { if (x0 === null) return; var dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { vai(i + (dx < 0 ? 1 : -1)); avvia(); } });
    avvia();
  })();
  (function () {
    var v = document.querySelector(".ta-volo"); if (!v || !v.animate) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var P = [[340, -40], [225, -95], [75, -45], [0, 0]], N = 120, frames = [], FIN = 16, ARR = 0.86;
    function bez(t, k) { var u = 1 - t; return u*u*u*P[0][k] + 3*u*u*t*P[1][k] + 3*u*t*t*P[2][k] + t*t*t*P[3][k]; }
    for (var i = 0; i <= N; i++) {
      var t = i / N, tt = Math.min(1, t / ARR), s = 1 - Math.pow(1 - tt, 2.4);
      var x = bez(s, 0), y = bez(s, 1);
      var s2 = Math.min(1, s + 0.01), dx = bez(s2, 0) - x, dy = bez(s2, 1) - y;
      var ang = (dx === 0 && dy === 0) ? FIN : Math.atan2(dy, -dx) * 180 / Math.PI * 0.45;
      var e = tt < 0.7 ? 0 : (tt - 0.7) / 0.3; e = e * e * (3 - 2 * e);
      ang = ang * (1 - e) + FIN * e;
      var bob = Math.sin(tt * 2 * Math.PI * 6.5) * 4 * (1 - tt);
      var op = t < 0.9 ? 1 : Math.max(0, 1 - (t - 0.9) / 0.1);
      frames.push({ offset: t, opacity: op, transform: "translate(" + x.toFixed(2) + "%," + (y + bob).toFixed(2) + "%) rotate(" + ang.toFixed(2) + "deg)" });
    }
    var D = 850, T = 1900;
    var anim = v.animate(frames, { duration: T, delay: D, easing: "linear", fill: "both" });
    // l'uccellino posato compare mentre quello in volo chiude le ali: dissolvenza incrociata
    var posato = document.querySelector(".ta-bird");
    if (posato) posato.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T * 0.12, delay: D + T * 0.88, easing: "ease-in-out", fill: "backwards" });
    var near = v.querySelector(".l-near"), far = v.querySelector(".l-far"), body = v.querySelector(".l-body");
    function rallenta() {
      var t = anim.currentTime == null ? 0 : (anim.currentTime - D) / T;
      if (t < 0.74) {
        var rate = t < 0.6 ? 1 : Math.max(0.45, 1 - (t - 0.6) * 2.4);
        [near, far, body].forEach(function (im) { im.getAnimations().forEach(function (a) { a.playbackRate = rate; }); });
        requestAnimationFrame(rallenta);
      } else {
        // ultime battute: le ali si richiudono lungo il corpo
        [near, far, body].forEach(function (im) { im.getAnimations().forEach(function (a) { a.cancel(); }); });
        near.animate([{ transform: "rotate(-10deg)" }, { transform: "rotate(30deg) scale(0.7, 0.5)", opacity: 0.6 }], { duration: 280, easing: "ease-in-out", fill: "forwards" });
        far.animate([{ transform: "rotate(10deg)" }, { transform: "rotate(-24deg) scale(0.6, 0.45)", opacity: 0 }], { duration: 280, easing: "ease-in-out", fill: "forwards" });
      }
    }
    requestAnimationFrame(rallenta);
  })();
  (function () {
    var box = document.getElementById("oggi-box"); if (!box) return;
    var GIORNI = ED.giorni || [];
    var NOMI = { it: ["Primo giorno", "Secondo giorno", "Terzo giorno", "Quarto giorno"], en: ["Day one", "Day two", "Day three", "Day four"] };
    var GG = { it: [], en: [] };
    GIORNI.forEach(function (g) {
      var d = new Date(g + "T12:00:00Z");
      GG.it.push(d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
      GG.en.push(d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
    });
    var prova = parseInt(new URLSearchParams(location.search).get("anteprima"), 10);
    function giorno() {
      if (prova >= 1 && prova <= 3) return prova - 1;
      if (prova === 4) return -1;
      var now = Date.now(); if (now < START || now >= END) return -1;
      return Math.min(2, Math.floor((now - START) / 86400000));
    }
    function aggiorna() {
      var d = giorno();
      document.querySelectorAll(".giorno").forEach(function (g) {
        var on = +g.getAttribute("data-giorno") === d + 1;
        g.classList.toggle("oggi", on);
        var b = g.querySelector(".badge-oggi");
        if (on && !b) { b = document.createElement("span"); b.className = "badge-oggi"; g.insertBefore(b, g.firstChild); }
        if (!on && b) b.remove();
        if (b) b.innerHTML = '<span class="it">Oggi</span><span class="en" lang="en">Today</span>';
      });
      if (d < 0) { box.hidden = true; return; }
      box.hidden = false;
      document.getElementById("oggi-g").innerHTML = '<span class="it">' + (NOMI.it[d] || "") + ' · ' + (GG.it[d] || "") + '</span><span class="en" lang="en">' + (NOMI.en[d] || "") + ' · ' + (GG.en[d] || "") + '</span>';
    }
    aggiorna(); setInterval(aggiorna, 60000);
  })();
  (function () {
    var m = document.querySelector(".logo-mappa"); if (!m) return;
    function evidenzia(c, on) {
      m.querySelectorAll('[data-c="' + c + '"]').forEach(function (el) { el.classList.toggle("on", on); });
    }
    m.querySelectorAll(".punto, .col-box").forEach(function (el) {
      var c = el.getAttribute("data-c");
      el.addEventListener("mouseenter", function () { evidenzia(c, true); });
      el.addEventListener("mouseleave", function () { evidenzia(c, false); });
      el.addEventListener("focus", function () { evidenzia(c, true); });
      el.addEventListener("blur", function () { evidenzia(c, false); });
    });
    m.querySelectorAll(".punto").forEach(function (p) {
      p.addEventListener("click", function () {
        var b = m.querySelector('.col-box[data-c="' + p.getAttribute("data-c") + '"]');
        if (window.innerWidth <= 860) b.scrollIntoView({ behavior: "smooth", block: "center" });
        b.focus({ preventScroll: true });
      });
    });
  })();