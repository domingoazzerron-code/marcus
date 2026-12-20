/* Cursor effects + hero depth.
   - one small square that trails the pointer with a soft delay
   - a small label that follows the pointer over call-to-action links
   - hero parallax: video, copy and scroll sit at different depths
   Everything is skipped for reduced-motion users; the pointer effects only run on mouse/trackpad devices. */
(function () {
  "use strict";
  var d = document;
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  var fine = matchMedia("(hover:hover) and (pointer:fine)").matches;

  /* ---------- hero parallax ---------- */
  var stage = d.querySelector(".stage");
  if (stage) {
    var tx = 0, ty = 0, x = 0, y = 0, sy = 0, vis = true, raf = 0;
    stage.classList.add("px-on");
    var set = function (n, v) { stage.style.setProperty(n, v.toFixed(3)); };
    var frame = function () {
      raf = 0;
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      var r = stage.getBoundingClientRect();
      sy = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      set("--px", x); set("--py", y); set("--sy", sy);
      if (vis && (Math.abs(tx - x) > 0.002 || Math.abs(ty - y) > 0.002)) raf = requestAnimationFrame(frame);
    };
    var kick = function () { if (!raf && vis) raf = requestAnimationFrame(frame); };
    if (fine) {
      stage.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        kick();
      }, { passive: true });
      stage.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
    }
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) kick(); }).observe(stage);
    }
    kick();
  }

  if (!fine) return;

  /* ---------- trailing box ---------- */
  var box = d.createElement("i");
  box.className = "cfx-box"; box.setAttribute("aria-hidden", "true");
  d.body.appendChild(box);
  var bx = -99, by = -99, tx2 = -99, ty2 = -99, bRaf = 0, bOn = false;
  function boxLoop() {
    bRaf = 0;
    bx += (tx2 - bx) * 0.14; by += (ty2 - by) * 0.14;
    box.style.transform = "translate3d(" + (bx - 5) + "px," + (by - 5) + "px,0)";
    if (Math.abs(tx2 - bx) > 0.2 || Math.abs(ty2 - by) > 0.2) bRaf = requestAnimationFrame(boxLoop);
  }
  d.addEventListener("pointermove", function (e) {
    tx2 = e.clientX; ty2 = e.clientY;
    if (!bOn) { bOn = true; bx = tx2; by = ty2; box.classList.add("is-on"); }
    if (!bRaf) bRaf = requestAnimationFrame(boxLoop);
  }, { passive: true });
  d.documentElement.addEventListener("pointerleave", function () { bOn = false; box.classList.remove("is-on"); });

  /* ---------- cursor label ---------- */
  var tag = d.createElement("div");
  tag.className = "cfx-tag"; tag.setAttribute("aria-hidden", "true");
  d.body.appendChild(tag);
  var on = false, cx = -99, cy = -99, gx = -99, gy = -99, tRaf = 0, shown = "";
  var SEL = "a.btn,.sb-cta,[data-cfx]";
  function labelFor(a) {
    if (a.dataset && a.dataset.cfx) return a.dataset.cfx;
    var h = a.getAttribute("href") || "";
    if (!h || a.hidden) return "";
    if (a.target === "_blank") return "open";
    if (h.charAt(0) === "#") return "scroll";
    if (/contact/.test(h)) return "let\u2019s talk";
    if (/portfolio/.test(h)) return "browse";
    if (/pricing/.test(h)) return "see rates";
    return "go";
  }
  function loop() {
    tRaf = 0;
    gx += (cx - gx) * 0.22; gy += (cy - gy) * 0.22;
    tag.style.transform = "translate3d(" + (gx + 16) + "px," + (gy + 20) + "px,0)";
    if (on || Math.abs(cx - gx) > 0.3 || Math.abs(cy - gy) > 0.3) tRaf = requestAnimationFrame(loop);
  }
  d.addEventListener("pointermove", function (e) {
    cx = e.clientX; cy = e.clientY;
    if (!on && !tRaf) { gx = cx; gy = cy; }
    var a = e.target && e.target.closest ? e.target.closest(SEL) : null;
    var t = a ? labelFor(a) : "";
    if (t) {
      if (t !== shown) { tag.textContent = t; shown = t; }
      if (!on) { on = true; tag.classList.add("is-on"); }
    } else if (on) { on = false; shown = ""; tag.classList.remove("is-on"); }
    if (!tRaf) tRaf = requestAnimationFrame(loop);
  }, { passive: true });
  d.addEventListener("pointerleave", function () { on = false; tag.classList.remove("is-on"); });
})();
