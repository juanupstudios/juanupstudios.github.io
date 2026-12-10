/* =====================================================================
   SOCIAL LINKS: the only file you need to edit when an account goes live.
   Paste the full link between the quotes. Leave "" if it isn't live yet:
   its button stays hidden everywhere on the site.
   ===================================================================== */
window.SOCIALS = {
  studio:  { facebook: "https://www.facebook.com/profile.php?id=61596729181190", instagram: "", tiktok: "" },
  mamarun: {
    facebook:  "https://www.facebook.com/profile.php?id=61596892284168",
    instagram: "",
    tiktok:    ""
  },
  sundial: {
    facebook:  "https://www.facebook.com/profile.php?id=61597420680440",
    instagram: "",
    tiktok:    "",
    testForm:  "",   /* Google Form link for the Sundial Launcher closed test */
    play:      ""    /* Google Play link, once Sundial Launcher is live */
  }
};

/* Fills every link marked data-social="brand.network". Don't edit below. */
(function () {
  var S = window.SOCIALS || {};
  document.querySelectorAll("[data-social]").forEach(function (a) {
    var k = a.getAttribute("data-social").split("."), url = (S[k[0]] || {})[k[1]];
    if (url) { a.href = url; a.hidden = false; a.rel = "noopener"; a.target = "_blank"; }
    else { a.hidden = true; }
  });
  document.querySelectorAll("[data-social-group]").forEach(function (g) {
    var any = Array.prototype.some.call(g.querySelectorAll("[data-social]"), function (a) { return !a.hidden; });
    g.hidden = !any;
  });
})();
