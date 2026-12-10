# Deploy the Elshaddai Licence Worker from GitHub

Repository: `elshaddaiskillcentre/Elshaddai_Offer`  
Worker name: `elshaddai-license-api`  
Worker source folder: `licensing/`  
D1 database: `elshaddai_licences`

## Important: GitHub is the code repository; Cloudflare runs the API

GitHub Pages hosts the public product/activation pages. Cloudflare Workers executes the private API and Cloudflare D1 stores licence records. Do not put API secrets in this repository.

## 1. Set the D1 database ID in Wrangler configuration

Open `licensing/wrangler.toml` and replace:

`b6736e24-ad9f-45bb-8ac3-b35db4498023` (already configured in `licensing/wrangler.toml`)

Confirm it matches the complete ID shown in Cloudflare Dashboard → Workers & Pages → D1 → `elshaddai_licences` → Overview.

The database ID is an identifier, not an API secret. Do not share your Cloudflare API token or admin secret.

## 2. Confirm the D1 schema

Cloudflare Dashboard → Workers & Pages → D1 → elshaddai_licences → Console.

After the Worker is deployed and the `ADMIN_API_KEY` secret is configured, open the administrator page and choose **Initialize database tables**. The protected `POST /admin/setup` endpoint creates missing tables and indexes without dropping existing records. Alternatively, execute `schema.sql` in the D1 Console. Do not drop existing tables.

## 3. Connect the GitHub repository to Cloudflare Workers Builds

In Cloudflare:
1. Open Workers & Pages.
2. Choose Create application → Worker → Connect to Git.
3. Authorize the Cloudflare Workers & Pages GitHub App when prompted.
4. Choose account/repository `elshaddaiskillcentre/Elshaddai_Offer`.
5. Choose branch `main`.
6. Set the root directory to `licensing`.
7. Leave the build command blank.
8. Use deploy command `npx wrangler deploy`.
9. Ensure the Worker project name is `elshaddai-license-api`.
10. Save and deploy.

If connecting an already-created Worker, open that Worker → Settings → Builds → Connect and select the same repository/branch/root directory.

Cloudflare's Worker name must match the `name` value in `wrangler.toml`. Cloudflare's Git integration deploys the Worker when you push changes to the selected branch.

## 4. Add the administrator secret in Cloudflare

After the first deployment:
1. Open Worker `elshaddai-license-api`.
2. Settings → Variables and Secrets.
3. Add a secret named `ADMIN_API_KEY`.
4. Generate a random value at least 32 characters long.
5. Save and redeploy.

Never commit this value to GitHub, include it in the Android APK, or share it with students.

## 5. Initialize and test D1

Open the admin page, enter the Worker URL and `ADMIN_API_KEY`, then choose **Initialize database tables**. The endpoint creates missing tables and indexes idempotently. It does not delete existing records. The schema is also available in `schema.sql` for manual D1 Console setup.

## 6. Update the activation page API URL

After deployment, copy the Worker's `workers.dev` URL. In `computer-applications-centum/activate.html`, replace `REPLACE_WITH_YOUR_WORKER_URL` with the full HTTPS Worker URL, for example:

`https://elshaddai-license-api.YOUR-SUBDOMAIN.workers.dev`

Commit the change. The student page will then call `/activate`.

## 7. Update the admin page

Open `https://elshaddaiskillcentre.github.io/Elshaddai_Offer/licensing/admin.html`.

Enter the Worker URL and the ADMIN_API_KEY secret for the current browser session. The page does not intentionally save the key in local storage. Keep this page and key private; use only on a trusted device and sign out/close the tab after use.

## 8. Test before selling

- Open `/health`; it must report database connected.
- Issue a test licence only after a genuine ₹199 test payment has been received and verified. Do not use a made-up UTR for live issuance.
- Activate with the issued email/code.
- Try a different email; activation must be rejected.
- Verify the activated licence using `/verify`.
- Revoke a test licence and confirm it is rejected.
- Confirm a code is not displayed again in the admin list because only its hash is stored.

## Current URLs

- Product page: `https://elshaddaiskillcentre.github.io/Elshaddai_Offer/computer-applications-centum/`
- Student activation: `https://elshaddaiskillcentre.github.io/Elshaddai_Offer/computer-applications-centum/activate.html`
- Admin page: `https://elshaddaiskillcentre.github.io/Elshaddai_Offer/licensing/admin.html`

## Security and operational notes

- This uses manual UPI verification; the API cannot independently inspect your bank/UPI account.
- The administrator must verify actual credit in the account before issuing a code.
- The same payment reference is unique and cannot issue another licence.
- A licence binds to one email; the same email/code pair can reactivate after reinstalling.
- It is email-bound, not device-bound. A student who shares both email and code can share access.
- Do not expose admin endpoints through a page containing a hard-coded admin key.
- Add Cloudflare rate limiting/monitoring before wider public release and test the API thoroughly.
- GitHub repository content is public if the repository is public. Only public source code belongs here; keep Worker secrets in Cloudflare Secrets.
