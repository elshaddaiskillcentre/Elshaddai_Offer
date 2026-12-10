# Elshaddai Skill Centre – Licence Management

**Product:** 12th Computer Applications – One Mark Centum  
**Price:** ₹199 once · lifetime licence  
**Student product page:** https://elshaddaiskillcentre.github.io/Elshaddai_Offer/computer-applications-centum/  
**Student activation:** https://elshaddaiskillcentre.github.io/Elshaddai_Offer/computer-applications-centum/activate.html  
**Administrator page:** https://elshaddaiskillcentre.github.io/Elshaddai_Offer/licensing/admin.html

## Repository layout

- `worker.js` – Cloudflare Worker API.
- `schema.sql` – Cloudflare D1 schema (payments, licenses, activation_events, admin_logs).
- `admin.html` – private-use licence issue/list/revoke interface. Requires administrator key.
- `wrangler.toml` – Cloudflare Worker + D1 deployment configuration.
- `DEPLOYMENT.md` – GitHub-to-Cloudflare deployment steps.

## Deployment

Follow **[DEPLOYMENT.md](./DEPLOYMENT.md)**. In summary:

1. Put the full D1 database UUID into `wrangler.toml`.
2. Confirm that the D1 schema in `schema.sql` has been run once.
3. In Cloudflare Workers & Pages, connect the GitHub repository `elshaddaiskillcentre/Elshaddai_Offer`, branch `main`, root directory `licensing`.
4. Set deploy command to `npx wrangler deploy`; the Cloudflare Worker name must be `elshaddai-license-api`.
5. Add the Worker secret `ADMIN_API_KEY` in Cloudflare. Never commit it.
6. After deployment, set the Worker HTTPS URL in `computer-applications-centum/activate.html`.

## Licence and payment controls

- Manual UPI verification is required. Check actual credit in the receiving bank/UPI account before issuing a licence.
- The admin page asks for confirmation before issuing a code; this confirmation is not an automated payment check.
- The Worker rejects payment references already used and stores only a SHA-256 hash of each licence code.
- Each licence code is tied to the email entered at issuance.
- The same email + code can reactivate after reinstall; a different email cannot use that code.
- Licence is email-bound, not device-bound.
- Admin endpoints require `Authorization: Bearer ADMIN_API_KEY`. Keep this secret in Cloudflare Worker Secrets only.
- Do not request or collect a student's UPI PIN, OTP, or bank password.

**Do not start selling until the Worker, D1 binding, schema, student activation and email-mismatch tests have all passed.**


## Current deployment configuration

- Cloudflare Worker: `elshaddai-license-api`
- D1 database: `elshaddai_licences`
- D1 binding: `DB`
- D1 database ID is configured in `wrangler.toml`.
- After deploying and setting the `ADMIN_API_KEY` Worker secret, use the admin page's **Initialize database tables** action. It calls the protected `POST /admin/setup` endpoint and creates missing tables without dropping records.
- The student activation page still needs the final Worker HTTPS URL inserted in `computer-applications-centum/activate.html` after Cloudflare deploys the Worker.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the complete deployment checklist.
