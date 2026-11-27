# Line Board deployment package

A complete static site, ready to upload to GitHub Pages so the board answers
at welchsystemsintegration.com/lines.

Status: packaged only. NOT deployed, NOT pushed, NOT live. No repo has been
created, no DNS has been changed.

## What is in this folder

- `index.html`: the home page for Welch Systems Integration. It carries the
  business name and tagline, a short description of the work, the five
  service lanes (StoneLedger, the Counter Log, LeakLine, estate cleanout
  coordination, and Farewell Video), a section for The Line Board linking
  to /lines/, a short about section for the owner, and a contact section.
- `styles.css`: the home page stylesheet, linked from `index.html`. Plain
  CSS, system fonts, no external assets.
- `lines/`: the full Line Board, copied from the standalone package at
  ~/workspace/line-board-site/. Its asset references are relative
  (styles.css, data-adapter.js, app.js), so it works from the /lines/
  subpath with no path edits.
- `CNAME`: contains exactly `welchsystemsintegration.com`, which tells
  GitHub Pages to serve this site on that domain.
- `README.md`: this file.

## Remaining go-live steps, in order

1. Create the GitHub repo and push this folder.
   - On github.com, signed in as shakespearjr-droid, create a new repository
     (for example `welch-systems-site`). Public is fine; the site is static.
   - Push the contents of this folder (index.html, styles.css, CNAME,
     README.md, and the lines folder) to the root of the repo's main
     branch. The CNAME file must sit at the repo root.
2. Enable Pages on the repo.
   - In the repo: Settings, then Pages.
   - Under "Build and deployment", set Source to "Deploy from a branch",
     branch `main`, folder `/ (root)`, and save.
   - Under "Custom domain", enter `welchsystemsintegration.com` and save.
     The CNAME file in the repo carries the same value, so either one sets
     it; having both agree is what matters.
3. Add the DNS records at Porkbun.
   - Sign in at porkbun.com and open DNS management for
     welchsystemsintegration.com.
   - Add these four A records for the apex domain (host field left blank,
     or `@` if Porkbun asks for one). These are the standard GitHub Pages
     addresses:
     - 185.199.108.153
     - 185.199.109.153
     - 185.199.110.153
     - 185.199.111.153
   - Optional IPv6: the matching AAAA records are 2606:50c0:8000::153,
     2606:50c0:8001::153, 2606:50c0:8002::153, and 2606:50c0:8003::153.
   - Optional www: add a CNAME record with host `www` pointing to
     `shakespearjr-droid.github.io` so www.welchsystemsintegration.com
     also reaches the site. GitHub Pages redirects it to the apex domain.
   - Remove any parked-page or conflicting A, AAAA, or CNAME records for
     the apex domain that Porkbun placed by default, or the new records
     will fight them.
4. Wait for DNS and the HTTPS certificate.
   - DNS changes can take from a few minutes to a few hours to spread.
   - Once GitHub Pages sees the DNS pointing at it, it issues a free
     HTTPS certificate on its own. This can take a while after DNS lands.
   - When the certificate is ready, tick "Enforce HTTPS" in Settings,
     then Pages, if it is not already on.
5. Run a two-device test.
   - Open welchsystemsintegration.com on device one: the front door
     should load, and the link should open The Line Board at
     welchsystemsintegration.com/lines.
   - Open the board on device two as well, post a test wait report on
     one device, and check what the other device shows. Read the known
     limit below before judging the result.

## Known limit: reports are not shared between shoppers yet

The board's data adapter (lines/data-adapter.js) stores everything in
each visitor's own browser storage. A wait report, badge claim, or
sponsor inquiry is visible only on the device that made it, and claims
and inquiries do not reach Welch Systems Integration. Cross-shopper
sharing is NOT live yet, and the two-device test above will show exactly
that: the report posted on one device will not appear on the other.

To fix this, the function bodies in lines/data-adapter.js need to call a
real shared backend (the function names and data shapes are documented
at the top of that file; nothing in app.js changes). Until that backend
is connected, do not present the live board as a shared public board.

## Notes

- No payment is taken anywhere in this package. Badge and sponsorship
  payments happen off page by Cash App or PayPal after follow up,
  exactly as the board's legal section states.
- No trackers, no analytics, no external scripts or fonts.
- Copy contains no em dashes, matching the house rule.
