/* Home hero: everyday things fall in, people throw them in the box, the box answers.
   Physics: Matter.js. Everything is drawn flat on one canvas; the headline is real text that the things land on. */
(function () {
  "use strict";
  var M = window.Matter, $ = function (id) { return document.getElementById(id); };
  var play = $("play"), pin = $("pin"), cv = $("cv"), g = cv.getContext("2d"), say = $("say");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var INK = "#15171C", clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  if (!M) return;

  /* What the box says back, and what the thing turns into. The first six open a real app instead. */
  var OPENS = { slipper: "mr", durian: "mr", tansan: "mr", clock: "sd", calendar: "sd", phone: "sd" };
  var LINES = {
    notebook: "I can’t read your handwriting. Nice doodles, though.",
    pen: "Borrowed in 2019. The owner is still looking.",
    calculator: "Bought years ago. Battery’s still full.",
    jeepney: "It’s full. One more will fit.",
    chicken: "Delicious. Feed me more.",
    broccoli: "Yuck. Very nutritious, though.",
    map: "Yum, yum, yum. Delicioso.",
    tub: "It’s fish. It was always fish.",
    "w-easier": "We’re working on it.",
    "w-funnier": "That one’s ours. Give it back."
  };
  /* Order they fall in. Only a few are out at once (see COUNT); what you feed the box leaves the screen and the next one arrives. */
  var COUNT = { phone: 5, desktop: 7 }, start0 = function () { return W < 760 ? COUNT.phone : COUNT.desktop; };
  var ORDER = ["slipper", "tub", "phone", "jeepney", "chicken", "broccoli", "notebook", "durian", "calendar", "clock", "map", "calculator", "tansan", "pen"];
  var thing = function (id) { return window.THINGS.filter(function (t) { return t.id === id; })[0]; }, queue = [], nextDrop = 0;

  var engine = M.Engine.create({ enableSleeping: false }), world = engine.world;
  engine.gravity.y = 1.15;
  var W, H, dpr, S, floorY, box = {}, words = [], fun = {}, items = [], statics = [], font = "", headBottom = 0, headRight = 0, nextTidy = 0, lastBoth = -1e9;
  var CAT = { item: 1, solid: 2, wall: 4, floor: 8, box: 16 }, ALL = 31, WALL = { collisionFilter: { category: 4 } };

  /* ---------- drawing the things: three slightly different versions, so the lines feel hand drawn ---------- */
  function wobble(d, seed, amt) {
    var n = seed * 97.13;
    return d.replace(/-?\d+(\.\d+)?/g, function (v) { n = (n * 16807 + 11) % 2147; return (+v + (n / 2147 - .5) * amt).toFixed(2); });
  }
  function sprite(t, seed) {
    var pad = 20, c = document.createElement("canvas"), k = S * dpr;
    c.width = (t.w + pad * 2) * k; c.height = (t.h + pad * 2) * k;
    var x = c.getContext("2d"); x.scale(k, k); x.translate(pad, pad); x.lineCap = x.lineJoin = "round"; x.strokeStyle = INK;
    if (t.word) {
      var w = t.word; x.scale(1 / S, 1 / S); x.fillStyle = INK; x.font = font; w.glyphs.forEach(function (c) { x.fillText(c[0], c[1] - w.x, c[2] - w.y); });
      return c;
    }
    paint(x, t, seed); return c;
  }
  function paint(x, t, seed) {
    var fr = t.frames ? t.frames[(seed >> 2) % t.frames.length] : [];
    t.parts.concat(fr).forEach(function (p, i) {
      var path = new Path2D(wobble(p[0], seed + i, reduce ? 0 : p[2] && p[2] < 3 ? .8 : 1.4));
      if (p[1]) { x.save(); if (p[1] === "x") x.globalCompositeOperation = "destination-out"; x.fillStyle = p[1] === "k" ? INK : "#fff"; x.fill(path); x.restore(); }
      if (p[2] !== 0) { x.lineWidth = p[2] || 4; x.strokeStyle = p[3] ? "#fff" : INK; x.stroke(path); }
    });
    (t.texts || []).forEach(function (q) { x.fillStyle = q[4]; x.font = "800 " + q[3] + "px 'Bricolage Grotesque',sans-serif"; x.textAlign = "center"; x.fillText(q[0], q[1], q[2]); });
    (t.riders || []).forEach(function (r) { var o = thing(r[0]); x.save(); x.translate(r[1], r[2]); x.rotate(r[4]); x.scale(r[3], r[3]); x.translate(-o.w / 2, -o.h / 2); paint(x, o, seed); x.restore(); });
  }
  function makeItem(t, i) {
    var o = { restitution: t.bounce || .28, friction: .35, frictionAir: .008, density: .0011, collisionFilter: { category: CAT.item, mask: ALL } };
    var b = t.shape === "circle" ? M.Bodies.circle(0, 0, t.w * S * .46, o) : M.Bodies.rectangle(0, 0, t.w * S, t.h * S, Object.assign({ chamfer: { radius: Math.min(t.w, t.h) * S * .16 } }, o));
    var it = { t: t, b: b, i: i, heldAt: -1e9, state: "out", spr: t.word ? [sprite(t, 1)] : [sprite(t, 1), sprite(t, 5), sprite(t, 9)] };
    b.item = it; return it;
  }
  function drop(it, x, y) {
    M.Body.setPosition(it.b, { x: x, y: y }); M.Body.setVelocity(it.b, { x: (Math.random() - .5) * 3, y: 2 });
    M.Body.setAngle(it.b, (Math.random() - .5) * .8); M.Body.setAngularVelocity(it.b, (Math.random() - .5) * .12);
    if (it.state !== "in") M.Composite.add(world, it.b); it.state = "in";
    it.thru = it.ghost = false; it.leap = 0; it.b.collisionFilter.mask = it.t.walk ? CAT.floor : ALL;
  }
  /* turn one thing into another (cookie tin, sewing kit) */
  function change(it, id) { var n = makeItem(thing(id), it.i); it.t = n.t; it.b = n.b; it.b.item = it; it.spr = n.spr; }
  function retire(it) { queue.push(it.t.from || it.t.id); it.t0 = performance.now(); it.state = "poof"; M.Composite.remove(world, it.b); it.from = { x: it.b.position.x, y: it.b.position.y, a: it.b.angle }; }
  /* keep the room at COUNT things: when one leaves, the next one drops in */
  function refill(now) {
    if (now < nextDrop || demo.on || !queue.length || !reduce && scrolled() > .36) return;
    var room = items.filter(function (i) { return !i.t.word && i.state !== "show" && !i.t.walk && !(OPENS[i.t.id] && i.state !== "in" && i.state !== "stored" && i.state !== "out"); }), pick = -1;
    ["mr", "sd"].forEach(function (k) {                               // each app always has at least one thing on screen that opens it
      if (pick < 0 && !room.some(function (i) { return OPENS[i.t.id] === k; })) queue.forEach(function (id, n) { if (pick < 0 && OPENS[id] === k) pick = n; });
    });
    if (pick < 0) { if (room.length >= start0()) return; pick = 0; }
    nextDrop = now + 900; var it = makeItem(thing(queue.splice(pick, 1)[0]), items.length); items.push(it); drop(it, 50 + Math.random() * (W - 100), -80);
  }

  /* ---------- the room: floor, walls, headline, box ---------- */
  function solid(x, y, w, h, extra) {
    var b = M.Bodies.rectangle(x + w / 2, y + h / 2, w, h, Object.assign({ isStatic: true, friction: .5, collisionFilter: { category: CAT.solid } }, extra));
    b.rect = { x: x, y: y, w: w, h: h }; statics.push(b); M.Composite.add(world, b); return b;
  }
  function layout() {
    var r = pin.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); S = clamp(W / 1150, .64, 1.1) * clamp(H / 700, .85, 1.05) * .84;
    cv.width = W * dpr; cv.height = H * dpr;
    statics.forEach(function (b) { M.Composite.remove(world, b); }); statics = [];
    floorY = H - $("base").offsetHeight;
    solid(-400, floorY, W + 800, 400, { collisionFilter: { category: CAT.floor } }); solid(-400, -3000, 400, 6000, WALL); solid(W, -3000, 400, 6000, WALL);
    measureWords(r);
    var bw = clamp(W * .15, 112, 184), bh; if (W < 760) bw = clamp((floorY - headBottom - 66) / 1.04, 80, bw); bh = bw * 1.04;   // short phones get a smaller box, so its words stay off the headline
    box = { w: bw, h: bh, x: W < 760 ? W * .5 : W * .7, y: floorY, lid: 0, lidTo: 0, sq: 0, sqv: 0, shake: 0, hop: 0, hopv: 0, ex: 0, ey: 0, blink: 0, squint: 0 };
    box.body = solid(box.x - bw / 2, floorY - bh, bw, bh, { friction: .3, collisionFilter: { category: CAT.box } });
  }

  /* ---------- the headline: every word can be knocked about, but only "easier." and "funnier." come off ---------- */
  function measureWords(r) {
    var cs = getComputedStyle($("headline")), fs = parseFloat(cs.fontSize); font = "800 " + fs + "px 'Bricolage Grotesque',sans-serif"; g.font = font;
    var asc = g.measureText("Hg").fontBoundingBoxAscent; headBottom = headRight = 0;
    words = [].map.call(document.querySelectorAll("#headline .wd"), function (el) {
      el.style.transform = "none"; var q = el.getBoundingClientRect(), n = el.firstChild, w = { el: el, id: el.dataset.w, fall: "fall" in el.dataset, state: "up", a: 0, v: 0, rest: 0, hits: 0, lastHit: -1e9, shown: 0 };
      w.x = q.left - r.left; w.y = q.top - r.top + fs * .2; w.w = q.width; w.h = q.height - fs * .34; headBottom = Math.max(headBottom, w.y + w.h); headRight = Math.max(headRight, w.x + w.w);
      w.glyphs = [].map.call(n.data, function (ch, i) { var k = document.createRange(); k.setStart(n, i); k.setEnd(n, i + 1); var c = k.getBoundingClientRect(); return [ch, c.left - r.left, c.top - r.top + asc]; });
      w.body = solid(w.x, w.y, w.w, w.h, { friction: .1 }); w.body.word = w; el.style.opacity = ""; return w;
    });
    fun = words.filter(function (w) { return w.id === "funnier"; })[0]; fun.last = -1e9; fun.n = 0; fun.nextDrop = 0;
    fun.max = clamp(Math.asin(clamp((floorY - fun.y - fun.h - 6) / fun.w, 0, 1)), .22, 1.35);   // it swings down only as far as the floor
  }
  function home(w) { // where the middle of the word is right now
    if (w !== fun) return { x: w.x + w.w / 2, y: w.y + w.h / 2 };
    var c = Math.cos(w.a), s = Math.sin(w.a); return { x: w.x + c * w.w / 2, y: w.y + w.h / 2 + s * w.w / 2 };
  }
  function hitWord(w, power, dir, now) {
    if (w.state !== "up" || now - w.lastHit < 260) return;
    if (now - w.lastHit > 6000) w.hits = 0;
    w.lastHit = now; w.v += (dir || 1) * clamp(.012 + power * .003, .015, w === fun ? .06 : .045);
    if (!touched) return;                                            // the line stays readable until someone starts playing
    w.hits++; if (w.hits >= 2 && w !== fun) w.rest = (dir || 1) * .075;
    if (w.fall && w.hits >= 3) fallOff(w, now);
  }
  function fallOff(w, now) {
    var p = home(w), it = makeItem({ id: "w-" + w.id, w: w.w / S, h: w.h / S, word: w }, 0);
    w.state = "down"; w.item = it; w.downAt = now; w.hits = 0; w.el.style.opacity = 0; M.Composite.remove(world, w.body); items.push(it);
    drop(it, p.x, p.y); M.Body.setAngle(it.b, w.a); M.Body.setVelocity(it.b, { x: (Math.random() - .5) * 3, y: 1 }); M.Body.setAngularVelocity(it.b, .03); through(it);
    var both = words.every(function (o) { return !o.fall || o.state !== "up"; });
    if (both && !busy && now - lastBoth > 8000) { lastBoth = now; speak("So, neither. Give us a minute.", 3400); }
  }
  function through(it) { it.thru = true; it.b.collisionFilter.mask = CAT.item | CAT.wall | CAT.floor | CAT.box; }
  function climbBack(w, now) {
    var it = w.item, b = it.b, h = { x: w.x + w.w / 2, y: w.y + w.h / 2 }, turn = Math.atan2(Math.sin(b.angle), Math.cos(b.angle));
    w.from = { x: b.position.x, y: b.position.y, a: turn }; w.to = h; w.t0 = now; w.state = "back"; M.Composite.remove(world, b); it.state = "climb";
  }
  function landed(w) {
    items.splice(items.indexOf(w.item), 1); w.item = null; w.state = "up"; w.el.style.opacity = ""; M.Composite.add(world, w.body);
    w.a = 0; w.v = w === fun ? .05 : .02; w.rest = w === fun ? .1 : 0; w.lastHit = -1e9; if (w === fun) w.nextDrop = 0;
  }
  function stepWords(now) {
    words.forEach(function (w) {
      if (w.state === "down") {
        var it = w.item; if (it === held) w.downAt = Math.max(w.downAt, now - 1800);
        else if (it.state === "in" && now - w.downAt > 3000) climbBack(w, now);
        return;
      }
      if (w.state === "back") { if (now - w.t0 > 620) landed(w); return; }
      if (w === fun) return stepFunnier(now);
      if (now - w.lastHit > 3000) w.rest = 0;
      w.v += (w.rest - w.a) * .06; w.v *= .88; w.a = clamp(w.a + w.v, -.16, .16); show(w, w.a);
    });
    if (held && held.b.speed > 7) words.forEach(function (w) { if (M.Bounds.overlaps(w.body.bounds, held.b.bounds)) hitWord(w, held.b.speed, held.b.velocity.x < 0 ? -1 : 1, now); });
    // don't let the headline become a parking lot
    if (now > nextTidy) {
      nextTidy = now + (W < 760 ? 350 : 700); var on = items.filter(function (it) { return it.state === "in" && it !== held && !it.t.word && !it.thru && it.b.speed < .6 && it.b.position.y < headBottom; });
      if (on.length > (W < 760 ? 1 : 2)) { var o = on[on.length - 1]; M.Body.setVelocity(o.b, { x: o.b.position.x < W / 2 ? 3 : -2, y: -7 }); through(o); }
    }
  }
  function show(w, a) { if (Math.abs(a - w.shown) < .0008) return; w.shown = a; w.el.style.transform = Math.abs(a) > .001 ? "rotate(" + a.toFixed(4) + "rad)" : "none"; }
  /* "funnier." hangs by one loose nail on its left side */
  function stepFunnier(now) {
    var n = 0;
    engine.pairs.list.forEach(function (p) { if (p.isActive && (p.bodyA === fun.body || p.bodyB === fun.body)) { var o = p.bodyA === fun.body ? p.bodyB : p.bodyA; if (o.position.y < fun.y + fun.h / 2 + Math.sin(fun.a) * fun.w * .7) n++; } });
    if (!n) fun.since = now; else if (now - fun.since > 1600) items.forEach(function (it) { if (it.state === "in" && it !== held && !it.t.word && M.Bounds.overlaps(it.b.bounds, fun.body.bounds)) through(it); });   // heavy things slide off in the end
    if (n) { fun.last = now; fun.n = Math.max(fun.n, n); }
    var load = now - fun.last < 420, to = load ? Math.min(.85, .38 + fun.n * .16) : fun.rest; to = Math.min(to, fun.max - .04); if (!load) fun.n = 0; fun.rest *= .9985;
    var near = 0;
    if (!reduce) {
      if (now - ptr.t < 160) { var c0 = home(fun), d = Math.hypot(clamp(Math.abs(ptr.x - c0.x) - fun.w / 2, 0, 999), ptr.y - c0.y); near = clamp(1 - d / 55, 0, 1); }
      if (!fun.nextDrop) fun.nextDrop = now + 40000 + Math.random() * 20000;
      if (now > fun.nextDrop && !busy) { fun.nextDrop = 0; fun.drops = (fun.drops || 0) + 1; if (fun.drops % 2) fun.v += .15; else return fallOff(fun, now); }   // sometimes, for no reason
    }
    fun.v += (to - fun.a) * .022; fun.v *= .92; fun.a += fun.v;
    if (fun.a < -.3) { fun.a = -.3; fun.v *= -.4; } if (fun.a > fun.max) { fun.a = fun.max; fun.v *= -.3; }
    var c = Math.cos(fun.a), s = Math.sin(fun.a), cy = fun.y + fun.h / 2;
    M.Body.setAngle(fun.body, fun.a); M.Body.setPosition(fun.body, { x: fun.x + c * fun.w / 2, y: cy + s * fun.w / 2 });
    show(fun, fun.a + near * Math.sin(now / 17) * .008);
  }
  M.Events.on(engine, "collisionStart", function (e) {
    var now = performance.now();
    e.pairs.forEach(function (p) {
      var w = p.bodyA.word || p.bodyB.word, b = p.bodyA.item ? p.bodyA : p.bodyB; if (!b.item) return;
      if (w && b.speed > (w === fun ? 5 : 3.4)) hitWord(w, b.speed, b.position.x < w.x + w.w / 2 ? -1 : 1, now);
      if (!reduce && fun.state === "up" && w !== fun && b.speed > 4) { var d = Math.hypot(b.position.x - fun.x - fun.w / 2, b.position.y - fun.y); if (d < 180) fun.v += (1 - d / 180) * .012; }
    });
  });
  function drawWords(now) {
    words.forEach(function (w) {
      if (w.state === "up") return;
      g.save(); g.font = font; g.textAlign = "left"; var big = parseFloat(font.slice(4)) > 50; g.lineWidth = big ? 1.5 : 1; g.strokeStyle = INK; if (big) g.setLineDash([4, 4]); w.glyphs.forEach(function (c) { g.strokeText(c[0], c[1], c[2]); }); g.restore();
    });
  }

  /* ---------- talking ---------- */
  var sayT = 0;
  function speak(text, ms) {
    say.textContent = text; say.classList.add("on");
    var w = say.offsetWidth, h = say.offsetHeight, x = clamp(box.x - w / 2, 10, W - w - 10);
    say.style.setProperty("--tail", (box.x - x) + "px");
    say.style.transform = "translate(" + x + "px," + (floorY - box.h - h - 26) + "px)";
    clearTimeout(sayT); sayT = setTimeout(function () { say.classList.remove("on"); }, ms || 3200);
  }

  /* ---------- feeding the box ---------- */
  var busy = null, touched = false;
  function mouth() { return { x: box.x, y: floorY - box.h }; }
  function swallow(it, quiet) {
    if (it.state !== "in" || busy && !quiet) return;
    it.state = quiet ? "stored" : "eaten"; it.from = { x: it.b.position.x, y: it.b.position.y, a: it.b.angle }; it.t0 = performance.now(); it.quiet = quiet;
    M.Composite.remove(world, it.b); say.classList.remove("on"); if (!quiet) busy = it;
  }
  function spit(it) {          // only words come back out like this: the headline needs them
    var m = mouth(), dir = box.x > W * .6 ? -1 : (Math.random() < .5 ? -1 : 1);
    it.state = "out"; drop(it, m.x, m.y - it.t.h * S * .55);
    M.Body.setVelocity(it.b, { x: dir * (4 + Math.random() * 3), y: -13 }); M.Body.setAngularVelocity(it.b, dir * .14);
    it.heldAt = -1e9; box.sqv = -.09; box.lid = 1.5; box.lidTo = 0;
  }
  /* everything else blasts off: straight out of the box, spinning, smaller and smaller, then a twinkle */
  var FLY = 1700, spots = [], star = null;
  function skySpot() {         // left, right, straight up, low or high; every direction once before any repeats
    if (!spots.length) spots = [[.05, .05], [.24, .05], [.46, .05], [.7, .05], [.94, .06], [.95, .3], [.04, .32]].sort(function () { return Math.random() - .5; });
    var q = spots.pop(); return { x: W * q[0], y: 24 + H * q[1] };
  }
  function present(it, line) {
    var id = it.t.id, m = mouth(); if (line) change(it, window.THINGS.filter(function (t) { return t.from === id; })[0].id);
    it.end = skySpot(); it.dir = it.end.x < box.x ? -1 : 1; it.t0 = performance.now(); it.line = line; it.said = false; say.classList.remove("on");
    items.forEach(function (o) { if (o !== it && o.state === "show") o.said = true; });
    box.sqv = -.12; box.lid = 1.5; box.lidTo = 0; box.hopv = -3;
    if (it.t.walk) { it.state = "out"; drop(it, m.x, m.y - 30); M.Body.setAngle(it.b, 0); M.Body.setVelocity(it.b, { x: it.dir * 3.6, y: -9 }); speak(line, 3400); return; }   // the doodle would rather walk
    it.state = "show";
  }
  function showPos(it, now) {
    var z = clamp((now - it.t0) / FLY, 0, 1), m = mouth(), up = it.t.up || 0, hh = it.t.h * S * .6;
    if (reduce) return { x: m.x, y: m.y - hh - 14, a: up, k: 1.2 };
    return { x: m.x + (it.end.x - m.x) * z, y: m.y + (it.end.y - m.y) * (1 - Math.pow(1 - z, 1.35)), a: up + it.dir * Math.pow(z, 1.5) * Math.PI * 7, k: .06 + 1.5 * Math.pow(1 - z, .85) * Math.min(1, .5 + z * 8) };
  }
  function stepShow(now) {
    items.forEach(function (it) {
      if (it.state !== "show") return; var q = now - it.t0;
      if (it.line && !it.said && q > 420) { it.said = true; if (!busy) speak(it.line, 3400); }
      if (q < FLY) return;
      if (!reduce) star = { x: it.end.x, y: it.end.y, t0: now };
      queue.push(it.t.from || it.t.id); it.state = "gone"; nextDrop = now + 300;
    });
  }
  function drawStar(now) {
    var z = (now - star.t0) / 520; if (z >= 1) { star = null; return; }
    var n = Math.sin(z * Math.PI) * 17; g.save(); g.translate(star.x, star.y); g.rotate(z * .9); g.fillStyle = INK; g.beginPath();
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, l = i % 2 ? n * .2 : n; g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.closePath(); g.fill(); g.restore();
  }
  function stepFeeding(now) {
    stepShow(now);  refill(now);
    items.forEach(function (it) {
      if (it.state === "in" && it !== held && it.tossed && now - it.heldAt < 1800 && !busy) {      // thrown in counts too
        var p = it.b.position, m = mouth(), half = Math.min(it.t.w, it.t.h) * S * .5;
        if (Math.abs(p.x - m.x) < box.w * .56 && p.y > m.y - half - 34 && p.y < floorY) swallow(it);
      }
    });
    if (busy && busy.state === "eaten") {
      var q = now - busy.t0;
      if (q > 360 && !busy.gulp) { busy.gulp = 1; box.sqv = .11; box.lidTo = 0; }
      var smelly = busy.t.id === "durian", len = smelly ? 2100 : 1380;
      if (q > 480 && q < len) { box.shake = Math.sin(now / 22) * 5; box.squint = 1; }
      if (smelly && q > 800 && q < len) {                                                   // nobody wants to be near this
        box.lidTo = 1; box.smell = q - 800;
        items.forEach(function (it) { if (it.state !== "in") return; var d = it.b.position.x < box.x ? -1 : 1; if (it.b.position.y > floorY - H * .5) M.Body.setVelocity(it.b, { x: it.b.velocity.x + d * .55, y: it.b.velocity.y - .12 }); });
      }
      if (q >= len) {
        var it = busy, w = OPENS[it.t.id]; box.smell = 0; it.gulp = 0; box.shake = 0; box.squint = 0; busy = null;
        if (w) { it.state = "world"; openWorld(w, it); } else if (it.t.word) { spit(it); speak(LINES[it.t.id], 3400); it.t.word.downAt = now - 1600; }
        else present(it, LINES[it.t.id]);
      }
    }
  }

  /* ---------- worlds ---------- */
  var openW = null, runs = [];
  function openWorld(k, it) {
    loadWorlds(); var el = $("w-" + k); openW = { el: el, it: it, k: k };
    var cy = floorY - box.h / 2; el.style.setProperty("--cx", box.x + "px"); el.style.setProperty("--cy", cy + "px");
    el.inert = false; el.classList.add("on"); say.classList.remove("on");
    setTimeout(function () { if (openW && openW.el === el) el.querySelector(".go").focus({ preventScroll: true }); }, 700);
    if (k === "mr") playMr(el); else playSd(el);
  }
  function closeWorld() {
    if (!openW) return; var o = openW; openW = null;
    o.el.classList.remove("on"); o.el.inert = true; runs.forEach(function (a) { a.cancel(); }); runs = []; o.el.classList.remove("night");
    setTimeout(function () { if (o.it.state === "world") present(o.it); }, reduce ? 0 : 520);
  }
  function playMr(el) {
    var st = el.querySelector(".st"), sl = el.querySelector(".sl"), h = el.querySelector("h2");
    if (reduce) { sl.style.transform = "translate(" + W * .4 + "px," + H * .5 + "px)"; return; }
    var over = Math.max(0, H * 2400 / 1067 - W), hy = h.offsetTop + el.querySelector(".copy").offsetTop + h.offsetHeight * .1, o = { duration: 2600, iterations: Infinity };
    runs.push(st.animate([{ transform: "translateX(0)" }, { transform: "translateX(" + -over + "px)" }], { duration: 9000, iterations: Infinity, direction: "alternate" }));
    // she throws, it crosses the screen, the headline ducks
    runs.push(sl.animate([{ transform: "translate(" + W * .2 + "px," + H * .62 + "px) rotate(0) scale(.4)", offset: 0 }, { transform: "translate(" + W * .42 + "px," + hy + "px) rotate(540deg) scale(1)", offset: .3 }, { transform: "translate(" + (W + 220) + "px," + (hy - 60) + "px) rotate(1080deg) scale(1.15)", offset: .55 }, { transform: "translate(" + (W + 220) + "px," + (hy - 60) + "px) rotate(1080deg)", offset: 1 }], o));
    runs.push(h.animate([{ transform: "none", offset: 0 }, { transform: "none", offset: .16 }, { transform: "scaleY(.42) skewX(-10deg)", offset: .25 }, { transform: "scaleY(.42) skewX(-10deg)", offset: .42 }, { transform: "scaleY(1.08)", offset: .5 }, { transform: "none", offset: .56 }, { transform: "none", offset: 1 }], o));
  }
  function playSd(el) {
    var wm = el.querySelector(".wm"), sun = el.querySelector(".sun"), r = pin.getBoundingClientRect(), q = wm.getBoundingClientRect(), k = q.width / 1221;
    var d = 2 * 29.6 * k, x = q.left - r.left + (896.5 - 30) * k, y = q.top - r.top + (293 - 119.3 - 135) * k;   // exactly where the dot on the "i" sits
    sun.style.width = sun.style.height = d + "px";
    var at = function (px, py, s, o, c) { return { transform: "translate(" + (px - d / 2) + "px," + (py - d / 2) + "px) scale(" + s + ")", opacity: o, background: c || "#E8622C" }; };
    if (reduce) { sun.style.transform = at(x, y, 1, 1).transform; return; }
    // the dot lifts off, crosses the sky, sets, and comes back as the moon
    var K = [Object.assign(at(x, y, 1, 1), { offset: 0 }), Object.assign(at(x, y, 1, 1), { offset: .12 })], R = Math.max(W * .42, 170), hx = W * .5, hy = floorY * .98, top = Math.min(hy - 60, H * .86);
    K.push(Object.assign(at(hx + R * .1, hy - top, 1.9, 1), { offset: .3 }));
    for (var i = 1; i <= 12; i++) { var a = Math.PI / 2 - (i / 12) * 1.75; K.push(Object.assign(at(hx + R * Math.cos(a) + R * .1, hy - top * Math.sin(a), 1.9 + i * .08, 1), { offset: .3 + i / 12 * .42 })); }
    K.push(Object.assign(at(x, y, 1, 0, "#C9CED4"), { offset: .74 })); K.push(Object.assign(at(x, y, 1, 0, "#C9CED4"), { offset: .84 })); K.push(Object.assign(at(x, y, 1, 1, "#C9CED4"), { offset: 1 }));
    var T = { duration: 9000, fill: "forwards", easing: "linear" };
    runs.push(sun.animate(K, T));
    runs.push(el.animate([{ backgroundColor: "#F8F6F0", color: "#14181D", offset: 0 }, { backgroundColor: "#F8F6F0", color: "#14181D", offset: .42 }, { backgroundColor: "#EBCDB2", color: "#14181D", offset: .6 }, { backgroundColor: "#121519", color: "#E6E9EC", offset: .76 }, { backgroundColor: "#121519", color: "#E6E9EC", offset: 1 }], T));
    setTimeout(function () { if (openW && openW.el === el) el.classList.add("night"); }, 6300);
  }
  /* the pictures inside the box load after the page itself, so the first view stays fast */
  function loadWorlds() { document.querySelectorAll(".world").forEach(function (w) { w.classList.add("ready"); w.querySelectorAll("img[data-src]").forEach(function (i) { i.src = i.dataset.src; i.removeAttribute("data-src"); }); }); }
  if (document.readyState === "complete") setTimeout(loadWorlds, 600); else addEventListener("load", function () { setTimeout(loadWorlds, 600); });
  document.querySelectorAll(".world .back").forEach(function (b) { b.addEventListener("click", closeWorld); });
  addEventListener("keydown", function (e) { if (e.key === "Escape") closeWorld(); });

  /* ---------- hands ---------- */
  var held = null, grip = null, ptr = { x: -1e4, y: -1e4, t: -1e9 };
  function at(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function hit(p, pad) {
    var best = null, bd = 1e9;
    items.forEach(function (it) {
      if (it.state !== "in") return; var b = it.b, dx = p.x - b.position.x, dy = p.y - b.position.y, c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      var lx = Math.abs(dx * c - dy * s) - it.t.w * S / 2, ly = Math.abs(dx * s + dy * c) - it.t.h * S / 2, d = Math.max(lx, ly);
      if (d < pad && d < bd) { bd = d; best = it; }
    });
    return best;
  }
  function grab(p, id) {
    var it = hit(p, id === "mouse" ? 4 : 16); if (!it || busy) return false;
    touched = true; take(it, p); return true;
  }
  function take(it, p) {
    held = it; it.leap = 0; it.b.collisionFilter.mask = CAT.item; it.ghost = true;
    grip = M.Constraint.create({ pointA: { x: p.x, y: p.y }, bodyB: it.b, pointB: { x: (p.x - it.b.position.x) * .6, y: (p.y - it.b.position.y) * .6 }, stiffness: .16, damping: .12, length: 0 });
    M.Composite.add(world, grip); cv.classList.add("has"); say.classList.remove("on");
  }
  function release() {
    if (!held) return; var it = held; held = null; M.Composite.remove(world, grip); grip = null; cv.classList.remove("has");
    it.heldAt = performance.now(); it.tossed = it.b.speed > 2.5; var p = it.b.position;
    if (Math.abs(p.x - box.x) < box.w * .72 && p.y > floorY - box.h - 80) swallow(it);   // let go over the box
  }
  cv.addEventListener("touchstart", function (e) { var t = e.touches[0]; if (hit(at(t), 16)) e.preventDefault(); }, { passive: false });
  cv.addEventListener("pointerdown", function (e) { stopDemo(); ptr = at(e); ptr.t = performance.now(); if (grab(ptr, e.pointerType)) cv.setPointerCapture(e.pointerId); else if (Math.abs(ptr.x - box.x) < box.w / 2 && ptr.y > floorY - box.h) poke(); else words.forEach(function (w) { if (w.state === "up" && ptr.x > w.x - 4 && ptr.x < w.x + w.w + 4 && ptr.y > w.y - 8 && ptr.y < w.y + w.h + 8) { touched = true; hitWord(w, 9, ptr.x < w.x + w.w / 2 ? -1 : 1, ptr.t); } }); });
  cv.addEventListener("pointermove", function (e) { var p = at(e); ptr = p; ptr.t = performance.now(); if (grip) { if (!demo.on) { grip.pointA.x = p.x; grip.pointA.y = p.y; } } else if (e.pointerType === "mouse" && !reduce) words.forEach(function (w) {   // a small flinch when the mouse passes over a word
      var over = w.state === "up" && p.x > w.x - 3 && p.x < w.x + w.w + 3 && p.y > w.y - 6 && p.y < w.y + w.h + 6;
      if (over && !w.over) w.v += (p.x < w.x + w.w / 2 ? -1 : 1) * (w === fun ? .008 : .006); w.over = over;
    });
    if (!grip) cv.classList.toggle("can", !!hit(p, 4)); });
  function letGo() { if (!demo.on) release(); }
  cv.addEventListener("pointerup", letGo); cv.addEventListener("pointercancel", letGo);

  var pokes = ["Hi.", "That’s my face.", "Put something in. Not a finger."], pk = 0;
  function poke() { if (busy) return; box.hopv = -5; speak(pokes[pk++ % pokes.length], 2200); }

  var deck = ["tub", "broccoli", "phone", "jeepney", "durian", "notebook", "chicken", "calendar", "map", "slipper", "calculator", "pen", "clock", "tansan"], dk = 0;
  $("feed").addEventListener("click", function () {
    stopDemo(); if (busy || openW) return; touched = true;
    for (var n = 0; n < deck.length; n++) { var id = deck[dk++ % deck.length], it = items.filter(function (i) { return i.t.id === id && i.state === "in"; })[0]; if (it) { box.lidTo = 1; swallow(it); return; } }
  });

  /* ---------- scrolling on: the box tidies up by itself ---------- */
  function scrolled() { return clamp(scrollY / (pin.offsetHeight * .8), 0, 1); }
  function stepScroll() {
    if (reduce) return; var p = scrolled();
    if (p > .4 && openW) closeWorld();
    items.forEach(function (it, n) {
      if (it.t.word) { if (p > .4 && it.state === "in" && it !== held) climbBack(it.t.word, performance.now()); return; }
      var lim = .42 + n * (.36 / items.length);
      if (p > lim && it.state === "in" && it !== held) { swallow(it, true); box.sqv = .05; }
      else if (p < lim - .03 && it.state === "stored") { it.state = "out"; drop(it, 40 + Math.random() * (W - 80), -80); }
    });
    if (p > .82 && !stepScroll.done) { stepScroll.done = 1; speak("Got it. We’ll make something out of this.", 6000); }
    if (p < .5) stepScroll.done = 0;
  }

  /* ---------- the box ---------- */
  var MARK = [new Path2D("M24.7 50.8A20 20 0 1 0 64 56L64 30"), new Path2D("M64 12L55 30L73 30Z")];
  var nextBlink = 1500, nextShrug = 0;
  function stepBox(now) {
    var shown = items.filter(function (i) { return i.state === "show"; })[0];
    var tgt = held ? held.b.position : shown && now - shown.t0 < FLY ? showPos(shown, now) : (now - ptr.t < 2500 ? ptr : null);
    if (!tgt) { var f = 0; items.forEach(function (it) { if (it.state === "in" && it.b.speed > f + 1.2) { f = it.b.speed; tgt = it.b.position; } }); }
    var ex = 0, ey = 0; if (tgt) { var dx = tgt.x - box.x, dy = tgt.y - (floorY - box.h * .5), l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 90); ex = dx / l * m; ey = dy / l * m; }
    box.ex += (ex - box.ex) * .16; box.ey += (ey - box.ey) * .16;
    if (now > nextBlink) { box.blink = now; nextBlink = now + 2200 + Math.random() * 3200; }
    if (held) box.lidTo = Math.hypot(held.b.position.x - box.x, held.b.position.y - floorY + box.h) < box.w * 1.9 ? 1 : 0;
    else if (!busy) { box.lidTo = 0; items.forEach(function (it) { if (it.state === "in" && now - it.heldAt < 1500 && Math.abs(it.b.position.x - box.x) < box.w * 1.4 && it.b.position.y < floorY - box.h * .6) box.lidTo = 1; if (it.state === "stored" && now - it.t0 < 380) box.lidTo = 1; }); }
    box.lid += (box.lidTo - box.lid) * .24;
    box.sqv += -box.sq * .12; box.sqv *= .84; box.sq += box.sqv;
    box.hopv += .7; box.hop = Math.min(0, box.hop + box.hopv); if (box.hop === 0 && box.hopv > 1) { box.sqv += .02; box.hopv = 0; }
    // it only takes what you give it: whatever lands on top gets one clean toss to an empty spot on the floor
    if (now > nextShrug) {
      nextShrug = now + 500;
      items.forEach(function (it) {
        var p = it.b.position; if (it.state !== "in" || it === held || it.leap || it.t.walk || it.b.speed > 1 || Math.abs(p.x - box.x) > box.w * .56 || p.y > floorY - box.h || p.y < floorY - box.h - 170) { return; }
        if (now - (it.sat || -1e9) > 900) { it.sat = now; it.since = now; }
        it.sat = now; if (now - it.since < 700) return; toss(it); box.hopv = -6; stats.toss++;
      });
    }
  }
  var stats = { toss: 0 };
  function freeSpot(it) {
    var r = Math.max(it.t.w, it.t.h) * S * .5, best = 60, bs = -1e9;
    for (var x = r + 6; x < W - r - 6; x += 10) {
      var c = Math.abs(x - box.x) - box.w / 2 - r; if (c < 4) continue;
      items.forEach(function (o) { if (o !== it && o.state === "in" && o.b.position.y > floorY - box.h * 1.3) c = Math.min(c, Math.abs(x - o.b.position.x) - r - Math.max(o.t.w, o.t.h) * S * .5); });
      c = Math.min(c, 30) - Math.abs(x - it.b.position.x) * .02; if (c > bs) { bs = c; best = x; }
    }
    return best;
  }
  function toss(it) {
    var b = it.b, vy = 8.5, x = freeSpot(it), h = Math.max(20, floorY - b.position.y), n = (vy + Math.sqrt(vy * vy + .64 * h)) / .32, vx = clamp((x - b.position.x) / n * 1.18, -20, 20);
    it.leap = performance.now(); it.landX = x; b.collisionFilter.mask = CAT.floor | CAT.wall; M.Body.setVelocity(b, { x: vx, y: -vy }); M.Body.setAngularVelocity(b, vx > 0 ? .05 : -.05);
  }
  function drawBox(now) {
    var w = box.w, h = box.h, lh = h * .17; g.save();
    g.translate(box.x + box.shake, floorY + box.hop); g.scale(1 + box.sq, 1 - box.sq * 1.2); g.rotate(box.shake * .004); g.fillStyle = INK;
    g.beginPath(); g.roundRect(-w / 2, -h + lh + 3, w, h - lh - 3, [4, 4, w * .09, w * .09]); g.fill();
    g.save(); g.translate(-w / 2, -h + lh); g.rotate(-box.lid * 1.15); g.beginPath(); g.roundRect(-w * .03, -lh, w * 1.06, lh, [w * .13, w * .13, 4, 4]); g.fill(); g.restore();
    var k = w * .58 / 62.6; g.translate(-w * .005, -h * .43); g.scale(k, k); g.translate(-50, -50); g.translate(2.37, 3.01); g.translate(47.85, 45); g.rotate(15 * Math.PI / 180); g.translate(-47.85, -45);
    g.strokeStyle = g.fillStyle = "#fff"; g.lineCap = g.lineJoin = "round"; g.lineWidth = 7; g.stroke(MARK[0]); g.lineWidth = 3; g.fill(MARK[1]); g.stroke(MARK[1]);
    var c = Math.cos(-.26), s = Math.sin(-.26), ox = (box.ex * c - box.ey * s) * 3.6, oy = (box.ex * s + box.ey * c) * 3.6, bl = box.squint ? .22 : (now - box.blink < 130 ? .12 : 1);
    [37, 51].forEach(function (x) { g.beginPath(); g.ellipse(x + ox, 46 + oy, 3.9, 3.9 * bl, 0, 0, 7); g.fill(); });
    g.restore();
  }
  function drawSmell(now) {
    var m = mouth(), k = clamp(box.smell / 500, 0, 1); g.save(); g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = "round";
    [-.34, 0, .34].forEach(function (o, i) { g.beginPath(); for (var y = 0; y <= 80 * k; y += 5) { var x = m.x + o * box.w + Math.sin(y / 11 + now / 120 + i) * 7; if (y) g.lineTo(x, m.y - 26 - y); else g.moveTo(x, m.y - 26); } g.stroke(); });
    g.restore();
  }
  function drawItem(it, now) {
    var x, y, a, k = 1;
    if (it.state === "in") { x = it.b.position.x; y = it.b.position.y; a = it.b.angle; }
    else if (it.state === "eaten" || it.state === "stored") {
      var q = clamp((now - it.t0) / 360, 0, 1); if (q >= 1) return; var m = mouth(), e = q * q * (3 - 2 * q);
      x = it.from.x + (m.x - it.from.x) * e; y = it.from.y + (m.y + box.h * .35 - it.from.y) * e - Math.sin(q * Math.PI) * 90; a = it.from.a + e * 3; k = 1 - e * .6;
    } else if (it.state === "show") { var sp = showPos(it, now); x = sp.x; y = sp.y; a = sp.a; k = sp.k;
    } else if (it.state === "climb") {
      var w0 = it.t.word, z = clamp((now - w0.t0) / 620, 0, 1), u = z * z * (3 - 2 * z); x = w0.from.x + (w0.to.x - w0.from.x) * u; y = w0.from.y + (w0.to.y - w0.from.y) * u - Math.sin(z * Math.PI) * 40; a = w0.from.a * (1 - u);
    } else if (it.state === "poof") { x = it.from.x; y = it.from.y; a = it.from.a; k = Math.max(.01, 1 - (now - it.t0) / 260); }
    else return;
    var c = it.spr[it.t.word || reduce ? 0 : (Math.floor(now / 190) + it.i) % 3], w = (it.t.w + 40) * S * k, h = (it.t.h + 40) * S * k;
    g.save(); g.translate(x, y); g.rotate(a); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
  }

  /* ---------- showing, not telling: a hand feeds the box once, then a tansan falls off the screen for people to follow ---------- */
  var fromHere = document.referrer.indexOf(location.origin + "/") === 0 || (performance.getEntriesByType("navigation")[0] || {}).type === "back_forward";
  var demo = { on: !reduce && !fromHere && scrollY < 40, step: "wait", t: 0, s: 0, caps: 0, idle: 0 }, hand = document.createElement("div");
  hand.className = "hand"; hand.setAttribute("aria-hidden", "true");
  hand.innerHTML = '<svg viewBox="0 0 62 72" fill="#fff" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><path d="M21 37V9.5a6 6 0 0 1 12 0V29c2-3 9-2.500 10 1.500 3-2.500 8.500-1 9 3 3.500-1.500 7 .5 7 5V50c0 12-7 19-19 19h-5c-7 0-11-3-15-9L5.500 45c-3-5 3.500-9.500 7.500-5.500Z"/><path d="M33 29v9M43 31v8M52 34v6" fill="none"/></svg>';
  pin.appendChild(hand);
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }
  function handAt(x, y, k) { hand.style.transform = "translate(" + (x - 25) + "px," + (y - 6) + "px) scale(" + (k || 1) + ")"; }
  function stopDemo() { hand.classList.remove("on"); if (!demo.on) return; demo.on = false; demo.step = "done"; if (held) { var it = held; release(); if (it.state === "in") it.tossed = false; } nextDrop = performance.now() + 900; if (demo.fling) setTimeout(function () { if (demo.fling) demo.fling(); }, 2500); }
  function stepDemo(dt, now) {
    if (reduce) return;
    if (!demo.on) {                                                  // later: if nobody has scrolled yet, one tansan (two at the very most)
      if (scrollY > 40) demo.idle = -1e9; if (held || busy || openW) demo.idle = Math.min(demo.idle, 0); else demo.idle += dt;
      if (demo.caps < 2 && demo.idle > (demo.caps ? 14000 : 7000)) { demo.idle = 0; dropCap(); } return;
    }
    if (scrollY > 40) return stopDemo();
    demo.t += dt; demo.s += dt; var go = function (s) { demo.step = s; demo.s = 0; }, it = demo.it, z, p;
    if (demo.step === "wait") {
      if (demo.t < 1900) return; if (demo.t > 6000) return stopDemo();
      var ok = items.filter(function (i) { return i.state === "in" && !OPENS[i.t.id] && !i.t.word && i.b.speed < 1.2 && i.b.position.y > headBottom && Math.abs(i.b.position.x - box.x) > box.w * .6; });
      demo.it = ok.filter(function (i) { return i.t.id === "tub"; })[0] || (demo.t > 3000 ? ok[0] : null); if (demo.it) go("come");
    } else if (demo.step === "come") {
      if (it.state !== "in") return stopDemo();
      hand.classList.add("on"); z = ease(clamp(demo.s / 600, 0, 1)); p = it.b.position; handAt(p.x + 34 * (1 - z), p.y - 90 * (1 - z)); if (demo.s > 640) { demo.a = { x: p.x, y: p.y }; take(it, demo.a); go("grab"); }
    } else if (demo.step === "grab") { handAt(demo.a.x, demo.a.y, .88); if (demo.s > 200) go("carry"); }
    else if (demo.step === "carry") {
      z = ease(clamp(demo.s / 1000, 0, 1)); p = { x: demo.a.x + (box.x - demo.a.x) * z, y: demo.a.y + (floorY - box.h - 44 - demo.a.y) * z - Math.sin(Math.PI * z) * 60 };
      if (grip) { grip.pointA.x = p.x; grip.pointA.y = p.y; } handAt(p.x, p.y, .88);
      if (demo.s > 1130) { release(); if (it.state === "in") swallow(it); handAt(p.x, p.y); go("joke"); }
    } else if (demo.step === "joke") { if (demo.s > 260) hand.classList.remove("on"); if (demo.s > 2700) { dropCap(); go("rest"); } }
    else if (demo.s > 2600) { var f = demo.fling; demo.on = false; demo.step = "done"; demo.idle = 0; nextDrop = now + 1200; if (f) f(); }
  }
  /* the tansan: out of the box, off the pill, off the screen. It ends up on the Mama Run card, where it belongs. */
  var cap = null;
  function dropCap() {
    var see = $("see"), row = document.querySelector(".cards"), first = row && row.querySelector(".card"); if (!first || scrollY > 40) return;
    demo.caps++; if (cap) cap.remove();
    var t = thing("tansan"), k = Math.max(S, .62), z = (t.w + 40) * k, R = t.w * k * .43, el = cap = sprite(t, 1); el.className = "cap"; el.setAttribute("aria-hidden", "true"); el.style.width = el.style.height = z + "px"; document.body.appendChild(el);
    var r = pin.getBoundingClientRect(), s = see.getBoundingClientRect(), cards = row.getBoundingClientRect(), pill = { l: s.left, r: s.right, t: s.top + scrollY }, ground = first.getBoundingClientRect().top + scrollY;
    var x = r.left + box.x, y = r.top + scrollY + floorY - box.h - 4, vy = -9, G = .36, d = pill.t - R - y, n = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, d))) / G, aim = W < 760 ? pill.r - 40 : pill.l + (pill.r - pill.l) * .45, vx = (aim - x) / n, a = 0, hit = false, was = performance.now(), left = 0;
    box.sqv = -.08; box.lid = 1.3; box.hopv = -2;
    (function fly(now) {
      if (cap !== el) return; left += Math.min(50, now - was); was = now;
      for (; left > 16.6; left -= 16.6) {
        vy += G; x += vx; y += vy; a += vx * .06 + .02;
        if (!hit && vy > 0 && y + R > pill.t && x > pill.l - 8 && x < pill.r + 8) { hit = true; y = pill.t - R; vy = -5.6; vx = W < 760 ? .35 : 1; see.animate([{ transform: "none" }, { transform: "translateY(5px) scaleY(.88)" }, { transform: "translateY(-2px) scaleY(1.04)" }, { transform: "none" }], { duration: 380, easing: "ease-out" }); }
        if (vy > 0 && y + R > ground) return rest();
      }
      el.style.transform = "translate(" + (x - z / 2) + "px," + (y - z / 2) + "px) rotate(" + a + "rad)"; requestAnimationFrame(fly);
    })(was);
    function rest() {
      var home = first.offsetLeft + first.offsetWidth - 54, from = clamp(x - cards.left, 30, cards.width - 30), top = first.offsetTop - R; row.appendChild(el);
      var put = function (px, up, turn) { return "translate(" + (px - z / 2) + "px," + (top - up - z / 2) + "px) rotate(" + turn + "rad)"; }; el.style.transform = put(from, 0, 0);
      if (Math.abs(from - home) < 80) { el.style.transform = put(home, 0, 0); return; }
      new IntersectionObserver(function (e, io) {                    // on wide screens it rolls home along the top of the cards once you get there
        if (!e[0].isIntersecting) return; io.disconnect(); if (cap !== el) return; var K = [], N = 24;
        for (var i = 0; i <= N; i++) { var q = i / N, px = from + (home - from) * q; K.push({ transform: put(px, Math.abs(Math.sin(q * Math.PI * 3)) * 14 * (1 - q), (px - from) / R) }); }
        el.style.transform = K[N].transform; el.animate(K, { duration: 1500, delay: 500, easing: "cubic-bezier(.4,0,.3,1)", fill: "backwards" });
      }, { threshold: .9 }).observe(el);
    }
  }

  /* the pill: a quick scroll, not a jump. Touching or scrolling takes over at any time. */
  $("see").addEventListener("click", function (e) {
    if (reduce || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); stopDemo();
    var from = scrollY, to = $("made").getBoundingClientRect().top + from - 92, t0 = performance.now(), off = false, stop = function () { off = true; };
    ["wheel", "touchstart", "keydown"].forEach(function (n) { addEventListener(n, stop, { once: true, passive: true }); });
    (function go(now) {
      if (off) return; var z = clamp((now - t0) / 900, 0, 1); scrollTo(0, from + (to - from) * ease(z));
      if (z < 1) requestAnimationFrame(go); else $("made").focus({ preventScroll: true });
    })(t0);
  });

  /* ---------- loop: only while the hero is on screen ---------- */
  var last = 0, prev = 0, acc = 0, on = false, raf = 0;
  function tick(now) {
    engine.timing.timeScale = 1; M.Engine.update(engine, 1000 / 60); stepWords(now);
    items = items.filter(function (it) { return it.state !== "gone" && (it.state !== "poof" || now - it.t0 < 260); });
    items.forEach(function (it) {
      if (it.state !== "in") return; var b = it.b;
      if (it.leap && it !== held && (b.position.y > floorY - it.t.h * S * .8 || performance.now() - it.leap > 2500)) {
        it.leap = 0; b.collisionFilter.mask = ALL; M.Body.setVelocity(b, { x: b.velocity.x * .25, y: b.velocity.y });
        var edge = box.w / 2 + it.t.w * S * .5 + 2; if (Math.abs(b.position.x - box.x) < edge) M.Body.setPosition(b, { x: box.x + (b.position.x < box.x ? -edge : edge), y: b.position.y });
      }
      if (it.thru && it !== held && b.position.y > headBottom + it.t.h * S * .6) { it.thru = false; b.collisionFilter.mask = ALL; }
      var up = (it.t.up || 0) - b.angle, tilt = Math.atan2(Math.sin(up), Math.cos(up));
      if (it.t.walk && it !== held) {                                                      // the doodle just leaves
        b.collisionFilter.mask = CAT.floor; M.Body.setAngle(b, b.angle * .8); M.Body.setAngularVelocity(b, 0);
        if (b.position.y > floorY - it.t.h * S * .75) M.Body.setVelocity(b, { x: (it.dir || 1) * 1.5, y: b.velocity.y });
        if (b.position.x < -45 || b.position.x > W + 45) { retire(it); nextDrop = now + 500; } return;
      }
      if (b.speed > 2 && it !== held && it.t.shape !== "circle") M.Body.setAngularVelocity(b, b.angularVelocity * .97 + tilt * .007);   // things prefer to land the right way up
      if (it.flung && b.position.x < W - 50) { it.flung = false; b.collisionFilter.mask = ALL; }
      if (b.speed > 34) M.Body.setVelocity(b, { x: b.velocity.x * 34 / b.speed, y: b.velocity.y * 34 / b.speed });
      if (it.ghost && it !== held) {                                                      // let it out of the headline before it turns solid again
        var inside = statics.some(function (s) { return s !== statics[0] && !(s.word && s.word.state !== "up") && M.Bounds.overlaps(s.bounds, b.bounds); });
        if (!inside || performance.now() - it.heldAt > 700) { if (inside) through(it); it.ghost = false; if (!it.thru) b.collisionFilter.mask = ALL; }
      }
      if (it.ghost && b.position.y > floorY - 20) M.Body.setPosition(b, { x: b.position.x, y: floorY - 20 });
      if (b.position.y > floorY + 60 || b.position.x < -60 || b.position.x > W + 60) { M.Body.setPosition(b, { x: clamp(b.position.x, 60, W - 60), y: -60 }); M.Body.setVelocity(b, { x: 0, y: 0 }); }
    });
  }
  function frame(now) {
    if (!on) { raf = 0; return; } raf = requestAnimationFrame(frame);
    acc += Math.min(50, now - (last || now)); last = now;
    stepScroll(); stepDemo(Math.min(50, now - (prev || now)), now); prev = now;
    if (!openW) { while (acc >= 16.6) { tick(now); stepBox(now); acc -= 16.6; } stepFeeding(now); } else acc = 0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); drawWords(now);
    items.forEach(function (it) { if (it.state === "eaten" || it.state === "stored" || it.state === "show" && now - it.t0 < 200) drawItem(it, now); });
    drawBox(now);
    items.forEach(function (it) { if ((it.state === "in" || it.state === "climb" || it.state === "poof" || it.state === "show" && now - it.t0 >= 200) && it !== held) drawItem(it, now); });
    if (box.smell) drawSmell(now); if (star) drawStar(now);
    if (held) drawItem(held, now);
  }
  /* the opening joke: a tsinelas flies in from off screen and knocks "funnier." over */
  function fling(it) {
    var x0 = W + 50, x1 = fun.x + fun.w * .8, small = W < 760, v = small ? 17 : 19, n = (x0 - x1) / v;
    drop(it, x0, fun.y - it.t.h * S * .5 - (small ? 5 : .16 * n * n));
    M.Body.setAngle(it.b, 0); M.Body.setVelocity(it.b, { x: -v, y: 0 }); M.Body.setAngularVelocity(it.b, 0);
    it.flung = true; it.b.collisionFilter.mask = CAT.item | CAT.solid;
  }
  function wake() { if (on && !raf) { last = prev = 0; raf = requestAnimationFrame(frame); } }

  function start() {
    layout();
    var list = ORDER.slice(0, start0()); queue = ORDER.slice(list.length);
    items = list.map(function (id, i) { return makeItem(thing(id), i); });
    var xs = [fun.x + fun.w * .72, .86, .14, .3, .93, .62, .08, .8, .45, .9, .2, .75, .55, .36, .84];
    if (reduce) { items.forEach(function (it, i) { drop(it, i ? xs[i] * W : xs[0], -60 - i * 130); }); for (var n = 0; n < 900; n++) tick(n * 16.6); }
    else {
      // first-time visitors see the headline whole, then the hand; the flying tsinelas waits its turn
      var arrive = function (it, i) { if (it.state !== "out") return; if (scrollY > innerHeight * .3) { it.state = "stored"; it.t0 = -1e9; return; }
        if (!i) return fling(it); drop(it, clamp(xs[i] * W, 50, W - 50), -70); if (W < 760 && i % 4 !== 2 || i === 1) through(it); };
      items.forEach(function (it, i) { if (i || !demo.on) setTimeout(arrive, i ? (demo.on ? 350 : 2300) + i * 150 : 900, it, i); });
      demo.fling = function () { demo.fling = null; arrive(items.filter(function (i) { return i.t.id === "slipper" && i.state === "out"; })[0] || {}, 0); };
      if (!demo.on) demo.fling = null;
    }
    if (reduce) setTimeout(function () { if (!touched && !busy && scrollY < 80) speak("Go on. Put something in.", 5000); }, 300);
    new IntersectionObserver(function (e) { on = e[0].isIntersecting && !document.hidden; wake(); }).observe(pin);
    document.addEventListener("visibilitychange", function () { on = !document.hidden && pin.getBoundingClientRect().bottom > 0; wake(); });
    var rz, pw = W; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () {
      if (Math.abs(pin.clientWidth - pw) < 2 && Math.abs(pin.clientHeight - H) < 2) return; var os = S; pw = pin.clientWidth; items = items.filter(function (it) { return !it.t.word || M.Composite.remove(world, it.b) && 0; }); layout();
      items.forEach(function (it) { if (os !== S) { M.Body.scale(it.b, S / os, S / os); it.spr = [sprite(it.t, 1), sprite(it.t, 5), sprite(it.t, 9)]; } if (it.state === "in") M.Body.setPosition(it.b, { x: clamp(it.b.position.x, 50, W - 50), y: Math.min(it.b.position.y, floorY - 60) }); });
    }, 180); });
  }
  window.__home = { stats: stats, demo: demo, dropCap: dropCap, stopDemo: stopDemo, grabThrow: function (i, vx, vy) { var it = items[i]; if (!it || it.state !== "in") return; touched = true; it.leap = 0; it.b.collisionFilter.mask = ALL; M.Body.setVelocity(it.b, { x: vx, y: vy }); it.heldAt = performance.now(); it.tossed = true; }, items: function () { return items; }, box: function () { return box; }, floor: function () { return floorY; }, fun: function () { return fun; }, words: function () { return words; }, queue: function () { return queue; }, touch: function () { touched = true; }, eat: function (id) { var it = items.filter(function (i) { return i.t.id === id && i.state === "in"; })[0]; if (it) swallow(it); return !!it; } };
  var go = 0, once = function () { if (!go) { go = 1; start(); } };
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load("800 40px 'Bricolage Grotesque'"), document.fonts.ready]) : Promise.resolve()).then(once, once); setTimeout(once, 2500);
})();
