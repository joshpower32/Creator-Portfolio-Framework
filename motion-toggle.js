/* =====================================================================
   PowerStudio Motion Toggle — WCAG 2.2.2 (Pause, Stop, Hide)
   Part of the PowerStudio compliance kit.

   Any element with [data-motion-toggle] becomes a Pause/Play button for
   all continuous motion on the page (marquees, 3D scenes, auto-rotating
   slideshows). It sets html.ps-motion-paused, which:
     - CSS uses to pause animations (see consent.css)
     - scripts check with PSMotion.paused() before drawing a frame or advancing a slide
   The choice is remembered for the visit, and motion starts paused when
   the visitor's device asks for reduced motion.
   ===================================================================== */
(function () {
  "use strict";
  var KEY = "ps-motion-paused";
  var root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stored = null;
  try { stored = window.sessionStorage.getItem(KEY); } catch (_) {}
  var paused = stored === null ? reduced : stored === "1";

  function apply() {
    root.classList.toggle("ps-motion-paused", paused);
    document.querySelectorAll("[data-motion-toggle]").forEach(function (b) {
      var label = b.querySelector("[data-motion-label]") || b;
      label.textContent = paused ? "Play motion" : "Pause motion";
      var icon = b.querySelector("[data-motion-icon]");
      if (icon) icon.textContent = paused ? "▶" : "❚❚";
    });
    document.dispatchEvent(new CustomEvent("ps:motion", { detail: { paused: paused } }));
  }
  function toggle() {
    paused = !paused;
    try { window.sessionStorage.setItem(KEY, paused ? "1" : "0"); } catch (_) {}
    apply();
  }
  window.PSMotion = { paused: function () { return paused; }, toggle: toggle };
  function init() {
    document.querySelectorAll("[data-motion-toggle]").forEach(function (b) { b.addEventListener("click", toggle); });
    apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
