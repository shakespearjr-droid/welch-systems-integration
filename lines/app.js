/* The Line Board: front end logic.
   All storage goes through LineBoardData in data-adapter.js.
   Nothing in this file touches localStorage directly. */

const REPORT_TTL_MS = 90 * 60 * 1000; // reports fade after 90 minutes
const CASHTAG = "$Shakespearjr";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
  const now = Date.now();
  const reports = (await LineBoardData.listReports())
    .filter((r) => now - r.reportedAt < REPORT_TTL_MS)
    .sort((a, b) => a.minutes - b.minutes || b.reportedAt - a.reportedAt);

  list.innerHTML = "";
  empty.hidden = reports.length > 0;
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
function wireRoute(prefix, state) {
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
        : "We will send you the PayPal details in our follow up.";
  }
  cashBtn.addEventListener("click", () => pick("Cash App"));
  payBtn.addEventListener("click", () => pick("PayPal"));
}

document.addEventListener("DOMContentLoaded", () => {
  renderBoard();
  renderSupporters();
  renderSponsors();
  setInterval(renderBoard, 60000);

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
  wireRoute("badge", badgeState);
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
    msg.textContent =
      badgeState.route === "Cash App"
        ? "Claim recorded. Send your dollar to " + CASHTAG + " on Cash App and we will match it to your badge name."
        : "Claim recorded. We will follow up with the PayPal details to finish your badge.";
    renderSupporters();
  });

  const sponsorState = { route: null, tier: null };
  wireRoute("sponsor", sponsorState);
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
    msg.textContent =
      "Inquiry sent for " + sponsorState.tier + ". We follow up with payment details; nothing is charged on this page.";
  });
});
