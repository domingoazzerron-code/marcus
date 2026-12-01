/* About section: staggered reveal, count-up numbers, and the coverflow team carousel.
   Everything is optional polish: without JavaScript (or with "reduce motion") the section is fully visible. */
(function () {
  "use strict";
  var sec = document.getElementById("about");
  if (!sec || !sec.classList.contains("abx")) return;
  var reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---------- reveal with stagger ---------- */
  var items = [].slice.call(sec.querySelectorAll(".abx-r"));
  /* children of the same list stagger one after another */
  [".abx-stats"].forEach(function (sel) {
    var g = sec.querySelector(sel);
    if (!g) return;
    [].slice.call(g.children).forEach(function (c, i) { c.classList.add("abx-r"); c.style.setProperty("--i", i); if (items.indexOf(c) < 0) items.push(c); });
  });
  [].slice.call(sec.querySelectorAll(".abx-head .abx-r")).forEach(function (c, i) { c.style.setProperty("--i", i); });

  /* ---------- count-up ---------- */
  var counters = [].slice.call(sec.querySelectorAll("[data-count]"));
  function count(el) {
    var to = parseFloat(el.getAttribute("data-count")) || 0, t0 = 0, dur = 1500;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step); else el.textContent = to;
    }
    el.textContent = "0";
    requestAnimationFrame(step);
  }

  if (reduce || !("IntersectionObserver" in window)) {
    counters.forEach(function (el) { el.textContent = el.getAttribute("data-count"); });
  } else {
    sec.classList.add("abx-js");
    var done = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("on");
        io.unobserve(en.target);
        if (!done && en.target.parentElement && en.target.parentElement.classList.contains("abx-stats")) {
          done = true; counters.forEach(count);
        }
      });
    }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- team coverflow: colour only at the centre, greyscale tilted cards at the sides ----------
     Drag, horizontal scroll, arrow keys, the buttons and the bars all move the same position value. */
  var team = sec.querySelector(".abx-team");
  if (team && team.children.length > 1) {
    var cards = [].slice.call(team.children), n = cards.length;
    var cur = Math.min(1, n - 1), pos = cur, raf = 0, dragging = false;
    team.classList.add("abx-flow");
    team.tabIndex = 0;
    team.setAttribute("aria-roledescription", "carousel");
    cards.forEach(function (c, i) { c.setAttribute("aria-label", (i + 1) + " of " + n); });

    var bios = cards.map(function (c) { var p = c.querySelector(".abx-mb p"); return p ? p.textContent : ""; });
    var names = cards.map(function (c) { var b = c.querySelector(".abx-plate b"); return b ? b.textContent : ""; });
    var arrow = function (d) { return '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    var ctl = document.createElement("div");
    ctl.className = "abx-ctl";
    ctl.innerHTML =
      '<p class="abx-bio" aria-live="polite"></p>' +
      '<p class="abx-count" aria-hidden="true"><b></b> / ' + ("0" + n).slice(-2) + '</p>' +
      '<div class="abx-nav"><button type="button" class="abx-btn abx-prev" aria-label="Previous team member">' + arrow("M11 3 5 9l6 6") + '</button>' +
      '<div class="abx-bars"></div>' +
      '<button type="button" class="abx-btn abx-next" aria-label="Next team member">' + arrow("M7 3l6 6-6 6") + '</button></div>' +
      '<p class="abx-how" aria-hidden="true">Drag · Scroll · Arrows</p>';
    team.insertAdjacentElement("afterend", ctl);
    var bio = ctl.querySelector(".abx-bio"), cnt = ctl.querySelector(".abx-count b"),
        prev = ctl.querySelector(".abx-prev"), next = ctl.querySelector(".abx-next"), bars = ctl.querySelector(".abx-bars");
    names.forEach(function (nm, i) {
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-label", "Show " + nm);
      b.addEventListener("click", function () { go(i); });
      bars.appendChild(b);
    });

    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
    function render() {
      cards.forEach(function (c, i) {
        var o = i - pos, a = Math.abs(o), m = clamp(a / .72, 0, 1);
        m = m * m * (3 - 2 * m);                      /* smoothstep: colour fades out as a card leaves the centre */
        c.style.setProperty("--o", o.toFixed(4));
        c.style.setProperty("--a", Math.min(a, 2).toFixed(4));
        c.style.setProperty("--m", m.toFixed(4));
        c.style.zIndex = String(100 - Math.round(a * 10));
      });
    }
    var bioTimer = 0;
    function labels(animate) {
      cnt.textContent = ("0" + (cur + 1)).slice(-2);
      cards.forEach(function (c, i) { c.classList.toggle("abx-cur", i === cur); });
      [].slice.call(bars.children).forEach(function (b, i) { if (i === cur) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      prev.disabled = cur === 0; next.disabled = cur === n - 1;
      clearTimeout(bioTimer);
      if (!animate || reduce) { bio.textContent = bios[cur]; return; }
      bio.classList.add("abx-out");
      bioTimer = setTimeout(function () { bio.textContent = bios[cur]; bio.classList.remove("abx-out"); }, 180);
    }
    function loop() {
      raf = 0;
      var d = cur - pos;
      if (Math.abs(d) < .001) { pos = cur; render(); return; }
      pos += d * .14; render();
      raf = requestAnimationFrame(loop);
    }
    function go(i) {
      i = clamp(i, 0, n - 1);
      var changed = i !== cur;
      cur = i;
      if (changed) labels(true);
      if (reduce) { pos = cur; render(); }
      else if (!raf) raf = requestAnimationFrame(loop);
    }

    prev.addEventListener("click", function () { go(cur - 1); });
    next.addEventListener("click", function () { go(cur + 1); });
    team.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "ArrowLeft") go(cur - 1); else if (k === "ArrowRight") go(cur + 1);
      else if (k === "Home") go(0); else if (k === "End") go(n - 1); else return;
      e.preventDefault();
    });

    /* drag / swipe (vertical page scroll still works: touch-action is pan-y) */
    var sx = 0, sp = 0, moved = false, lastX = 0, lastT = 0, vel = 0, pid = null;
    function span() { return (cards[0].getBoundingClientRect().width || 300) * .8; }
    team.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pid = e.pointerId; sx = lastX = e.clientX; sp = pos; moved = false; vel = 0; lastT = performance.now();
    });
    team.addEventListener("pointermove", function (e) {
      if (pid !== e.pointerId) return;
      var dx = e.clientX - sx;
      if (!moved) {
        if (Math.abs(dx) < 6) return;
        moved = true; dragging = true; team.classList.add("abx-drag");
        try { team.setPointerCapture(pid); } catch (_) {}
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }
      var t = performance.now();
      if (t > lastT) vel = (e.clientX - lastX) / (t - lastT);
      lastX = e.clientX; lastT = t;
      pos = clamp(sp - dx / span(), -.3, n - 1 + .3);
      render();
    });
    function end(e) {
      if (pid !== e.pointerId) return;
      pid = null;
      if (!moved) return;
      dragging = false; team.classList.remove("abx-drag");
      var target = Math.round(pos - clamp(vel * 220 / span(), -1, 1));
      cur = -1; go(clamp(target, 0, n - 1));
      setTimeout(function () { moved = false; }, 0);
    }
    team.addEventListener("pointerup", end);
    team.addEventListener("pointercancel", end);
    /* tap a side card to bring it forward (ignored right after a drag) */
    cards.forEach(function (c, i) {
      c.addEventListener("click", function () { if (!moved && !dragging) go(i); });
    });

    /* horizontal wheel / trackpad swipe only, so normal page scrolling is never hijacked */
    var acc = 0, wheelAt = 0;
    team.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      var now = performance.now();
      if (now - wheelAt < 420) return;
      acc += e.deltaX;
      if (Math.abs(acc) > 40) { go(cur + (acc > 0 ? 1 : -1)); acc = 0; wheelAt = now; }
    }, { passive: false });

    labels(false);
    render();
  }
})();
