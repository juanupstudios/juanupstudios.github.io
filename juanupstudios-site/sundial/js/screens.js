/* =====================================================================
   SCREENSHOTS. Nothing shows on the page while ready is false.
   1. Put the pictures in sundial/assets/screens/ with these names
      (portrait phone screenshots, .webp or .png).
   2. Change ready to true.
   ===================================================================== */
window.SUNDIAL_SCREENS = {
  ready: false,
  steps: {
    day:   { src: "assets/screens/day.webp",   alt: "Sundial home screen showing today’s plans" },
    focus: { src: "assets/screens/focus.webp", alt: "Sundial during a focus block, with chosen apps out of sight" },
    rest:  { src: "assets/screens/rest.webp",  alt: "Sundial during Rest" }
  },
  /* Optional: one picture for each face. Leave the list empty to skip it. Example:
     { name: "Dial", src: "assets/screens/face-dial.webp" } */
  faces: []
};
