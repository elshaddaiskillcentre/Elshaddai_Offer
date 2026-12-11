# Elshaddai Skill Centre – Licence API (Preserved Source)

The public Android Apps menu and app product pages have been removed from the GitHub Pages website at the owner's request.

The Cloudflare Worker, D1 schema, Wrangler configuration and administrator utility are retained in this folder as source code. They are not currently linked from the public website and should not be considered deployed or operational until Cloudflare setup and testing are completed.

## Preserved source files

- `worker.js` – Cloudflare Worker licence API.
- `schema.sql` – Cloudflare D1 database schema.
- `admin.html` – administrator interface source; access requires the private Worker administrator key.
- `wrangler.toml` – Worker and D1 configuration.
- `DEPLOYMENT.md` – deployment instructions.

## Existing configuration

- Worker: `elshaddai-license-api`
- D1 database: `elshaddai_licences`
- D1 binding: `DB`
- D1 database ID is configured in `wrangler.toml`.

## Important

- Do not issue licences unless the public app product and activation pages are intentionally restored and the Worker has been deployed and tested.
- Manual UPI verification is required. Confirm actual credit in the receiving bank/UPI account before any future licence issuance.
- Keep `ADMIN_API_KEY` only in Cloudflare Worker Secrets. Never commit it to GitHub or put it inside an APK.
- The licence design is email-bound, not device-bound.
