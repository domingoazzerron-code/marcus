/* Tap to speak: a small microphone button that types what the visitor says into a text box.
   Uses the browser's built-in speech recognition (Chrome, Edge, Safari). Where it isn't supported
   (for example Firefox) no button is added, so nothing looks broken.
   In Chrome the audio is sent to Google to be turned into text; this is stated on the Privacy page.
   Language: English or Filipino, chosen with the small EN / FIL button beside the mic and remembered in this
   browser. The browser listens to one language at a time and does not detect it, so mixed Taglish is hit or miss.
   Use:  MicInput.attach(inputElement, { before: elementToPlaceTheButtonBefore })
   It returns { button, stop, abort }. stop() keeps the words heard so far; abort() throws them away. */
(function () {
  "use strict";
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  var D = document, active = null, pills = [], lang = "en";
  try { var sv = localStorage.getItem("micLang"); lang = sv === "fil" || sv === "en" ? sv : (/^(fil|tl)\b/i.test(navigator.language || "") ? "fil" : "en"); } catch (x) {}
  var NAME = { en: "English", fil: "Filipino" };
  function code(alt) { return lang === "fil" ? (alt ? "tl-PH" : "fil-PH") : (/^en/i.test(navigator.language || "") ? navigator.language : "en-US"); }
  function paint() { pills.forEach(function (p) {
    p.textContent = lang === "fil" ? "FIL" : "EN";
    var other = lang === "fil" ? "English" : "Filipino", t = "Speaking " + NAME[lang] + ". Tap to switch to " + other;
    p.setAttribute("aria-label", t); p.title = t; }); }
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  var MSG = {
    "not-allowed": "Microphone is blocked. Allow it in your browser settings.",
    "service-not-allowed": "Microphone is blocked. Allow it in your browser settings.",
    "no-speech": "Didn’t catch that. Tap the mic and try again.",
    "audio-capture": "No microphone found.",
    "network": "Voice input needs an internet connection.",
    "language-not-supported": "Voice input isn’t available for this language."
  };

  function attach(input, opts) {
    opts = opts || {};
    var idle = "Speak instead of typing", ph = input.placeholder, tm = 0,
        rec = null, base = "", on = false, dead = false, got = false, errored = false, alt = false, retry = false;
    var btn = D.createElement("button");
    btn.type = "button"; btn.className = "mic"; btn.innerHTML = ICON; btn.title = idle;
    btn.setAttribute("aria-label", idle); btn.setAttribute("aria-pressed", "false");
    var live = D.createElement("span"); live.className = "mic-live"; live.setAttribute("role", "status"); live.setAttribute("aria-live", "polite");
    var pill = D.createElement("button"); pill.type = "button"; pill.className = "mic-lang"; pills.push(pill);
    var host = opts.before && opts.before.parentNode ? opts.before.parentNode : input.parentNode;
    host.insertBefore(pill, opts.before || input.nextSibling);
    host.insertBefore(btn, pill.nextSibling);
    host.insertBefore(live, btn.nextSibling);
    paint();

    function hint(t, ms) { clearTimeout(tm); input.placeholder = t; live.textContent = t; tm = setTimeout(function () { input.placeholder = ph; }, ms || 3200); }
    function done() {
      on = false; btn.classList.remove("on"); btn.setAttribute("aria-pressed", "false"); btn.setAttribute("aria-label", idle); btn.title = idle;
      if (!errored) { clearTimeout(tm); input.placeholder = ph; }
      if (active === api) active = null;
    }
    function begin() {
      if (active && active !== api) active.abort();
      var r = rec = new SR();
      r.lang = code(alt);
      r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      base = input.value.trim(); dead = false; got = false; errored = false;
      r.onstart = function () {
        on = true; active = api; btn.classList.add("on"); btn.setAttribute("aria-pressed", "true");
        btn.setAttribute("aria-label", "Stop listening"); btn.title = "Stop listening";
        clearTimeout(tm); input.placeholder = "Listening in " + NAME[lang] + "…"; live.textContent = "Listening in " + NAME[lang];
      };
      r.onresult = function (e) {
        if (dead) return;
        var t = ""; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
        t = t.trim(); if (!t) return; got = true;
        var v = (base ? base + " " : "") + t;
        if (input.maxLength > 0) v = v.slice(0, input.maxLength);
        input.value = v;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      r.onerror = function (e) {
        if (e.error === "aborted") return;
        /* some browsers know Filipino as "tl-PH": try that once before giving up */
        if (e.error === "language-not-supported" && lang === "fil" && !alt) { alt = true; retry = true; return; }
        errored = true; hint(MSG[e.error] || "Voice input stopped. Please try again.");
      };
      r.onend = function () {
        if (rec === r) rec = null;
        if (retry) { retry = false; on = false; begin(); return; }
        if (!dead && !got && !errored) hint(MSG["no-speech"]);
        done(); if (!dead) { try { input.focus({ preventScroll: true }); } catch (x) {} }
      };
      try { r.start(); } catch (x) { rec = null; errored = true; hint("Voice input isn’t available right now."); }
    }
    function stop() { if (rec) { try { rec.stop(); } catch (x) {} } }
    function abort() { dead = true; if (rec) { try { rec.abort(); } catch (x) {} } done(); }
    var api = { button: btn, stop: stop, abort: abort };
    btn.addEventListener("click", function () { if (on || rec) stop(); else { alt = false; begin(); } });
    pill.addEventListener("click", function () {
      if (active) active.abort();
      lang = lang === "fil" ? "en" : "fil";
      try { localStorage.setItem("micLang", lang); } catch (x) {}
      paint(); hint("Voice input: " + NAME[lang], 1800);
    });
    return api;
  }

  /* leave the mic when the visitor leaves the tab or page */
  D.addEventListener("visibilitychange", function () { if (D.hidden && active) active.abort(); });
  addEventListener("pagehide", function () { if (active) active.abort(); });
  window.MicInput = { attach: attach };
})();
