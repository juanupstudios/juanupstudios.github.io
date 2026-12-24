/* =====================================================================
   SOCIAL LINKS: the only file you need to edit when an account goes live.
   Paste the full link between the quotes. Leave "" if it isn't live yet:
   its logo is faded on the home page ("still building")
   and hidden everywhere else.
   ===================================================================== */
window.SOCIALS = {
  studio:  { facebook: "https://www.facebook.com/profile.php?id=61596729181190", instagram: "", tiktok: "" },
  mamarun: {
    facebook:  "https://www.facebook.com/profile.php?id=61596892284168",
    instagram: "",
    tiktok:    "",
    play:      ""    /* Google Play link. Paste it on launch day: the "Follow" buttons become "Get it on Google Play" */
  },
  sundial: {
    facebook:  "https://www.facebook.com/profile.php?id=61597420680440",
    instagram: "",
    tiktok:    "",
    testForm:  "",   /* Google Form link for the tester call. Main button becomes "Help us test it" */
    play:      ""    /* Google Play link. Main button becomes "Get it on Google Play" */
  }
};

/* Fills every link marked data-social="brand.network". Don't edit below. */
(function () {
  var S = window.SOCIALS || {};
  document.querySelectorAll("[data-social]").forEach(function (a) {
    var k = a.getAttribute("data-social").split("."), url = (S[k[0]] || {})[k[1]];
    if (url) { if (a.hasAttribute("data-building")) { a.removeAttribute("data-building"); a.removeAttribute("aria-disabled"); a.removeAttribute("tabindex"); a.setAttribute("aria-label", a.getAttribute("aria-label").split(":")[0]); } a.href = url; a.hidden = false; a.rel = "noopener"; a.target = "_blank"; }
    else if (a.hasAttribute("data-building")) {                       /* home page: shown faded, says it's still being built */
      a.addEventListener("click", function () { a.classList.add("tip"); clearTimeout(a.t); a.t = setTimeout(function () { a.classList.remove("tip"); }, 2200); });
    }
    else { a.hidden = true; }
  });
  /* The main button of each app page: Google Play first, then the tester form, then Facebook. */
  document.querySelectorAll("[data-main]").forEach(function (a) {
    var b = S[a.getAttribute("data-main")] || {};
    if (b.play) { a.href = b.play; a.textContent = "Get it on Google Play"; }
    else if (b.testForm) { a.href = b.testForm; a.textContent = "Help us test it"; }
  });
  /* data-soon="brand": shown only until that app has a Google Play link. */
  document.querySelectorAll("[data-soon]").forEach(function (n) {
    n.hidden = !!(S[n.getAttribute("data-soon")] || {}).play;
  });
  document.querySelectorAll("[data-social-group]").forEach(function (g) {
    var any = Array.prototype.some.call(g.querySelectorAll("[data-social]"), function (a) { return !a.hidden; });
    g.hidden = !any;
  });
})();
