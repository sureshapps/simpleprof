# Simpleprof

Use Node.js 24. From the repository root run `npm ci` and `npm start`. The default port is 3000. Set `PORT` to change it.

Open / for the profile or /admin for the editor. The three-dot menu also opens the editor. Set a strong ADMIN_PASSWORD in the server environment before starting, or read the generated password with `cat data/password` in a private terminal. Reloading the editor signs you out. Save changes publishes the entire form immediately.

Replace the example contact address and social destinations. Blank social links are hidden. Cards without a URL open their detail text. Music opens Spotify by default. Supply a direct HTTPS audio file you have permission to stream for inline playback. Newsletter signups appear under Subscribers when you sign in. Sending email requires a separate mailing service.

For deployment, use HTTPS, a persistent volume at data/, and a single server instance. Keep data/ private and backed up. It contains the SQLite database, uploaded images and optional generated password. Uploaded images are publicly accessible by URL and remain on disk after replacement. The default content in defaults.json is used until the first save. The bundled sample photos were generated for this app.

## Vercel

Import sureshapps/simpleprof into Vercel with the Express preset, Node 24 and the default project root. Leave the output directory override off. If already connected, pushes to main normally trigger a production deployment.

For persistent edits, create a Turso database and database token. In Vercel project settings set these environment variables before deploying or redeploying:

- TURSO_DATABASE_URL — the libsql:// database URL
- TURSO_AUTH_TOKEN — the database token with read/write access
- ADMIN_PASSWORD — a long random password for /admin

Use separate credentials and databases for previews. Never commit these values. With no database configured Vercel serves the bundled profile read-only. Tables are created automatically. Profile data, uploaded JPEGs (up to 3 MB each after resizing), and subscribers share the hosted SQLite-compatible database. Existing local data is not transferred. Local development without Turso still uses data/profile.sqlite and supports previous files in data/images.

## Sample database

[sample.sql](sample.sql) creates the three tables and inserts the Sofia Lane profile if row 1 is missing. It preserves existing edits and leaves subscribers and uploads untouched. This step is optional.

For local SQLite, run from the repository root with the SQLite CLI installed.

```sh
mkdir -p data
sqlite3 data/profile.sqlite < sample.sql
```

For Turso, paste the file into your database's SQL console or run `turso db shell YOUR_DATABASE_NAME < sample.sql`.
