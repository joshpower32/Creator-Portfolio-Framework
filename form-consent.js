/* =====================================================================
   PowerStudio Form Consent — privacy consent on every form
   Part of the PowerStudio compliance kit (Frameworks/_compliance-kit).

   - Adds a required, unticked privacy-consent checkbox (and an optional,
     unticked marketing opt-in if the form asks for one) before each form's
     submit button. Opt a form out with data-no-consent.
   - Stops the submission until consent is given, with an accessible error.
     Runs in the capture phase, so it fires before the site's own handler.
   - Records consent: call PSFormConsent.stamp(fd) when building the data you
     send (e.g. to Web3Forms). It adds "Privacy consent" and "Marketing emails"
     with an ISO timestamp, which is your record of consent (PIPEDA / CASL).

   Per-form options (data attributes on <form>):
     data-consent-purpose="respond to my booking request"
     data-consent-marketing   → also show the optional marketing checkbox
   ===================================================================== */
(function () {
  "use strict";
  var cfg = window.PS_CONSENT || {};
  var biz = cfg.businessName || "we";
  var privacyUrl = cfg.privacyUrl || "privacy.html";
  var lastForm = null;
  var n = 0;

  function build(form) {
    if (form.hasAttribute("data-no-consent") || form.querySelector(".ps-consent")) return;
    n += 1;
    var id = "ps-consent-" + n;
    var purpose = form.getAttribute("data-consent-purpose") || "respond to my request";
    var fs = document.createElement("fieldset");
    fs.className = "ps-consent";
    var html =
      '<legend class="ps-consent-legend">Privacy</legend>' +
      '<div class="ps-check">' +
      '<input type="checkbox" id="' + id + '" name="privacy_consent" value="yes" required aria-describedby="' + id + '-err">' +
      '<label for="' + id + '">I agree that ' + esc(biz) + " may use these details to " + esc(purpose) +
      ', as described in the <a href="' + privacyUrl + '">Privacy Policy</a>. <span class="ps-req" aria-hidden="true">*</span><span class="ps-sr"> (required)</span></label>' +
      "</div>" +
      '<p class="ps-err" id="' + id + '-err" hidden></p>';
    if (form.hasAttribute("data-consent-marketing")) {
      html +=
        '<div class="ps-check">' +
        '<input type="checkbox" id="' + id + '-mkt" name="marketing_consent" value="yes">' +
        '<label for="' + id + '-mkt">Send me occasional news and offers by email <span class="ps-opt">(optional, unsubscribe any time)</span>.</label>' +
        "</div>";
    }
    fs.innerHTML = html;
    var submit = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
    // Insert before the submit button's row so it reads in order
    var anchor = submit;
    while (anchor && anchor.parentElement !== form && anchor.parentElement && form.contains(anchor.parentElement) &&
           anchor.parentElement.children.length === 1) {
      anchor = anchor.parentElement;
    }
    if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(fs, anchor);
    else form.appendChild(fs);

    var box = fs.querySelector('input[name="privacy_consent"]');
    box.addEventListener("change", function () { if (box.checked) setErr(fs, ""); });
    // Browser validation (forms without novalidate) blocks submit before our handler runs:
    // show the same visible message when that happens.
    box.addEventListener("invalid", function () { setErr(fs, "Please tick the box to agree to the Privacy Policy so we can respond."); });
  }

  function setErr(fs, msg) {
    var box = fs.querySelector('input[name="privacy_consent"]');
    var err = fs.querySelector(".ps-err");
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) box.setAttribute("aria-invalid", "true"); else box.removeAttribute("aria-invalid");
  }

  // Capture phase: runs before the site's own submit handler
  document.addEventListener("submit", function (e) {
    var form = e.target;
    var fs = form.querySelector && form.querySelector(".ps-consent");
    if (!fs) return;
    lastForm = form;
    var box = fs.querySelector('input[name="privacy_consent"]');
    if (!box.checked) {
      e.preventDefault();
      e.stopImmediatePropagation();
      setErr(fs, "Please tick the box to agree to the Privacy Policy so we can respond.");
      box.focus();
    }
  }, true);

  // Reset clears the error too
  document.addEventListener("reset", function (e) {
    var fs = e.target.querySelector && e.target.querySelector(".ps-consent");
    if (fs) setErr(fs, "");
  }, true);

  function stamp(fd, form) {
    var f = form || lastForm;
    var when = new Date().toISOString();
    var box = f && f.querySelector('input[name="privacy_consent"]');
    var mkt = f && f.querySelector('input[name="marketing_consent"]');
    var add = function (k, v) {
      if (fd && typeof fd.set === "function") fd.set(k, v);
      else if (fd && typeof fd.append === "function") fd.append(k, v);
      else if (fd) fd[k] = v;
    };
    // Raw checkbox values are replaced with readable, timestamped ones
    if (fd && typeof fd.delete === "function") { fd.delete("privacy_consent"); fd.delete("marketing_consent"); }
    add("Privacy consent", box && box.checked ? "Yes (" + when + ")" : "No");
    if (mkt) add("Marketing emails", mkt.checked ? "Yes, opted in (" + when + ")" : "No");
    return fd;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function init() { document.querySelectorAll("form").forEach(build); }
  window.PSFormConsent = { stamp: stamp, init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
