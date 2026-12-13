/* =====================================================================
   PowerStudio Consent — cookie consent + gated embeds
   Part of the PowerStudio compliance kit. Generated into each site; edit
   the kit, not the copy (Frameworks/_compliance-kit).

   - Opt-in: nothing non-essential loads until the visitor agrees.
   - "Accept all" and "Reject non-essential" get equal weight.
   - Preferences live in a native <dialog> (focus is trapped, Esc closes).
   - Embeds wait behind a placeholder:
       <div class="cc-embed" data-consent="functional"
            data-embed-src="https://…" data-embed-title="Map to …"></div>
   - Any element with [data-cc-open] reopens the preferences.
   - Choice is stored in localStorage (strictly necessary storage).
   ===================================================================== */
(function () {
  "use strict";

  var STORE_KEY = "ps-consent-v1";
  var cfg = window.PS_CONSENT || {};
  var CATS = cfg.categories || {
    functional: {
      label: "Functional",
      desc: "Maps and other embedded content from third parties (for example Google Maps). These services may set their own cookies.",
    },
  };
  var policyUrl = cfg.policyUrl || "cookies.html";

  function read() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }
  function write(state) {
    state.ts = new Date().toISOString();
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (_) { /* private mode: keep for this page only */ }
    current = state;
  }
  var current = read();

  function allowed(cat) {
    return !!(current && current[cat]);
  }

  // ---------- Gated embeds ----------
  function loadEmbed(el) {
    if (el.dataset.loaded) return;
    var iframe = document.createElement("iframe");
    iframe.src = el.dataset.embedSrc;
    iframe.title = el.dataset.embedTitle || "Embedded content";
    iframe.loading = "lazy";
    iframe.referrerPolicy = "no-referrer-when-downgrade";
    iframe.setAttribute("allowfullscreen", "");
    el.innerHTML = "";
    el.appendChild(iframe);
    el.dataset.loaded = "1";
    el.classList.add("cc-embed--loaded");
  }

  function renderPlaceholder(el) {
    if (el.dataset.loaded) return;
    var cat = el.dataset.consent || "functional";
    var name = (CATS[cat] && CATS[cat].label) || cat;
    var what = el.dataset.embedName || "this content";
    var id = "cc-ph-" + Math.random().toString(36).slice(2, 8);
    el.innerHTML =
      '<div class="cc-ph" role="group" aria-labelledby="' + id + '">' +
      '<p class="cc-ph-title" id="' + id + '">' + escapeHtml(el.dataset.embedTitle || "Embedded content") + "</p>" +
      '<p class="cc-ph-text">To show ' + escapeHtml(what) + ", we need to load it from a third party, which may set cookies. " +
      'See our <a href="' + policyUrl + '">cookie policy</a>.</p>' +
      '<div class="cc-ph-actions">' +
      '<button type="button" class="cc-btn cc-btn-primary" data-cc-load>Load ' + escapeHtml(what) + "</button>" +
      '<button type="button" class="cc-btn cc-btn-ghost" data-cc-allow="' + cat + '">Always allow ' + escapeHtml(name.toLowerCase()) + "</button>" +
      (el.dataset.fallbackHref
        ? '<a class="cc-link" href="' + el.dataset.fallbackHref + '" target="_blank" rel="noopener">' + escapeHtml(el.dataset.fallbackText || "Open in a new tab") + '<span class="cc-sr"> (opens in a new tab)</span></a>'
        : "") +
      "</div></div>";
    el.querySelector("[data-cc-load]").addEventListener("click", function () {
      loadEmbed(el);
      var f = el.querySelector("iframe");
      if (f) f.focus();
    });
    el.querySelector("[data-cc-allow]").addEventListener("click", function () {
      var s = Object.assign({}, current || {});
      s[cat] = true;
      write(s);
      apply();
      hideBanner();
    });
  }

  function apply() {
    document.querySelectorAll(".cc-embed").forEach(function (el) {
      var cat = el.dataset.consent || "functional";
      if (allowed(cat)) loadEmbed(el);
      else renderPlaceholder(el);
    });
    document.dispatchEvent(new CustomEvent("ps:consent", { detail: current }));
  }

  // ---------- Banner ----------
  var banner, dialog;

  function buildBanner() {
    banner = document.createElement("section");
    banner.className = "cc-banner";
    banner.setAttribute("aria-labelledby", "cc-title");
    banner.innerHTML =
      '<div class="cc-inner">' +
      '<div class="cc-copy">' +
      '<h2 class="cc-title" id="cc-title">Your privacy</h2>' +
      "<p>We use only essential storage by default. With your OK, we'll also load extras like maps from third parties, which may set cookies. " +
      'You can change this any time. <a href="' + policyUrl + '">Cookie policy</a></p>' +
      "</div>" +
      '<div class="cc-actions">' +
      '<button type="button" class="cc-btn cc-btn-primary" data-cc="accept">Accept all</button>' +
      '<button type="button" class="cc-btn cc-btn-primary" data-cc="reject">Reject non-essential</button>' +
      '<button type="button" class="cc-btn cc-btn-ghost" data-cc="customize">Customize</button>' +
      "</div></div>";
    // Early in the tab order (right after the skip link) so keyboard users reach it first.
    var skip = document.querySelector(".skip-link");
    document.body.insertBefore(banner, skip ? skip.nextSibling : document.body.firstChild);
    banner.querySelector('[data-cc="accept"]').addEventListener("click", function () { decide(true); });
    banner.querySelector('[data-cc="reject"]').addEventListener("click", function () { decide(false); });
    banner.querySelector('[data-cc="customize"]').addEventListener("click", openPrefs);
  }

  function decide(all) {
    var s = {};
    Object.keys(CATS).forEach(function (k) { s[k] = all; });
    write(s);
    apply();
    hideBanner();
  }

  function hideBanner() {
    if (!banner) return;
    var hadFocus = banner.contains(document.activeElement);
    banner.remove();
    banner = null;
    if (hadFocus) focusMain();
  }

  function focusMain() {
    var main = document.querySelector("main") || document.body;
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });
  }

  // ---------- Preferences dialog ----------
  function buildDialog() {
    dialog = document.createElement("dialog");
    dialog.className = "cc-dialog";
    dialog.setAttribute("aria-labelledby", "cc-dlg-title");
    var rows =
      '<div class="cc-row">' +
      '<div><p class="cc-row-title" id="cc-nec-l">Strictly necessary</p>' +
      '<p class="cc-row-desc" id="cc-nec-d">Remembers your privacy choice. The site cannot work properly without it.</p></div>' +
      '<span class="cc-always">Always on</span></div>';
    Object.keys(CATS).forEach(function (k) {
      rows +=
        '<div class="cc-row">' +
        '<div><label class="cc-row-title" for="cc-cat-' + k + '">' + escapeHtml(CATS[k].label) + "</label>" +
        '<p class="cc-row-desc" id="cc-cat-' + k + '-d">' + escapeHtml(CATS[k].desc) + "</p></div>" +
        '<input type="checkbox" class="cc-switch" id="cc-cat-' + k + '" name="' + k + '" aria-describedby="cc-cat-' + k + '-d">' +
        "</div>";
    });
    dialog.innerHTML =
      '<form method="dialog" class="cc-dlg-form">' +
      '<div class="cc-dlg-head"><h2 class="cc-title" id="cc-dlg-title">Privacy preferences</h2>' +
      '<button type="button" class="cc-close" data-cc-close aria-label="Close preferences">&times;</button></div>' +
      '<p class="cc-dlg-intro">Choose which optional features we may use. Read more in our <a href="' + policyUrl + '">cookie policy</a>.</p>' +
      rows +
      '<div class="cc-dlg-actions">' +
      '<button type="button" class="cc-btn cc-btn-ghost" data-cc-reject>Reject non-essential</button>' +
      '<button type="button" class="cc-btn cc-btn-ghost" data-cc-acceptall>Accept all</button>' +
      '<button type="submit" class="cc-btn cc-btn-primary" value="save">Save choices</button>' +
      "</div></form>";
    document.body.appendChild(dialog);

    dialog.querySelector("[data-cc-close]").addEventListener("click", function () { dialog.close(); });
    dialog.querySelector("[data-cc-reject]").addEventListener("click", function () { decide(false); dialog.close(); });
    dialog.querySelector("[data-cc-acceptall]").addEventListener("click", function () { decide(true); dialog.close(); });
    dialog.querySelector("form").addEventListener("submit", function () {
      var s = {};
      Object.keys(CATS).forEach(function (k) {
        s[k] = dialog.querySelector("#cc-cat-" + k).checked;
      });
      write(s);
      apply();
      hideBanner();
    });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  }

  var lastFocus = null;
  function openPrefs() {
    if (!dialog) buildDialog();
    Object.keys(CATS).forEach(function (k) {
      dialog.querySelector("#cc-cat-" + k).checked = allowed(k);
    });
    lastFocus = document.activeElement;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.addEventListener("close", function onClose() {
      dialog.removeEventListener("close", onClose);
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
      else focusMain();
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------- Init ----------
  function init() {
    // Nothing optional to consent to (no maps, embeds or analytics): no banner and no
    // "Cookie settings" control, since a choice that changes nothing would mislead visitors.
    if (!Object.keys(CATS).length) {
      document.querySelectorAll("[data-cc-open]").forEach(function (b) {
        var li = b.closest("li");
        (li || b).hidden = true;
      });
      return;
    }
    document.querySelectorAll("[data-cc-open]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); openPrefs(); });
    });
    apply();
    if (!current) buildBanner();
  }

  window.PSConsent = { open: openPrefs, allowed: allowed, get state() { return current; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
