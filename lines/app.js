/* The Line Board: front end logic.
   All storage goes through LineBoardData in data-adapter.js.
   Nothing in this file touches localStorage directly. */

const REPORT_TTL_MS = 90 * 60 * 1000; // reports fade after 90 minutes
const CASHTAG = "$Shakespearjr";
const PAYPAL_MERCHANT_ID = "8CJW2LF4GEW74";
const PAYPAL_BADGE_URL =
  "https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=" +
  PAYPAL_MERCHANT_ID +
  "&item_name=" +
  encodeURIComponent("Line Board Supporter Badge") +
  "&amount=1.00&currency_code=USD";
const PAYPAL_SPONSOR_URL =
  "https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=" +
  PAYPAL_MERCHANT_ID +
  "&item_name=" +
  encodeURIComponent("Line Board Sponsorship") +
  "&currency_code=USD";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* Board search: one box filters the live waits and the field
   notes by store name or town, as the visitor types. An empty
   query shows everything, exactly as before. */
let searchQuery = "";

function matchesSearch(item) {
  if (!searchQuery) return true;
  const haystack = (String(item.store || "") + " " + String(item.city || "")).toLowerCase();
  return haystack.includes(searchQuery);
}

function ageText(reportedAt) {
  const mins = Math.max(0, Math.round((Date.now() - reportedAt) / 60000));
  if (mins < 1) return "just now";
  if (mins === 1) return "1 minute ago";
  return mins + " minutes ago";
}

async function renderBoard() {
  const list = document.getElementById("board-list");
  const empty = document.getElementById("board-empty");
  const searchEmpty = document.getElementById("search-empty");
  const now = Date.now();
  const fresh = (await LineBoardData.listReports())
    .filter((r) => now - r.reportedAt < REPORT_TTL_MS)
    .sort((a, b) => a.minutes - b.minutes || b.reportedAt - a.reportedAt);
  const reports = fresh.filter(matchesSearch);

  list.innerHTML = "";
  empty.hidden = fresh.length > 0 || searchQuery.length > 0;
  if (searchQuery && fresh.length > 0 && reports.length === 0) {
    searchEmpty.textContent =
      "No reports for that store or town yet. Be the first to report the line you are in.";
    searchEmpty.hidden = false;
  } else if (searchQuery && fresh.length === 0) {
    searchEmpty.textContent =
      "No live reports right now, and nothing matches that search yet. Be the first to report the line you are in.";
    searchEmpty.hidden = false;
  } else {
    searchEmpty.hidden = true;
  }
  for (const r of reports) {
    const row = document.createElement("div");
    row.className = "report-row";
    row.innerHTML =
      '<div><div class="report-main">' +
      escapeHtml(r.store) + " &middot; " + escapeHtml(r.city) +
      '</div><div class="report-age">' +
      escapeHtml(r.kind) + " line &middot; reported " + ageText(r.reportedAt) +
      "</div></div>" +
      '<div class="report-wait">' + Number(r.minutes) + " min</div>";
    list.appendChild(row);
  }
}

async function renderFieldNotes() {
  const list = document.getElementById("field-notes-list");
  const empty = document.getElementById("field-notes-empty");
  const allNotes = await LineBoardData.listFieldNotes();
  const notes = allNotes.filter(matchesSearch);
  list.innerHTML = "";
  empty.hidden = notes.length > 0;
  empty.textContent =
    allNotes.length > 0 && notes.length === 0
      ? "No field notes match your search."
      : "No field notes right now.";
  for (const n of notes) {
    const row = document.createElement("div");
    row.className = "report-row";
    let html =
      '<div><div class="report-main">' +
      escapeHtml(n.store) + " &middot; " + escapeHtml(n.city) +
      '</div><div class="report-age">' +
      "Field note &middot; " + ageText(n.notedAt) +
      "</div>";
    if (n.note) {
      html += '<div class="field-note-text">' + escapeHtml(n.note) + "</div>";
    }
    html += "</div>";
    if (n.minutes !== null && n.minutes !== undefined) {
      html += '<div class="report-wait">' + Number(n.minutes) + " min</div>";
    }
    row.innerHTML = html;
    list.appendChild(row);
  }
}

async function renderSupporters() {
  const wall = document.getElementById("supporter-wall");
  const empty = document.getElementById("supporter-empty");
  const claims = await LineBoardData.listBadgeClaims();
  wall.innerHTML = "";
  empty.style.display = claims.length ? "none" : "";
  for (const c of claims) {
    const li = document.createElement("li");
    li.textContent = c.name + " (Supporter)";
    wall.appendChild(li);
  }
}

