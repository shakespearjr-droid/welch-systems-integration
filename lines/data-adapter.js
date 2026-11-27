/* ============================================================
   DATA ADAPTER: the one place the Line Board talks to storage.
   ------------------------------------------------------------
   SHARED MODE: reads and writes go to the Line Board backend
   named by BACKEND_URL below, so every visitor sees the same
   board. If the backend cannot be reached, times out, or
   answers with an error, every function falls back to this
   browser's localStorage, exactly the way the first version
   behaved, so the board never goes blank. Reports saved during
   a fallback stay on this device only, the same limit the
   first version always had.

   TO POINT THE BOARD AT THE HOSTED BACKEND: change the one
   BACKEND_URL line below to the backend's public address and
   re-upload this file. Nothing else changes. To turn shared
   mode off, set BACKEND_URL to "" and the board runs fully
   local again.

   Reporter token: the browser invents one random token and
   keeps it in its own storage. It is sent with each post so
   the backend can count roughly how many different people
   are reporting, in aggregate only. The backend stores a one
   way hash of it, never the token, and no account, name, or
   personal data is attached to it.

   Data shapes (unchanged from the local only version):
     WaitReport    { id, store, city, minutes, kind, reportedAt }
     BadgeClaim    { id, name, contact, route, claimedAt }
     SponsorInquiry{ id, tier, org, name, contact, route, sentAt }
     Sponsor       { name, tier, url }   (live sponsors, curated)
     FieldNote     { id, store, city, minutes, note, notedAt }
                   (added by William's team through the locked
                   backend endpoint; the board only reads them)
   ============================================================ */

const LineBoardData = (() => {
  /* The one configuration line for the shared backend. */
  const BACKEND_URL = "https://line-board.welchsystems.workers.dev";
  const FETCH_TIMEOUT_MS = 4000;

  const KEYS = {
    reports: "lineboard.reports.v1",
    badges: "lineboard.badges.v1",
    inquiries: "lineboard.inquiries.v1",
    sponsors: "lineboard.sponsors.v1",
    reporter: "lineboard.reporter.v1",
  };

  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage full or blocked; the board still renders */
    }
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function reporterToken() {
    try {
      let token = localStorage.getItem(KEYS.reporter);
      if (!token) {
        token =
          "r-" +
          Date.now().toString(36) +
          "-" +
          Math.random().toString(36).slice(2) +
          Math.random().toString(36).slice(2);
        localStorage.setItem(KEYS.reporter, token);
      }
      return token;
    } catch (e) {
      return "r-anonymous";
    }
  }

  /* One fetch helper. Returns the parsed JSON body on a 2xx
     answer, and null on any failure: no backend configured,
     network down, timeout, bad status, or bad JSON. A null
     here is what triggers the localStorage fallback. */
  async function callBackend(pathName, options) {
    if (!BACKEND_URL) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(BACKEND_URL + pathName, {
        method: (options && options.method) || "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Reporter-Token": reporterToken(),
        },
        body: options && options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function listReports() {
    const remote = await callBackend("/reports");
    if (remote && Array.isArray(remote.reports)) return remote.reports;
    return read(KEYS.reports);
  }

  async function addReport(report) {
    const remote = await callBackend("/reports", { method: "POST", body: report });
    if (remote && remote.report) return remote.report;
    const reports = read(KEYS.reports);
    const saved = Object.assign({ id: newId(), reportedAt: Date.now() }, report);
    reports.push(saved);
    write(KEYS.reports, reports);
    return saved;
  }

  async function listBadgeClaims() {
    const remote = await callBackend("/badge-claims");
    if (remote && Array.isArray(remote.badgeClaims)) return remote.badgeClaims;
    return read(KEYS.badges);
  }

  async function addBadgeClaim(claim) {
    const remote = await callBackend("/badge-claims", { method: "POST", body: claim });
    if (remote && remote.badgeClaim) {
      /* The server returns the public shape (no contact). Merge
         the submitted fields back in so the shape this function
         has always returned stays complete for this device. */
      return Object.assign({}, claim, remote.badgeClaim);
    }
    const claims = read(KEYS.badges);
    const saved = Object.assign({ id: newId(), claimedAt: Date.now() }, claim);
    claims.push(saved);
    write(KEYS.badges, claims);
    return saved;
  }

  async function addSponsorInquiry(inquiry) {
    const remote = await callBackend("/sponsor-inquiries", { method: "POST", body: inquiry });
    if (remote && remote.sponsorInquiry) {
      return Object.assign({}, inquiry, remote.sponsorInquiry);
    }
    const list = read(KEYS.inquiries);
    const saved = Object.assign({ id: newId(), sentAt: Date.now() }, inquiry);
    list.push(saved);
    write(KEYS.inquiries, list);
    return saved;
  }

  async function listSponsors() {
    const remote = await callBackend("/sponsors");
    if (remote && Array.isArray(remote.sponsors)) return remote.sponsors;
    return read(KEYS.sponsors);
  }

  /* Field notes live only on the shared backend. There is no
     local copy: if the backend cannot be reached, the section
     simply shows as empty. */
  async function listFieldNotes() {
    const remote = await callBackend("/field-notes");
    if (remote && Array.isArray(remote.fieldNotes)) return remote.fieldNotes;
    return [];
  }

  return {
    listReports,
    addReport,
    listBadgeClaims,
    addBadgeClaim,
    addSponsorInquiry,
    listSponsors,
    listFieldNotes,
  };
})();
