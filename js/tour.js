/* Welcome tour (home page only): a "Marcus" pointer flies in, greets visitors, then moves
   by itself through 5 stops in the hero and the sidebar, typing a short line at each one.
   Nothing is dimmed or locked: the page stays usable, and as soon as the visitor clicks, taps,
   scrolls or presses a key, Marcus leaves. He only points; he never opens a page or sends anything.
   It plays by itself only on a visitor's first visit (remembered in the browser), and never when
   someone comes back to the home page from another page of the site.
   Replay: the button beside the theme button, or add  ?tour  to the end of the address.
   To change the speed, edit SPEED below.
   To change the words or the stops, edit GREETING and STOPS below. Prices are typed here, so
   update them if the Pricing page changes. */
(function () {
  "use strict";
  /* all times are in milliseconds: smaller = faster */
  var SPEED = {
    start: 700,        /* delay after the page opens */
    move: 600,         /* time to glide to the next item (keep in step with .tr-cur in tour.css) */
    letter: 18,        /* per typed letter */
    pause: 80,         /* after punctuation */
    read: 700,         /* minimum reading time once a line is typed... */
    readLetter: 18     /* ...plus this much per letter */
  };

  /* the film counts come from films.js, so they stay correct when you add films */
  function count(re, one, many) {
    var n = (window.SITE_FILMS || []).filter(function (f) { return re.test(f[2]); }).length;
    return (n > 1 ? n + " " : "") + (n === 1 ? one : many);
  }

  var GREETING = "Hi! I’m Marcus. Welcome to my website.";
  var STOPS = [
    { at: "#hero .s-promise", say: "You pay only after you approve, with 2–3 revision rounds." },
    { at: '#hero .s-btns a[href="#work"]', say: "Watch our recent wedding films here." },
    { at: '#sb .sb-nav a[href="portfolio.html"]', side: true,
      say: function () { return "Portfolio: see " + count(/highlight/i, "highlight film", "highlight films") + " and " + count(/teaser/i, "teaser", "teasers") + "."; } },
    { at: '#sb .sb-nav a[href="pricing.html"]', side: true, say: "Pricing: teasers from $85, highlight films from $200." },
    { at: '#hero .s-btns a[href="contact.html"]', say: "Ready? Hit \"work with me\". We reply within one business day." }
  ];

  var D = document,
      force = /[?&]tour\b/.test(location.search),
      reduce = matchMedia("(prefers-reduced-motion:reduce)"),
      drawerMode = matchMedia("(max-width:1023.98px)"),   /* same breakpoint as sidebar.css */
      ACTIONS = ["pointerdown", "touchstart", "wheel", "keydown"];

  /* true when the website is being opened or refreshed; false for Back/Forward or moving between its pages */
  function freshOpen() {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    if (nav && nav.type === "back_forward") return false;
    if (nav && nav.type === "reload") return true;
    try { return !D.referrer || new URL(D.referrer).origin !== location.origin; } catch (e) { return true; }
  }

  if (!D.getElementById("hero")) return;

  var stopTour = null;   /* set while the tour is running */
  var drawerOpen = function () { var s = D.getElementById("sb"); return !!s && s.classList.contains("drawer-open"); };

  /* ---------- replay button, beside the theme button in the sidebar / menu ---------- */
  (function () {
    var theme = D.getElementById("sbTheme"); if (!theme) return;
    var b = D.createElement("button");
    b.type = "button"; b.className = "sb-btn tr-replay";
    b.setAttribute("aria-label", "Replay tour");
    b.setAttribute("data-tip", "Replay tour"); b.setAttribute("data-tip-always", "");
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M5 3.5v4h4M10.3 9l5 3-5 3z"/></svg>';
    theme.insertAdjacentElement("afterend", b);
    var busy = false;
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      if (busy) return;
      busy = true;
      if (stopTour) stopTour();
      var tip = D.querySelector(".sb-tip"); if (tip) tip.classList.remove("on");
      var wait = 0;
      if (drawerOpen()) { D.getElementById("sbClose").click(); wait = 480; }
      b.blur();
      setTimeout(function () { scrollTo({ top: 0, behavior: "instant" }); busy = false; start(); }, wait);
    });
  })();

  /* ---------- auto-start ---------- */
  function whenVisible(fn) {
    if (D.prerendering) { D.addEventListener("prerenderingchange", function () { whenVisible(fn); }, { once: true }); return; }
    if (D.hidden) { D.addEventListener("visibilitychange", function () { whenVisible(fn); }, { once: true }); return; }
    fn();
  }
  /* not when someone arrives at a specific section. With "reduce motion" on, it still plays, without animation. */
  /* plays only on a visitor's first visit: remembered in this browser, so refreshing never replays it */
  var SEEN_KEY = "mws-tour-seen";
  function seen() { try { return localStorage.getItem(SEEN_KEY) === "1"; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(SEEN_KEY, "1"); } catch (e) {} }
  if (force || (freshOpen() && !location.hash && !seen())) whenVisible(function () {
    var busy = false, mark = function () { busy = true; };
    ACTIONS.forEach(function (t) { addEventListener(t, mark, { capture: true, passive: true }); });
    setTimeout(function () {
      ACTIONS.forEach(function (t) { removeEventListener(t, mark, { capture: true }); });
      /* don't interrupt someone who has already started browsing */
      if (stopTour || D.querySelector("dialog[open]") || drawerOpen()) return;
      if (!force && (busy || scrollY > 150)) return;
      markSeen();
      start();
    }, SPEED.start);
  });

  function start() {
    var steps = STOPS.filter(function (s) { return D.querySelector(s.at); });
    if (stopTour || !steps.length) return;
    var layer = D.createElement("div");
    layer.className = "tr";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML =
      '<div class="tr-cur"><i class="tr-ripple"></i>' +
        '<svg viewBox="0 0 24 24"><path d="M3 2l7.2 19 2.6-7.9 7.9-2.6z"/></svg>' +
        '<div class="tr-bubble"><b>Marcus</b><p class="tr-say"><span class="tr-size"></span><span class="tr-typed"></span></p></div></div>';
    D.body.appendChild(layer);

    var cur = layer.querySelector(".tr-cur"), bubble = layer.querySelector(".tr-bubble"), say = layer.querySelector(".tr-say"),
        sizer = layer.querySelector(".tr-size"), typed = layer.querySelector(".tr-typed"),
        over = false, target = null, spot = null, raf = 0, last = "";

    var clamp = function (v, a, b) { return Math.max(a, Math.min(v, Math.max(a, b))); };

    /* a pause that only counts while the page is on screen */
    function wait(ms) {
      return new Promise(function (ok) {
        var left = ms, prev = performance.now();
        requestAnimationFrame(function step(now) {
          if (over) return ok();
          left -= Math.max(0, Math.min(100, now - prev)); prev = now;
          if (left <= 0) ok(); else requestAnimationFrame(step);
        });
      });
    }

    /* move the pointer's tip to x,y and keep the bubble inside the screen */
    function point(x, y, r) {
      x = Math.round(x); y = Math.round(y);
      spot = [x, y];
      cur.style.transform = "translate(" + x + "px," + y + "px)";
      var w = bubble.offsetWidth, h = bubble.offsetHeight, vw = D.documentElement.clientWidth, vh = innerHeight;
      var left = x + 18, top = y + 24;
      if (left + w > vw - 8) left = x - w - 6;
      left = clamp(left, 8, vw - w - 8);
      if (top + h > vh - 8) {                      /* no room below: go beside the item, or above it */
        if (r && r.right + 10 + w <= vw - 8) { left = r.right + 10; top = y - h / 2; }
        else top = (r ? r.top : y) - h - 10;
      }
      top = clamp(top, 8, vh - h - 8);
      bubble.style.left = (left - x) + "px"; bubble.style.top = (top - y) + "px";
    }
    function aim() {
      if (!target) { /* greeting spot */
        var h = D.getElementById("hero").getBoundingClientRect(), wide = innerWidth >= 900;
        if (wide) { point(h.left + h.width * .64, h.top + h.height * .34); return; }
        /* phones: keep the greeting above the small line over the headline, so it covers no text */
        var y = Math.min(h.top + 100, innerHeight * .4), eb = D.querySelector("#hero .eyebrow");
        if (eb) y = Math.min(y, eb.getBoundingClientRect().top - bubble.offsetHeight - 24 - 14);   /* 24 = gap from pointer to bubble */
        point(innerWidth * .38, Math.max(y, 8));
        return;
      }
      var r = target.getBoundingClientRect();
      point(r.left + r.width * .78, r.bottom - Math.min(12, r.height * .3), r);
    }

    function setText(text) { sizer.textContent = text; typed.textContent = ""; say.hidden = !text; }
    async function type(text) {
      if (reduce.matches) typed.textContent = text;
      else for (var n = 1; n <= text.length && !over; n++) {
        typed.textContent = text.slice(0, n);
        await wait(/[.!?:,]/.test(text[n - 1]) ? SPEED.pause : SPEED.letter);
      }
      /* time to read it (longer when the line appears all at once) */
      await wait(SPEED.read + text.length * SPEED.readLetter * (reduce.matches ? 2 : 1));
    }

    function unhover() { if (target) target.classList.remove("tr-hov"); }

    function scrollFor(el) {
      var r = el.getBoundingClientRect(), h = innerHeight, below = bubble.offsetHeight + 36;
      var y = r.bottom + scrollY + below <= h ? 0 : r.top + scrollY - Math.max(88, (h - r.height - below) / 2);
      y = clamp(Math.round(y), 0, D.documentElement.scrollHeight - h);
      if (Math.abs(y - scrollY) > 2) scrollTo({ top: y, behavior: reduce.matches ? "instant" : "smooth" });
    }
    /* wait until an element stops moving (page scroll, menu sliding in) */
    function settle(el) {
      return new Promise(function (ok) {
        var prev = "", same = 0, t0 = performance.now();
        (function look() {
          var r = el.getBoundingClientRect(), now = Math.round(r.left) + "," + Math.round(r.top);
          same = now === prev ? same + 1 : 0; prev = now;
          if (over || same >= 8 || performance.now() - t0 > 1600) ok(); else requestAnimationFrame(look);
        })();
      });
    }
    /* phones and tablets: the sidebar lives in a menu, so open or close it as needed */
    async function menu(want) {
      if (!drawerMode.matches || drawerOpen() === want) return;
      if (want) { scrollTo({ top: 0, behavior: "instant" }); await wait(120); }
      var b = D.getElementById(want ? "menu" : "sbClose");
      if (!b || over) return;
      setText("");
      var r = b.getBoundingClientRect();
      point(r.left + r.width * .6, r.top + r.height * .6);
      await wait(SPEED.move);
      cur.classList.add("tap"); await wait(260); cur.classList.remove("tap");
      if (over || drawerOpen() === want) return;
      b.click();
      if (D.activeElement && D.activeElement.blur) D.activeElement.blur();
      await wait(480);
      if (D.activeElement && D.activeElement !== D.body) D.activeElement.blur();
    }

    async function run() {
      /* greeting: fly in from the right */
      setText("");
      point(innerWidth + 60, innerHeight * .3);
      cur.getBoundingClientRect();                   /* so the first move is animated */
      cur.classList.add("on");
      setText(GREETING);
      aim();
      await wait(SPEED.move);
      await type(GREETING);

      for (var n = 0; n < steps.length && !over; n++) {
        var s = steps[n], text = typeof s.say === "function" ? s.say() : s.say;
        unhover(); target = null; last = "";
        setText("");
        await menu(!!s.side);
        if (over) return;
        var el = D.querySelector(s.at);
        setText(text);
        if (s.side) {                                /* short screens: scroll inside the sidebar only */
          var list = el.closest(".sb-nav");
          if (list) {
            var a = el.getBoundingClientRect(), b = list.getBoundingClientRect();
            if (a.bottom > b.bottom - 6) list.scrollTop += a.bottom - b.bottom + 6;
            else if (a.top < b.top + 6) list.scrollTop -= b.top + 6 - a.top;
          }
        } else scrollFor(el);
        await settle(el);
        if (over) return;
        target = el; aim();
        await wait(SPEED.move);
        if (over) return;
        el.classList.add("tr-hov");                  /* the item reacts as if hovered */
        await type(text);
      }
      if (!over) finish(true);
    }

    /* keep the pointer on its target if the layout changes */
    function follow() {
      raf = requestAnimationFrame(follow);
      if (!target) return;
      var r = target.getBoundingClientRect(), key = [r.left, r.top, r.width, r.height, innerWidth, innerHeight].map(Math.round).join();
      if (key === last) return;
      var first = !last; last = key;
      if (!first) aim();
    }

    function finish(completed) {
      if (over) return;
      over = true; stopTour = null; cancelAnimationFrame(raf);
      ACTIONS.forEach(function (t) { removeEventListener(t, interrupt, { capture: true }); });
      removeEventListener("pagehide", leaveNow);
      unhover();
      layer.classList.add("tr-bye");
      if (completed) {
        if (spot) cur.style.transform = "translate(" + (innerWidth + 80) + "px," + spot[1] + "px)";   /* fly off */
        if (drawerOpen()) D.getElementById("sbClose").click();
        scrollTo({ top: 0, behavior: reduce.matches ? "instant" : "smooth" });
      }
      setTimeout(function () { layer.remove(); }, completed ? 900 : 350);
    }
    /* the visitor takes over: get out of the way and leave the page exactly as it is */
    function interrupt(e) {
      if (e.type === "keydown" && /^(Shift|Control|Alt|Meta)$/.test(e.key)) return;
      finish(false);
    }
    function leaveNow() { finish(false); layer.remove(); }

    stopTour = function () { finish(false); layer.remove(); };
    ACTIONS.forEach(function (t) { addEventListener(t, interrupt, { capture: true, passive: true }); });
    addEventListener("pagehide", leaveNow);
    follow();
    run();
  }
})();
