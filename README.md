# Simpleprof

Use Node.js 24. From the repository root run `npm ci` and `npm start`. The default port is 3000. Set `PORT` to change it.

Open / for the profile or /admin for the editor. The three-dot menu also opens the editor. Set a strong ADMIN_PASSWORD in the server environment before starting, or read the generated password with `cat data/password` in a private terminal. Reloading the editor signs you out. Save changes publishes the entire form immediately.

Replace the example contact address and social destinations. Blank social links are hidden. Cards without a URL open their detail text. Music opens Spotify by default. Supply a direct HTTPS audio file you have permission to stream for inline playback. Newsletter signups appear under Subscribers when you sign in. Sending email requires a separate mailing service.

For deployment, use HTTPS, a persistent volume at data/, and a single server instance. Keep data/ private and backed up. It contains the SQLite database, uploaded images and optional generated password. Uploaded images are publicly accessible by URL and remain on disk after replacement. The default content in defaults.json is used until the first save. The bundled sample photos were generated for this app.

## Vercel

Import sureshapps/simpleprof into Vercel with Node 24 and the default project root. Use the Other preset and leave build and output overrides off. vercel.json publishes public/ as static files and routes API requests, uploaded photos and social icons to api/backend.js. If already connected, pushes to main normally trigger a production deployment.

For persistent edits, generate a database token for sureshpro. In Vercel project settings set these environment variables before deploying or redeploying:

- TURSO_DATABASE_URL — optional override for libsql://sureshpro-sureshapps.aws-ap-southeast-1.turso.io
- TURSO_AUTH_TOKEN — the database token with read/write access
- ADMIN_PASSWORD — a long random password for /admin

Use separate credentials and databases for previews. Never commit passwords or tokens. With no database configured Vercel serves the bundled profile read-only. Tables are created automatically. Profile data, uploaded JPEGs (up to 3 MB each after resizing), and subscribers share the hosted SQLite-compatible database. Existing local data is not transferred.

## Local SQLite

The supplied sureshpro.db is an empty SQLite template. The app copies it to data/sureshpro.db on first local startup and creates the tables on first use. Existing data/profile.sqlite installations keep their database. The app displays defaults.json until you save a profile in /admin. No demo rows are inserted. Keep the tracked template empty and back up the private working database under data/.

## Check a deployment

Open /api/status on the same domain as the public page. Expect deployment "production", target "Turso / sureshpro", connected true and profile "saved" after the first successful edit. The check reads the profile table. It does not expose credentials or subscriber data. A connected database with "defaults" has no profile at id 1. Confirm the editor and public site use the same deployment and database before replacing any data. If a token is missing or denied, set TURSO_AUTH_TOKEN for Production to a read/write token for the selected database and redeploy. The save confirmation checks an unauthenticated read of /api/profile.
