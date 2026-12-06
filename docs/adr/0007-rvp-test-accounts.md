# ADR 0007: The RVP test moves to rvp.squared.pro, and an account is how you keep a result

Status: accepted (Software Architect, 2026-12-05; Orchestrator go for Rod, 2026-12-05). Reviews before anything ships: Security (sign-in, storage,
deletion), Compliance (terms and privacy), Designer (screens), DBA (tables and RLS), Philosopher (the facet map).
Rod, 2026-12-05 (DECISIONS): move everything RVP to rvp.squared.pro, with no redirects; taking the test is how you create an account;
results are saved only to that account; anonymous results are never saved; accounts can be deleted; the terms drop
his name, say the test isn't validated or scientific, and say the results align stories with what matters to you.

## Context

- rodmjay.com still serves the test (`/personality-test/`, `/take/`, `/result/`, 27 archetype pages, and `/es/`
  copies). `/rvp/` there 301s to the test. All of it goes. The news pages already live on rvp.squared.pro (ADR 0005, 0006).
- The test already runs entirely in the browser: answers sit in this tab's sessionStorage and the result travels in
  the URL fragment, so nothing is sent while someone answers.
- An account system was built for rodmjay.com on 11/25 and never switched on (ADR 0004): passwordless 8-digit email
  codes, a save card after the test, consent wordings, export, and delete with a fresh code (Security passed it).
  It lives in the personal database (`ibrovaaqbddkhqsmadqk`, schema `rvp`, functions `rvp-account`,
  `rvp-auth-admin`, `rvp-mail-hook`). It has 0 users and 0 results.
- The feed (`rvp-feed`) is on `rpv-classifier` (`niudzdpnshlcmuxsxmah`). Its stories carry topics (`value_terms`)
  and claims sorted into resource, value and process. The test scores nine facets (R: Physical, Intellectual, Social;
  V: Moral, Aesthetic, Pragmatic; P: Creative, Adaptive, Sustaining). Nothing maps one to the other yet.

## Decision

1. **Accounts: Supabase Auth on rpv-classifier.** The 11/25 account code moves there unchanged in shape (same
   sign-in, same save card, same delete), with the rodmjay.com-only parts removed. Why this and not the AgencyPro IdP:
   - the feed, the facet map and the saved results sit in one database, behind the one address the site's CSP
     already allows;
   - strangers' accounts stay out of the personal database (Rod's CRM) and out of AgencyPro, whose IdP is the
     business identity for agencies and roles and whose database now pauses after 15 idle minutes (a cold sign-in
     would wait up to a minute);
   - deleting an account is one transaction in one place: the auth user goes and the results go with it
     (`on delete cascade`). With the IdP it would be two services that both have to succeed;
   - the reviewed code exists and has no users to migrate.
   The cost is a second sign-in system next to AgencyPro's. RVP is a consumer site with no business roles, so the two
   never need to share a person.
2. **Nothing is stored until the account exists.** The test page sends nothing. The save card sends the email; the
   result is sent only after the code is verified, in the same call that creates the account. No analytics on
   answers, no anonymous result rows, no draft takes. Rate-limit rows (attempts, caps) hold no answers.
3. **What is saved:** bank version, the archetype code, the nine facet scores, the time. Answers are not stored
   (the facet scores are all the alignment needs; a new bank version asks the person to retake). Security can ask for
   less.
4. **Delete removes everything.** "Delete my account" (a fresh code, then the word DELETE / BORRAR) deletes the auth
   user, the profile and every result in one transaction and signs out every session. Soft delete does not apply to
   these rows: a person's delete is a real delete (DBA records the exception in GOVERNANCE.md).
5. **Story alignment runs in the browser.** A reviewed table `facet_terms (facet, term, weight)` maps the nine facets
   to the feed's topics; the feed publishes it with the stories. A signed-in page fetches the person's facet scores
   from the account function and orders stories by how much their topics match. The server never learns which stories
   a person sees or opens. Alignment orders and never hides: every story stays on the page (fairness, DECISIONS
   12/5). Philosopher drafts the map; DBA owns the table.
6. **Addresses.** The test moves to `rvp.squared.pro/test/` (and `/es/test/`): `take/`, `result/`, `<archetype>/`,
   plus `/account/`, `/terms/`, `/privacy/`. No redirects from rodmjay.com (Rod, 2026-12-05): old links 404.
7. **rodmjay.com drops RVP outright.** Every RVP page, route, data file and test goes from that repo's personal-site
   build: the `.rvp.tsx` and `.news.tsx` routes, `src/rvp` once the RVP site build no longer needs it there,
   `src/account`, the RVP rules in `postbuild.mjs`, and the `RVP_ON`, `RVP_NEWS_ON` and `ACCOUNTS_ON` switches.
   rodmjay.com keeps one "RVP System" project card linking to rvp.squared.pro (Designer). The empty `rvp` schema and
   the three functions on the personal database are retired by DBA once the new ones are live.
