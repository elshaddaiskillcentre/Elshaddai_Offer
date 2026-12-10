# Elshaddai Skill Centre – Cloudflare Licence API

Product: 12th Computer Applications – One Mark Centum
Price: ₹199 one-time, lifetime access.
Manual UPI payment verification is required before an administrator issues a code.

## Deployment
1. In Cloudflare D1, open database `elshaddai_licences`, open Console, and run all of `schema.sql`.
2. In Workers & Pages, create a Worker named `elshaddai-license-api`.
3. Replace its starter code with `worker.js` and deploy.
4. Add a D1 binding to the Worker:
   - Variable name: `DB`
   - Database: `elshaddai_licences`
5. Add Worker secret:
   - Name: `ADMIN_API_KEY`
   - Value: a randomly generated secret with at least 32 characters.
6. Deploy again and test `https://YOUR-WORKER.workers.dev/health`.

Do not publish ADMIN_API_KEY or put it in the APK or public site.
The Worker stores only a SHA-256 hash of each licence code and returns the plaintext code once on issue.
A code is bound to the email entered at issuance. The original email can reactivate after reinstalling.
This is email-bound, not device-bound.

## API
- GET /health
- POST /activate with {email, license_code}
- POST /verify with {email, license_code}
- POST /admin/licenses (Bearer admin key) with {email, amount_inr:199, payment_reference}
- GET /admin/licenses (Bearer admin key), optional ?email=
- POST /admin/revoke (Bearer admin key) with {license_id}

Only call /admin/licenses after manually verifying that ₹199 was credited to your own UPI/bank account. UTR or screenshot alone is not proof; check your actual account transaction.

CORS is configured for https://elshaddaiskillcentre.github.io. Change ALLOWED_ORIGIN in worker.js if your website uses a different origin. Android native HTTP requests are not restricted by browser CORS.
Add rate limiting, monitoring, backups, and security testing before large-scale sale.