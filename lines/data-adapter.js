/* ============================================================
   DATA ADAPTER: the one place the Line Board talks to storage.
   ------------------------------------------------------------
   STANDALONE DEMO MODE: right now every read and write below
   uses this browser's localStorage. That means reports, badge
   claims, and sponsor inquiries are visible ONLY on the device
   that made them. Nothing is shared between visitors yet.

   TO GO FULLY LIVE: replace the bodies of these functions with
   fetch() calls to a real shared backend (same function names
   and shapes), and nothing else in app.js needs to change.

   Data shapes:
     WaitReport    { id, store, city, minutes, kind, reportedAt }
     BadgeClaim    { id, name, contact, route, claimedAt }
     SponsorInquiry{ id, tier, org, name, contact, route, sentAt }
     Sponsor       { name, tier, url }   (live sponsors, curated)
   ============================================================ */

const LineBoardData = (() => {
  const KEYS = {
    reports: "lineboard.reports.v1",
    badges: "lineboard.badges.v1",
    inquiries: "lineboard.inquiries.v1",
    sponsors: "lineboard.sponsors.v1",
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

  async function listReports() {
    return read(KEYS.reports);
  }

  async function addReport(report) {
    const reports = read(KEYS.reports);
    const saved = Object.assign({ id: newId(), reportedAt: Date.now() }, report);
    reports.push(saved);
    write(KEYS.reports, reports);
    return saved;
  }

  async function listBadgeClaims() {
    return read(KEYS.badges);
  }

  async function addBadgeClaim(claim) {
    const claims = read(KEYS.badges);
    const saved = Object.assign({ id: newId(), claimedAt: Date.now() }, claim);
    claims.push(saved);
    write(KEYS.badges, claims);
    return saved;
  }

  async function addSponsorInquiry(inquiry) {
    const list = read(KEYS.inquiries);
    const saved = Object.assign({ id: newId(), sentAt: Date.now() }, inquiry);
    list.push(saved);
    write(KEYS.inquiries, list);
    return saved;
  }

  async function listSponsors() {
    return read(KEYS.sponsors);
  }

  return {
    listReports,
    addReport,
    listBadgeClaims,
    addBadgeClaim,
    addSponsorInquiry,
    listSponsors,
  };
})();
