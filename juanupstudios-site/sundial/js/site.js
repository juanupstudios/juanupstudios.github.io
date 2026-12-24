/* Sundial page: scroll-driven intro, a sun that moves through "How it helps", and the one-question check-in.
   No libraries. Native scroll, only gently smoothed. All text is in the HTML, so the page reads fine without this file. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }        // 0..1 within [a,b]
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } // easeInOutCubic
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { return "rgb(" + Math.round(lerp(c1[0], c2[0], t)) + "," + Math.round(lerp(c1[1], c2[1], t)) + "," + Math.round(lerp(c1[2], c2[2], t)) + ")"; }

  var DAWN = [[0, hex("#121519")], [0.4, hex("#2E2622")], [0.72, hex("#E6CDB8")], [1, hex("#F8F6F0")]];
  function ramp(stops, t) { for (var q = 1; q < stops.length; q++) if (t <= stops[q][0]) return mix(stops[q - 1][1], stops[q][1], (t - stops[q - 1][0]) / (stops[q][0] - stops[q - 1][0])); return mix(stops[stops.length-1][1], stops[stops.length-1][1], 0); }
  var CREAM = hex("#EEE9DF"), INK = hex("#14181D");

  /* ---------- elements ---------- */
  var intro = $("intro"), stage = intro.querySelector(".intro-stage"), svg = $("introSvg");
  var mark = svg, wordmark = $("wordmark"), wmL = $("wmLeft"), wmR = $("wmRight");
  var mission = $("introMission"), revealEl = $("introReveal");
  var pill = document.querySelector(".pill-cta");
  var how = $("how"), steps = Array.prototype.slice.call(document.querySelectorAll(".step"));

  /* ---------- layout (recomputed on resize only) ---------- */
  var L = {};
  // wordmark geometry, in the traced logo's units
  var WM = { cx: 640.5, cy: 308, w: 1182, bottom: 471, headX: 896.5, headY: 293, headR: 18.5 };

  function layout() {
    var vw = stage.clientWidth, vh = stage.clientHeight;
    svg.setAttribute("viewBox", "0 0 " + vw + " " + vh);
    var k = Math.min(vw * 0.78, 560) / WM.w;                    // px per logo unit
    var cyW = vh * 0.40;
    var ox = vw / 2 - WM.cx * k, oy = cyW - WM.cy * k;
    wordmark.setAttribute("transform", "translate(" + ox + " " + oy + ") scale(" + k + ")");
    stage.style.setProperty("--wm-bottom", (cyW + (WM.bottom - WM.cy) * k) + "px");

    var s0 = Math.min(vw * 0.56, vh * 0.38) / 12.9;            // mark spans ~12.9 head-radii
    var cy0 = vh * 0.36;
    L.vw = vw; L.vh = vh;
    L.m0 = { x: vw / 2 + 0.28 * s0, y: cy0 - 0.28 * s0, s: s0 };
    L.m1 = { x: ox + WM.headX * k, y: oy + WM.headY * k, s: WM.headR * k };

    L.introTop = offsetTop(intro); L.introLen = intro.offsetHeight - vh;
    L.mids = steps.map(function (s) { return offsetTop(s) + s.offsetHeight / 2; });
    L.howTop = offsetTop(how); L.howEnd = L.howTop + how.offsetHeight;
    force = true;
  }
  function offsetTop(n) { var y = 0; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; }

  /* ---------- intro ---------- */
  function renderIntro(p) {
    if (reduce) p = p < 0.4 ? 0 : 1;
    var mOut = ease(seg(p, 0.04, 0.22));
    mission.style.opacity = 1 - mOut;
    mission.style.transform = "translateY(" + (-24 * mOut) + "px)";

    var c = ease(seg(p, 0.25, 0.65));
    stage.style.backgroundColor = ramp(DAWN, c);
    mark.style.color = mix(CREAM, INK, c);

    // the arm and sun turn together, clockwise like a shadow, from the icon's 45° to upright
    var rot = -315 + 315 * ease(seg(p, 0.06, 0.74));
    var mv = ease(seg(p, 0.30, 0.78));
    var x = lerp(L.m0.x, L.m1.x, mv), y = lerp(L.m0.y, L.m1.y, mv);
    var s = L.m0.s * Math.pow(L.m1.s / L.m0.s, mv);              // geometric: scale feels even
    $("mark").setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + rot + ") scale(" + s + ")");

    var lt = easeOut(seg(p, 0.68, 0.88));
    wmL.style.opacity = lt; wmR.style.opacity = lt;
    wmL.setAttribute("transform", "translate(" + (60 * (1 - lt)) + " 0)");
    wmR.setAttribute("transform", "translate(" + (-60 * (1 - lt)) + " 0)");

    var r = easeOut(seg(p, 0.84, 0.97));
    revealEl.style.opacity = r;
    revealEl.style.transform = "translateY(" + (18 * (1 - r)) + "px)";
    revealEl.style.pointerEvents = r > 0.5 ? "auto" : "none";
  }

  /* ---------- how it helps: morning, midday, then below the horizon for Rest ---------- */
  var shots = {}, screens = window.SUNDIAL_SCREENS || {};
  if (screens.ready) {
    var frameEl = document.createElement("div"), scr = document.createElement("div");
    frameEl.className = "phone"; scr.className = "screen"; frameEl.appendChild(scr);
    steps.forEach(function (s) {
      var d = (screens.steps || {})[s.getAttribute("data-screen")]; if (!d) return;
      var im = new Image(); im.src = d.src; im.alt = d.alt; scr.appendChild(im); shots[s.getAttribute("data-screen")] = im;
    });
    $("sky").remove(); $("howVisual").appendChild(frameEl); $("howVisual").removeAttribute("aria-hidden"); how.classList.add("has-screens");
    if ((screens.faces || []).length) {
      screens.faces.forEach(function (f) {
        var g = document.createElement("figure"), im = new Image(), cap = document.createElement("figcaption");
        im.src = f.src; im.alt = f.name + " face"; im.loading = "lazy"; cap.textContent = f.name; g.appendChild(im); g.appendChild(cap); $("faceRow").appendChild(g);
      });
      $("faceRow").hidden = false;
    }
  }
  var sun = $("skySun"), shadow = $("shadow"), ANG = [155, 80, -14];   // sun height along the arc, in degrees, one per step
  function renderHow(y) {
    var line = y + L.vh * (L.vw <= 820 ? 0.66 : 0.5), m = L.mids, f = 0;   // which step sits at the reading line
    for (var i = 0; i < m.length - 1; i++) if (line > m[i]) f = i + clamp((line - m[i]) / (m[i + 1] - m[i]), 0, 1);
    var k = Math.round(f), a0 = Math.min(Math.floor(f), m.length - 2);
    how.classList.toggle("is-rest", f > 1.5);
    steps.forEach(function (s, i) { var im = shots[s.getAttribute("data-screen")]; if (im) im.classList.toggle("on", i === k); });
    if (!sun || !sun.isConnected) return;
    var a = lerp(ANG[a0], ANG[a0 + 1], ease(f - a0)) * Math.PI / 180, x = 200 + 170 * Math.cos(a), yy = 220 - 170 * Math.sin(a);
    sun.setAttribute("cx", x); sun.setAttribute("cy", yy);
    sun.style.opacity = clamp((a * 180 / Math.PI + 9) / 9, 0, 1);            // gone once it has set
    var up = clamp(Math.sin(a), 0, 1), len = clamp(-Math.cos(a) / Math.max(up, .22), -4, 4) * 38;
    shadow.setAttribute("d", "M194 220H206L" + (200 + len) + " " + (220 + 26) + "z");
    shadow.style.opacity = 0.16 * clamp(up * 5, 0, 1);
  }

  /* ---------- frame loop: smoothed progress ---------- */
  var cur = window.scrollY, target = cur, last = 0, ticking = false, force = true, lastNight = null;
  function frame(now) {
    var dt = last ? Math.min(64, now - last) : 16.7; last = now;
    target = window.scrollY;
    if (reduce) cur = target;
    else cur += (target - cur) * (1 - Math.pow(1 - 0.18, dt / 16.7));
    if (Math.abs(target - cur) < 0.4) cur = target;

    var ip = clamp((cur - L.introTop) / L.introLen, 0, 1);
    if (force || cur < L.introTop + L.introLen + L.vh) renderIntro(ip);
    if (force || (cur > L.howTop - L.vh && cur < L.howEnd)) renderHow(cur);
    force = false;

    document.body.classList.toggle("is-past", cur > L.introTop + L.introLen + L.vh * 0.5);
    var inHow = cur > L.howTop - L.vh * 0.5 && cur < L.howEnd - L.vh * 0.5;
    pill.classList.toggle("on", cur > L.introTop + L.introLen + L.vh * 0.6 && !joinVisible && !(L.vw <= 820 && inHow));
    var isNight = ip < 0.45 || (how.classList.contains("is-rest") && cur > L.howTop && cur < L.howEnd + L.vh * 0.9);
    if (isNight !== lastNight) { document.body.classList.toggle("is-night", isNight); lastNight = isNight; }

    if (cur !== target) requestAnimationFrame(frame);
    else { ticking = false; last = 0; }
  }
  function kick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  var joinVisible = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { joinVisible = es[0].isIntersecting; kick(); }, { threshold: 0.2 }).observe($("join"));
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.2 });
    document.querySelectorAll(".reveal").forEach(function (n) { io.observe(n); });
  } else document.querySelectorAll(".reveal").forEach(function (n) { n.classList.add("in"); });

  window.addEventListener("scroll", kick, { passive: true });
  var rz;
  window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { layout(); kick(); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); kick(); });
  window.addEventListener("load", function () { layout(); kick(); });
  layout(); kick();

  /* ---------- reflect: local only, nothing saved or sent ---------- */
  var reply = $("reply");
  document.querySelectorAll(".answers button").forEach(function (b, _, all) {
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
      all.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      reply.style.opacity = 0;
      setTimeout(function () { reply.textContent = b.getAttribute("data-reply"); reply.style.opacity = 1; }, reduce ? 0 : 180);
    });
  });
})();
