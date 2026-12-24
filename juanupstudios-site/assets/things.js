/* The everyday things, drawn as line art. Paths use absolute M L C Q Z only, so home.js can wobble the lines.
   w/h: size in units. shape: "circle" or "box" for the physics.
   parts: [path, fill, lineWidth]; fill: "w" white, "k" ink, "x" cut out, "" none; lineWidth 0 = no line; 4th value "w" = white line.
   texts: [text, x, y, size, color, angle]. riders: other things drawn on top. frames: extra parts that alternate. */
(function () {
  var K = "#15171C", F = function (n) { return Math.round(n * 10) / 10; };
  /* ellipse as four curves */
  function E(x, y, a, b) {
    b = b || a; var p = a * .552, q = b * .552;
    return "M" + [x, F(y - b)] + "C" + [F(x + p), F(y - b), F(x + a), F(y - q), F(x + a), y] + "C" + [F(x + a), F(y + q), F(x + p), F(y + b), x, F(y + b)] +
      "C" + [F(x - p), F(y + b), F(x - a), F(y + q), F(x - a), y] + "C" + [F(x - a), F(y - q), F(x - p), F(y - b), x, F(y - b)] + "Z";
  }
  /* spiky or scalloped outline */
  function spikes(x, y, a, b, n, d) {
    var s = ""; for (var i = 0; i < n * 2; i++) { var t = i / (n * 2) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? 1 : d; s += (i ? "L" : "M") + F(x + Math.cos(t) * a * k) + " " + F(y + Math.sin(t) * b * k); }
    return s + "Z";
  }
  /* calculator digits */
  function digits(str, x, y, w, h, gap) {
    var S = { 0: "abcdef", 3: "abcdg", 4: "bcfg", 7: "abc" }, m = h / 2, L = { a: [0, 0, w, 0], b: [w, 0, w, m], c: [w, m, w, h], d: [0, h, w, h], e: [0, m, 0, h], f: [0, 0, 0, m], g: [0, m, w, m] }, o = "";
    str.split("").forEach(function (ch) {
      if (ch === ".") { o += "M" + F(x - gap / 2) + " " + (y + h) + "L" + F(x - gap / 2 + .3) + " " + (y + h); return; }
      S[ch].split("").forEach(function (k) { var l = L[k]; o += "M" + F(x + l[0]) + " " + F(y + l[1]) + "L" + F(x + l[2]) + " " + F(y + l[3]); }); x += w + gap;
    });
    return o;
  }
  var now = new Date(), day = String(now.getDate()), dow = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][now.getDay()];
  var keys = ""; [45, 58, 71].forEach(function (y) { [14, 26, 38].forEach(function (x) { keys += "M" + x + " " + y + "L" + (x + 1) + " " + y; }); });
  function calc(show) {
    return [["M10 3L58 3Q65 3 65 10L65 82Q65 89 58 89L10 89Q3 89 3 82L3 10Q3 3 10 3Z", "w"], ["M11 11L57 11L57 34L11 34Z", "k"], [show, "", 2.6, "w"],
      [keys, "", 8], ["M53 45L54 45M53 58L54 71", "", 8]];
  }
  var crown = "M20 48C4 50 0 32 12 27C8 12 26 4 35 13C42 0 62 2 64 15C78 8 92 20 84 32C96 42 86 56 72 50C66 58 54 58 48 52C40 60 26 58 20 48Z";
  var florets = "M24 26C28 20 36 22 38 27M54 20C60 16 67 20 66 26M42 40C47 34 55 36 57 41M70 36C74 32 80 34 80 38M22 40C26 36 32 38 33 42";
  var stalk = ["M36 48L40 84Q48 90 58 84L62 48Z", "w"], jeep = [
    ["M10 18L118 18L132 40L166 44Q172 45 172 52L172 72L8 72L8 22Z", "w"], ["M4 16Q4 10 10 10L118 10Q126 10 127 18L6 18Z", "k"],
    ["M18 26L38 26L38 42L18 42ZM46 26L66 26L66 42L46 42ZM74 26L94 26L94 42L74 42Z", "w"], ["M102 26L114 26L124 42L102 42Z", "w"],
    ["M8 50L132 50M8 58L132 58", ""], ["M24 10L24 3L100 3L100 10", ""], ["M150 43C148 34 152 30 156 27L160 33L156 36L158 44", ""], ["M172 56L164 56L164 64L172 64", ""],
    [E(38, 72, 15, 14), "k"], [E(38, 72, 5), "w"], [E(146, 72, 15, 14), "k"], [E(146, 72, 5), "w"]];
  var down = function (parts, dy) { return parts.map(function (p) { var n = 0; return [p[0].replace(/-?\d+(\.\d+)?/g, function (v) { return n++ % 2 ? F(+v + dy) : v; })].concat(p.slice(1)); }); };

  window.THINGS = [
    /* ---- these open Mama Run ---- */
    { id: "slipper", w: 116, h: 54, parts: [
      ["M6 28C5 10 28 3 52 8C74 12 86 2 100 10C114 19 112 42 94 47C76 51 68 43 48 47C24 52 7 46 6 28Z", "w"],
      ["M92 27C76 16 60 11 44 9", "", 8], ["M92 27C76 36 60 43 44 46", "", 8], ["M92 27L98 27", "", 8]] },
    { id: "durian", w: 96, h: 100, shape: "circle", parts: [
      ["M44 14L43 0L55 -2L54 14Z", "k"], [spikes(48, 54, 39, 39, 19, 1.24), "w"],
      ["M30 36L35 27L40 36M50 32L55 23L60 32M66 44L71 35L76 44M20 56L25 47L30 56M40 54L46 44L52 54M60 62L65 53L70 62M28 74L33 65L38 74M48 80L53 71L58 80", "", 3.4]] },
    { id: "tansan", w: 54, h: 54, shape: "circle", bounce: .78, parts: [
      [spikes(27, 27, 22, 22, 15, 1.2), "k"], [E(27, 27, 18.5), "w", 0], [spikes(27, 28, 5.4, 5.4, 5, 2.2), "k", 1]] },
    /* ---- these open Sundial ---- */
    { id: "clock", w: 80, h: 80, shape: "circle", parts: [
      ["M18 66L10 78M62 66L70 78", "", 6], ["M8 22C4 10 16 0 27 7Z", "k"], ["M72 22C76 10 64 0 53 7Z", "k"], [E(40, 40, 32), "w"],
      ["M40 22L40 41L53 49", "", 5], ["M40 14L40 15M65 40L66 40M40 65L40 66M14 40L15 40", "", 5]] },
    { id: "calendar", w: 78, h: 86, parts: [
      ["M8 10L70 10Q75 10 75 15L75 78Q75 83 70 83L8 83Q3 83 3 78L3 15Q3 10 8 10Z", "w"], ["M8 10L70 10Q75 10 75 15L75 32L3 32L3 15Q3 10 8 10Z", "k"],
      ["M22 3L22 15M56 3L56 15", "", 6], ["M58 83L75 66L58 66Z", "w", 3]], texts: [[dow, 39, 28, 12, "#fff"], [day, 36, 69, 34, K]] },
    { id: "phone", w: 66, h: 104, parts: [
      ["M12 6L48 6Q58 6 58 16L58 92Q58 102 48 102L12 102Q2 102 2 92L2 16Q2 6 12 6Z", "k"], ["M11 18L49 18L49 90L11 90Z", "w", 0], ["M25 12L35 12", "", 2.6, "w"], ["M24 96L36 96", "", 2.6, "w"],
      ["M17 25L26 25L26 34L17 34ZM34 25L43 25L43 34L34 34ZM17 43L26 43L26 52L17 52ZM34 43L43 43L43 52L34 52ZM17 61L26 61L26 70L17 70ZM34 61L43 61L43 70L34 70Z", "", 3], ["M18 81L42 81", "", 5],
      [E(54, 11, 17, 13), "w", 8, "w"], [E(54, 11, 15, 12), "k", 2]], texts: [["99+", 54, 15.5, 13, "#fff"]] },
    /* ---- these come back changed ---- */
    { id: "notebook", w: 68, h: 86, parts: [
      ["M10 4L60 4Q65 4 65 9L65 78Q65 83 60 83L10 83Z", "w"], ["M4 14L16 14M4 27L16 27M4 40L16 40M4 53L16 53M4 66L16 66M4 76L16 76", ""],
      ["M25 18C28 11 30 24 34 17C37 11 40 24 44 17C47 12 50 23 56 16M25 29C29 23 31 34 36 28C40 23 41 33 47 28", "", 2.6],
      ["M32 47L36 40L42 45L50 45L55 40L57 50C58 60 50 64 44 63C36 63 30 57 32 47Z", "", 2.8], ["M39 51L39.5 51M50 51L50.5 51", "", 4.5], ["M25 74C28 68 31 78 35 72C38 68 41 78 45 72C49 68 52 77 57 72", "", 2.6]] },
    { id: "pen", w: 112, h: 16, parts: [
      ["M4 3L88 3L108 8L88 13L4 13Z", "w"], ["M4 3L38 3L38 13L4 13Z", "k"], ["M100 6L109 8L100 10Z", "k"], ["M8 3L8 -2L44 -2", "", 3]] },
    { id: "calculator", w: 68, h: 92, parts: calc(digits("0", 47, 16, 6, 13, 3)) },
    { id: "jeepney", w: 176, h: 88, parts: jeep },
    { id: "chicken", w: 116, h: 66, parts: [
      ["M70 40L96 48C98 40 110 42 108 50C116 54 108 66 100 60C94 66 86 60 90 55L64 50Z", "w"],
      ["M6 30C6 10 28 0 48 6C66 11 80 26 78 40C76 54 58 60 40 58C20 57 6 48 6 30Z", "w"], ["M20 22C26 14 36 13 42 16M18 38L19 38M32 32L33 32M46 28L47 28M58 38L59 38M34 47L35 47M50 47L51 47", ""]] },
    { id: "broccoli", w: 94, h: 90, parts: [stalk, [crown, "w"], [florets, "", 3.2]] },
    { id: "map", w: 108, h: 72, parts: [
      ["M4 12L29 4L54 12L79 4L104 12L104 66L79 58L54 66L29 58L4 66Z", "w"], ["M29 4L29 58M54 12L54 66M79 4L79 58", "", 2.6],
      ["M14 50L20 44M27 38L34 36M41 38L47 42M54 42L61 36M66 30L71 26", "", 3.4], ["M80 16L92 28M92 16L80 28", "", 5]] },
    { id: "tub", w: 148, h: 96, parts: [
      ["M10 44L20 86Q22 93 30 93L118 93Q126 93 128 86L138 44Z", "w"], ["M2 40L2 52L12 58L12 40ZM146 40L146 52L136 58L136 40Z", "k"],
      ["M44 4L104 4C130 4 144 18 144 37C144 56 130 70 104 70L44 70C18 70 4 56 4 37C4 18 18 4 44 4Z", "w"],
      ["M44 11L104 11C120 11 131 17 135 27L13 27C17 17 28 11 44 11Z", "k", 2],
      ["M18 62C10 46 22 32 36 33C46 33 53 40 54 48L52 64Z", "k", 3], ["M130 62C138 46 126 32 112 33C102 33 95 40 94 48L96 64Z", "w", 3], ["M101 58L116 38M109 61L127 41M119 62L131 50", "", 2.4],
      ["M46 65C42 44 56 31 74 31C92 31 106 44 102 65Z", "w", 3], ["M62 42L67 41L67 46L62 47ZM80 40L85 42L83 47L78 45ZM70 54L75 53L76 58L71 59Z", "", 2.2], ["M24 47L28 45M34 42L38 44M30 55L34 54M42 52L45 50", "", 2.4, "w"]],
      texts: [["ICE CREAM", 74, 24.5, 12.5, "#fff"], ["3-in-1", 74, 86, 13, K]] },

    /* ---- what comes out ---- */
    { id: "doodle", from: "notebook", w: 50, h: 62, walk: 1, parts: [
      ["M10 18L14 4L24 12L32 12L41 4L44 19C46 32 38 40 27 40C16 40 8 32 10 18Z", "w", 3], ["M20 22L20.5 22M34 22L34.5 22", "", 5.5], ["M22 31C24 34 30 34 32 31", "", 2.6], ["M27 40L27 48", "", 3], ["M4 27L-4 25M4 31L-3 33M50 27L57 25M50 31L56 33", "", 2]],
      frames: [[["M27 48L16 60M27 48L38 60", "", 3]], [["M27 48L25 61M27 48L30 61", "", 3]]] },
    { id: "cap", from: "pen", w: 40, h: 18, parts: [["M5 4L35 3L35 15L5 14Z", "k"], ["M8 4L8 -2L40 -2", "", 3]] },
    { id: "hello", from: "calculator", w: 68, h: 92, up: Math.PI, parts: calc(digits("0.7734", 15.5, 16, 4.6, 12, 3.4)) },
    { id: "fulljeep", from: "jeepney", w: 176, h: 136, parts: down(jeep, 48), riders: [["slipper", 40, 40, .5, -.12], ["broccoli", 86, 26, .56, .1], ["clock", 62, 14, .4, -.3], ["chicken", 122, 36, .42, .5]] },
    { id: "bone", from: "chicken", w: 112, h: 40, parts: [["M26 14L86 14C84 4 96 0 100 9C110 8 112 20 103 21C112 24 108 36 98 33C92 38 84 34 86 27L26 27C28 36 16 40 12 32C2 33 0 21 9 20C0 16 6 5 15 9C20 1 28 5 26 14Z", "w"]] },
    { id: "bitten", from: "broccoli", w: 94, h: 90, parts: [stalk, [crown, "w"], [florets, "", 3.2], [E(85, 17, 12), "x", 0], ["M74 9C71 18 76 28 87 28", ""]] },
    { id: "pack", from: "map", w: 88, h: 112, parts: [
      ["M34 22C34 6 54 6 54 22", "", 5], ["M10 16C10 8 78 8 78 16C82 20 82 26 78 30C78 36 10 36 10 30C6 26 6 20 10 16Z", "w"], ["M22 11L22 34M66 11L66 34", "", 4],
      ["M14 50C14 36 26 32 44 32C62 32 74 36 74 50L77 98C77 106 72 109 66 109L22 109C16 109 11 106 11 98Z", "w"], ["M12 74L3 78L3 100L11 103ZM76 74L85 78L85 100L77 103Z", "k"],
      ["M14 50C14 36 26 32 44 32C62 32 74 36 74 50L74 60C62 68 26 68 14 60Z", "k"], ["M44 60L44 72", "", 7], ["M39 68L49 68L49 78L39 78Z", "w", 3], ["M25 82L63 82L63 101L25 101Z", "w"], ["M25 88L63 88", "", 2.6]] },
    { id: "fish", from: "tub", w: 146, h: 66, parts: [
      ["M112 32L140 8L134 32L141 56Z", "w"], ["M6 34C18 12 44 6 66 8C88 10 104 22 116 32C104 44 88 55 66 56C42 58 18 52 6 34Z", "w"], ["M50 8L64 -2L82 11Z", "k"], ["M38 14C46 26 46 40 38 51", ""],
      ["M20 25L28 33M28 25L20 33", "", 3.6], ["M10 39L18 41", "", 3], ["M56 24C60 28 60 32 56 36M70 22C74 26 74 30 70 34M70 36C74 40 74 44 70 48M84 26C88 30 88 34 84 38", "", 2.6],
      ["M48 56L52 70L57 56ZM64 56L67 66L71 56ZM78 54L83 72L88 51Z", "w", 2.6], ["M100 4L100 14M95 9L105 9M12 4L12 12M8 8L16 8", "", 2.4]] }
  ];
})();
