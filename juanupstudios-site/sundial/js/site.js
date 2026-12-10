/* Sundial site: scroll-driven intro + pinned walkthrough.
   No libraries. Native scroll; animation progress is gently smoothed (lerp) so it feels organic
   without hijacking the scroll itself. Only transforms, opacity and one background colour change per frame. */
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

  var DAWN = [[0, hex("#0F1317")], [0.4, hex("#2E2622")], [0.72, hex("#E6CDB8")], [1, hex("#FBFBF9")]];
  function ramp(stops, t) { for (var q = 1; q < stops.length; q++) if (t <= stops[q][0]) return mix(stops[q - 1][1], stops[q][1], (t - stops[q - 1][0]) / (stops[q][0] - stops[q - 1][0])); return mix(stops[stops.length-1][1], stops[stops.length-1][1], 0); }
  var NIGHT = hex("#0F1317"), PAPER = hex("#FBFBF9"), CREAM = hex("#EEE9DF"), INK = hex("#14181D"), NINK = hex("#E4E8EC");

  /* ---------- elements ---------- */
  var intro = $("intro"), stage = intro.querySelector(".intro-stage"), svg = $("introSvg");
  var mark = svg, wordmark = $("wordmark"), wmL = $("wmLeft"), wmR = $("wmRight");
  var mission = $("introMission"), revealEl = $("introReveal"), mHead = mission.querySelector(".mission");
  var pill = document.querySelector(".pill-cta");

  var walk = $("walk"), caps = Array.prototype.slice.call(document.querySelectorAll(".cap"));
  var stepCount = $("stepCount");
  var el = {
    home: $("sHome"), add: $("sAdd"), focus: $("sFocus"), apps: $("sApps"), pause: $("sPause"),
    week: $("sWeek"), rest: $("sRest"), rest2: $("sRest2"), dusk: $("dusk")
  };
  var STEPS = 6;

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
    L.walkTop = offsetTop(walk); L.walkLen = walk.offsetHeight - $("walkStage").clientHeight;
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

  /* ---------- walkthrough ---------- */
  function vis(f, j) {                                          // screens: short cross-dissolve
    var fin = j === 0 ? 1 : seg(f, j - 0.06, j + 0.06);
    var fout = j === STEPS - 1 ? 1 : 1 - seg(f, j + 0.94, j + 1.06);
    return Math.min(fin, fout);
  }
  function capVis(f, j) {                                       // captions: out, then in (never overlap)
    var fin = j === 0 ? 1 : seg(f, j, j + 0.1);
    var fout = j === STEPS - 1 ? 1 : 1 - seg(f, j + 0.9, j + 1);
    return Math.min(fin, fout);
  }
  function renderWalk(p) {
    var f = p * STEPS;
    if (reduce) { var i0 = Math.min(Math.floor(f), STEPS - 1); f = i0 + 0.85; }
    var i = clamp(Math.floor(f + 0.0001), 0, STEPS - 1);
    stepCount.textContent = "0" + (i + 1) + " / 0" + STEPS;

    caps.forEach(function (c, j) {
      var v = capVis(f, j);
      c.style.opacity = v;
      c.style.transform = "translateY(" + ((f < j + 0.5 ? 1 : -1) * 14 * (1 - v)) + "px)";
      c.style.visibility = v < 0.01 ? "hidden" : "visible";
    });

    // Real screens, one per step, cross-dissolving. Each new screen settles from a hair larger,
    // which reads like the phone gently refocusing rather than a slideshow.
    function show(img, o, settle) {
      img.style.opacity = o;
      img.style.transform = settle ? "scale(" + (1 + 0.025 * (1 - o)) + ")" : "none";
    }
    show(el.add, vis(f, 1), true);
    // step 3 has two screens: focus starts, then the app list without the distractions
    var p3 = vis(f, 2), swap3 = ease(seg(f, 2.45, 2.6));
    show(el.focus, p3 * (1 - swap3), true);
    show(el.apps, p3 * swap3, false);
    show(el.pause, vis(f, 3), true);
    show(el.week, vis(f, 4), true);
    // rest: the screen arrives, a warm light passes down, then the check-in gets answered
    var p6 = vis(f, 5), swap6 = ease(seg(f, 5.55, 5.7));
    show(el.rest, p6, true);
    el.rest2.style.opacity = p6 * swap6;
    el.dusk.style.transform = "translateY(" + lerp(-100, 180, ease(seg(f, 4.95, 5.45))) + "%)";

    var night = ease(seg(f, 4.85, 5.15));
    walk.style.backgroundColor = mix(PAPER, NIGHT, night);
    stepCount.style.color = mix(hex("#5D646C"), hex("#8B939B"), night);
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
    var wp = clamp((cur - L.walkTop) / L.walkLen, 0, 1);
    // only render sections near the viewport
    if (force || (cur > L.introTop - L.vh && cur < L.introTop + L.introLen + L.vh)) renderIntro(ip);
    if (force || (cur > L.walkTop - L.vh && cur < L.walkTop + L.walkLen + L.vh)) renderWalk(wp);
    force = false;

    var inWalk = cur > L.walkTop - L.vh * 0.3 && cur < L.walkTop + L.walkLen + L.vh * 0.3;
    pill.classList.toggle("on", cur > L.introTop + L.introLen + L.vh * 0.6 && !inJoin() && !(L.vw <= 820 && inWalk));
    var isNight = (wp > 0.8 && cur < L.walkTop + L.walkLen + L.vh * 1.6) || (ip < 0.45 && cur < L.introTop + L.introLen);
    if (isNight !== lastNight) { document.body.classList.toggle("is-night", isNight); lastNight = isNight; }

    if (cur !== target) requestAnimationFrame(frame);
    else { ticking = false; last = 0; }
  }
  function kick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  var joinEl = $("join"), joinVisible = false;
  function inJoin() { return joinVisible; }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { joinVisible = es[0].isIntersecting; kick(); }, { threshold: 0.2 }).observe(joinEl);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(".reveal").forEach(function (n) { io.observe(n); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (n) { n.classList.add("in"); });
  }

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
