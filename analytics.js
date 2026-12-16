/* Private aggregate analytics beacon for varunrav-dev.github.io.
   Sends only: page path and referring domain. No cookies, no identifiers,
   no local storage. Honors Do Not Track. Data goes only to Varun's own
   Cloudflare endpoint; nothing is shared with any analytics vendor. */
(function () {
  "use strict";
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
  var ENDPOINT = "https://varunrav-portfolio-stats.varunrav.workers.dev/p";
  var payload = JSON.stringify({
    p: location.pathname,
    r: document.referrer || ""
  });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: "application/json" }))) return;
  } catch (e) { /* fall through to fetch */ }
  try {
    fetch(ENDPOINT, { method: "POST", body: payload, keepalive: true, mode: "cors", credentials: "omit",
      headers: { "content-type": "application/json" } }).catch(function () {});
  } catch (e) { /* analytics must never break the page */ }
})();
