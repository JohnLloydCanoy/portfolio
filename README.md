# John Lloyd Canoy — Portfolio

A responsive personal portfolio with a public home page and a private publishing dashboard. The dashboard can publish projects, videos, articles, or an updated bio, remove published entries, and review aggregate page-view counts.

## Run locally

Requires Node.js 18 or newer. Set an admin password, then start the server:

```sh
ADMIN_PASSWORD='choose-a-long-password' npm start
```

Visit [http://localhost:3000](http://localhost:3000) for the portfolio and [http://localhost:3000/admin](http://localhost:3000/admin) to sign in. Content and aggregate analytics are stored in `data/store.json`; set `PORT` or `DATA_DIR` to change the server port or data location. The data directory is created automatically. Back up that directory to preserve published content and analytics.

For production, use HTTPS, configure `ADMIN_PASSWORD` as a secret, and persist the data directory across restarts. If HTTPS terminates at a reverse proxy, also set `SECURE_COOKIE=true`. Admin sessions expire after eight hours and are held in memory, so restarting the server signs admins out. Analytics record page totals, dates, and page paths—not visitor IP addresses or identities. Update the contact email in `public/index.html` before deployment.

## Checks

```sh
npm test
```
