/* =====================================================================
   PowerStudio Dialog A11y — makes existing modals/drawers accessible
   Part of the PowerStudio compliance kit.

   Add data-ps-dialog (and ideally aria-labelledby) to any modal, drawer or
   lightbox container. The script watches it and, whenever it opens
   (aria-hidden="false", or class "open"/"show"/"active"):
     - gives it role="dialog" + aria-modal="true"
     - makes the rest of the page inert (no tabbing or clicking behind it)
     - moves focus inside (to [data-ps-autofocus], the close button, or the first control)
     - keeps Tab cycling inside, and closes on Escape via its close button
   When it closes, it restores the page and returns focus to whatever opened it.
   While closed, the dialog itself is inert, so nothing inside it can be focused.
   ===================================================================== */
(function () {
  "use strict";
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), iframe, video[controls]';
  var stack = [];

  function isOpen(el) {
    if (el.dataset.psMode === "hidden") return !el.hidden;
    if (el.getAttribute("aria-hidden") === "false") return true;
    if (el.getAttribute("aria-hidden") === "true") return false;
    return /\b(open|show|active|is-open)\b/.test(el.className) && !el.hidden;
  }
  function visible(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
  function focusables(el) { return Array.prototype.filter.call(el.querySelectorAll(FOCUSABLE), visible); }

  function siblingsToInert(dlg) {
    var out = [];
    var node = dlg;
    while (node && node !== document.body) {
      var parent = node.parentElement;
      if (!parent) break;
      Array.prototype.forEach.call(parent.children, function (sib) {
        if (sib !== node && !sib.inert && sib.tagName !== "SCRIPT" && !sib.classList.contains("cc-banner") && sib.tagName !== "DIALOG") out.push(sib);
      });
      node = parent;
    }
    return out;
  }

  function open(dlg) {
    if (dlg._psOpen) return;
    dlg._psOpen = true;
    dlg.inert = false;
    if (!dlg.getAttribute("role")) dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-modal", "true");
    if (!dlg.hasAttribute("aria-labelledby") && !dlg.hasAttribute("aria-label")) {
      var h = dlg.querySelector("h1, h2, h3");
      if (h) { if (!h.id) h.id = "ps-dlg-h-" + Math.random().toString(36).slice(2, 7); dlg.setAttribute("aria-labelledby", h.id); }
    }
    var state = { dlg: dlg, returnTo: document.activeElement, inerted: siblingsToInert(dlg) };
    state.inerted.forEach(function (el) { el.inert = true; });
    stack.push(state);
    setTimeout(function () {
      var target = dlg.querySelector("[data-ps-autofocus]") || dlg.querySelector('[class*="close"], [aria-label^="Close"]') || focusables(dlg)[0];
      if (target) target.focus({ preventScroll: true });
      else { dlg.setAttribute("tabindex", "-1"); dlg.focus({ preventScroll: true }); }
    }, 30);
  }

  function close(dlg) {
    if (!dlg._psOpen) return;
    dlg._psOpen = false;
    dlg.inert = true;
    var i = -1;
    stack.forEach(function (s, k) { if (s.dlg === dlg) i = k; });
    if (i === -1) return;
    var state = stack.splice(i, 1)[0];
    state.inerted.forEach(function (el) { el.inert = false; });
    // keep the page inert if another dialog is still open underneath
    stack.forEach(function (s) { s.inerted.forEach(function (el) { el.inert = true; }); });
    var back = state.returnTo;
    if (back && document.contains(back) && !back.closest("[inert]")) back.focus({ preventScroll: true });
  }

  function sync(dlg) { if (isOpen(dlg)) open(dlg); else close(dlg); }

  document.addEventListener("keydown", function (e) {
    var top = stack[stack.length - 1];
    if (!top) return;
    var dlg = top.dlg;
    if (e.key === "Escape") {
      var btn = dlg.querySelector('[class*="close"], [aria-label^="Close"]');
      if (btn) { e.preventDefault(); btn.click(); }
      return;
    }
    if (e.key !== "Tab") return;
    var f = focusables(dlg);
    if (!f.length) { e.preventDefault(); return; }
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !dlg.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !dlg.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
  });

  function init() {
    document.querySelectorAll("[data-ps-dialog]").forEach(function (dlg) {
      if (dlg.hasAttribute("hidden") && !dlg.hasAttribute("aria-hidden")) dlg.dataset.psMode = "hidden";
      if (!isOpen(dlg)) dlg.inert = true;
      new MutationObserver(function () { sync(dlg); }).observe(dlg, { attributes: true, attributeFilter: ["class", "aria-hidden", "hidden"] });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