8. **Terms and privacy** on rvp.squared.pro name no person. They say: the test is not a validated or scientific
   instrument; nothing is saved unless you create an account; you can delete your account and its results at any
   time; the results are used only to order the stories you see. The operator and a contact address are
   Compliance's call. Wording goes through the human-writing skill; Designer does the screens. The whole site stays
   noindex.

## How the functions reach the database (Security, 12/5)

The account functions connect with Supabase's injected `SUPABASE_DB_URL` (the `postgres` login), run each call as its own
transaction with `set local role rvp_api` (or `rvp_admin`, `rvp_mailer`), check `current_user`, then call one `rvp.*`
function. `authenticator` is a member of no `rvp` role, so nothing reached through the REST API can call them. The person
is identified only by Supabase Auth checking their token; `rvp.gate`'s create or send answer never reaches the browser.

## Steps that need Rod

- **Keys:** a yes to create the `rvp-mail` key inside rpv-classifier's Vault (like DECISIONS row 797); nobody sees it.
- **One go-live sitting**, after Security passes the paste's hash: write the key's fingerprint to psh's Key Vault, apply psh
  Terraform (the `rvp` sender, the IdP and Notifications), set Auth on rpv-classifier (Send Email hook, 8-digit codes,
  600 s expiry), and deploy the four functions. The `rvp.config` mode is changed by DBA afterwards, never by the paste.

## Rollout

Build on `next` behind `RVP_ACCOUNTS` (off on main). Security reviews the functions, RLS and delete path on
staging; Compliance reads the terms; then the paste and the switch. The rodmjay.com removal ships on its own, since it needs no review.

## Addendum A (2026-12-06): Google sign-in

Status: accepted with Security's conditions (Security PASS on the design, 12/6). Rod, 12/5 (voice chat, Batch 14): "test
first, then Google sign-in". Builds after Rod's first email sign-up is verified.

**Decision.** Google becomes a second way to sign in to the same RVP accounts, on the same Supabase Auth.
- **Existing accounts only.** Public sign-up stays off and anonymous sign-in stays off (Security's conditions for mode
  on). An account is still made from a test result with an emailed code, so the result is saved the same way. A person
  whose Google email has no RVP account gets "Make an account from your test result first", and nothing is created.
- **Same user, no copy.** Supabase links a Google identity to the existing user with the same verified email, so the
  user id, `app_metadata.rvp` and the saved results stay as they are. Staging check before launch: Google sign-in for an
  email with an account signs in to that user, and for an email without one creates nothing.
- **The browser still holds no key.** "Continue with Google" makes a PKCE verifier in the tab (sessionStorage) and goes
  to Supabase's authorize address for Google with the challenge and `redirect_to=https://rvp.squared.pro/account/`.
  Google returns there with a one-time code. The page sends the code and the verifier to `rvp-account` (action `google`),
  which exchanges them with Auth server side and checks the user as `whoami` does (`app_metadata.rvp` true, else sign out
  and refuse). Then the session lives in sessionStorage as now.
- **Fresh-code rule unchanged.** Download and delete still need an emailed code from the last 5 minutes; a Google
  sign-in doesn't count as one.
- **Nothing new is stored.** No Google profile fields are kept by us beyond what Supabase Auth holds for the identity;
  the terms gain one line naming Google as a sign-in option (Compliance).

**Rod's steps (one sitting, after Security):** a Google Cloud OAuth client (Web; redirect URI
`https://niudzdpnshlcmuxsxmah.supabase.co/auth/v1/callback`), its client ID and secret pasted into rpv-classifier >
Authentication > Sign In / Providers > Google, and `https://rvp.squared.pro/account/` (and `/es/account/`) added to
Authentication > URL Configuration > Redirect URLs. No money.

**Code:** `rvp-account` gains the `google` action (a redeploy in the next go-live paste); the site gains the button on
the sign-in card and the account page and the callback handling, behind `RVP_GOOGLE` (on in pull-request builds, off on
main until the steps above are done).

**Security's conditions (12/6).**
1. `rvp-account` doesn't lean on Supabase alone: after the exchange it requires `app_metadata.rvp` true,
   `email_confirmed_at` set and the Google identity's `email_verified` true, or it revokes the session and refuses.
2. `RVP_GOOGLE` stays off on main until the live check below passes and Security has read the rows.
3. Redirect URLs are exactly the two account pages (no wildcards, no preview hosts); manual linking stays off; Google
   scopes are openid, email and profile only.
4. The code and the verifier go to `rvp-account` in a POST body under the same Origin check and are never logged; the page
   strips `?code` from the address at once and drops the verifier after one use.
5. Security reviews the function and site code at a commit before the deploy.

**Live check before any code ships (Rod's clicks; Security reads `auth.users` after each).** First the negative case: a
Google address of Rod's with no RVP account must leave 0 new `auth.users` rows. If one appears, the Google provider goes off
again and the build stops. Then the positive case: Rod's own Google address, with his RVP account, signs in to that same
user (same id, one more identity). Both are reached by opening Supabase's authorize address for Google directly; the site
needs no change for this check.
