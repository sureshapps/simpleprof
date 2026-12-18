# Simpleprof

Use Node.js 24. From the repository root run `npm ci` and `npm start`. The default port is 3000. Set `PORT` to change it.

Open / for the profile or /admin for the editor. The three-dot menu also opens the editor. Set a strong ADMIN_PASSWORD in the server environment before starting, or read the generated password with `cat data/password` in a private terminal. Reloading the editor signs you out. Save changes publishes the entire form immediately.

Replace the example contact address and social destinations. Blank social links are hidden. Cards without a URL open their detail text. Music opens Spotify by default. Supply a direct HTTPS audio file you have permission to stream for inline playback. Newsletter signups appear under Subscribers when you sign in. Sending email requires a separate mailing service.

For deployment, use HTTPS, a persistent volume at data/, and a single server instance. Keep data/ private and backed up. It contains the SQLite database, uploaded images and optional generated password. Uploaded images are publicly accessible by URL and remain on disk after replacement. The default content in defaults.json is used until the first save. The bundled sample photos were generated for this app.