async function renderSponsors() {
  const listEl = document.getElementById("sponsor-list");
  const empty = document.getElementById("sponsor-empty");
  const sponsors = await LineBoardData.listSponsors();
  listEl.innerHTML = "";
  empty.style.display = sponsors.length ? "none" : "";
  for (const s of sponsors) {
    const li = document.createElement("li");
    if (s.url) {
      li.innerHTML =
        '<a href="' + escapeHtml(s.url) + '" rel="noopener">' +
        escapeHtml(s.name) + "</a> (" + escapeHtml(s.tier) + ")";
    } else {
      li.textContent = s.name + " (" + s.tier + ")";
    }
    listEl.appendChild(li);
  }
}

/* Route picker shared by the badge and sponsor forms. */
function wireRoute(prefix, state, paypalDetail) {
  const cashBtn = document.getElementById(prefix + "-route-cashapp");
  const payBtn = document.getElementById(prefix + "-route-paypal");
  const detail = document.getElementById(prefix + "-route-detail");
  function pick(route) {
    state.route = route;
    cashBtn.classList.toggle("selected", route === "Cash App");
    payBtn.classList.toggle("selected", route === "PayPal");
    detail.textContent =
      route === "Cash App"
        ? "Send to Cash App cashtag " + CASHTAG + " after we confirm your claim."
        : paypalDetail;
  }
  cashBtn.addEventListener("click", () => pick("Cash App"));
  payBtn.addEventListener("click", () => pick("PayPal"));
}

document.addEventListener("DOMContentLoaded", () => {
  renderBoard();
  renderFieldNotes();
  renderSupporters();
  renderSponsors();
  setInterval(renderBoard, 60000);
  setInterval(renderFieldNotes, 60000);

  const searchInput = document.getElementById("board-search");
  const searchClear = document.getElementById("board-search-clear");
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    searchClear.hidden = searchQuery.length === 0;
    renderBoard();
    renderFieldNotes();
  });
  searchClear.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    searchClear.hidden = true;
    renderBoard();
    renderFieldNotes();
    searchInput.focus();
  });

  document.getElementById("report-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const report = {
      store: document.getElementById("report-store").value.trim(),
      city: document.getElementById("report-city").value.trim(),
      minutes: Number(document.getElementById("report-minutes").value),
      kind: document.getElementById("report-kind").value,
    };
    if (!report.store || !report.city || Number.isNaN(report.minutes)) return;
    await LineBoardData.addReport(report);
    e.target.reset();
    document.getElementById("report-msg").textContent =
      "Posted. Your report is on the board and fades after 90 minutes.";
    renderBoard();
  });

  const badgeState = { route: null };
  wireRoute("badge", badgeState, "After you claim, a button here takes you straight to PayPal to send your dollar.");
  document.getElementById("badge-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("badge-msg");
    if (!badgeState.route) {
      msg.textContent = "Pick Cash App or PayPal first, then claim.";
      return;
    }
    await LineBoardData.addBadgeClaim({
      name: document.getElementById("badge-name").value.trim(),
      contact: document.getElementById("badge-contact").value.trim(),
      route: badgeState.route,
    });
    e.target.reset();
    if (badgeState.route === "Cash App") {
      msg.textContent =
        "Claim recorded. Send your dollar to " + CASHTAG + " on Cash App and we will match it to your badge name.";
    } else {
      msg.innerHTML =
        "Claim recorded. Now send your dollar on PayPal: " +
        '<a class="btn primary" href="' + PAYPAL_BADGE_URL + '" target="_blank" rel="noopener">Send $1 with PayPal</a>' +
        " We match the payment to your badge name.";
    }
    renderSupporters();
  });

  const sponsorState = { route: null, tier: null };
  wireRoute("sponsor", sponsorState, "After you send, a button here takes you straight to PayPal. Enter the tier price we confirm with you.");
  document.querySelectorAll(".tier").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tier").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      sponsorState.tier = btn.dataset.tier;
      document.getElementById("sponsor-tier-name").textContent = sponsorState.tier;
      document.getElementById("sponsor-form").hidden = false;
    });
  });
  document.getElementById("sponsor-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("sponsor-msg");
    if (!sponsorState.tier) {
      msg.textContent = "Pick a tier above first.";
      return;
    }
    if (!sponsorState.route) {
      msg.textContent = "Pick Cash App or PayPal first, then send.";
      return;
    }
    await LineBoardData.addSponsorInquiry({
      tier: sponsorState.tier,
      org: document.getElementById("sponsor-org").value.trim(),
      name: document.getElementById("sponsor-name").value.trim(),
      contact: document.getElementById("sponsor-contact").value.trim(),
      route: sponsorState.route,
    });
    e.target.reset();
    if (sponsorState.route === "PayPal") {
      msg.innerHTML =
        "Inquiry sent for " + escapeHtml(sponsorState.tier) + ". We confirm your tier price with you first, and when you are ready you pay straight through PayPal: " +
        '<a class="btn primary" href="' + PAYPAL_SPONSOR_URL + '" target="_blank" rel="noopener">Pay with PayPal</a>';
    } else {
      msg.textContent =
        "Inquiry sent for " + sponsorState.tier + ". We follow up with payment details; nothing is charged on this page.";
    }
  });
});
