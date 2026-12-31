# Portfolio & Content Hub — Implementation Plan (`plan.md`)

## 1. Overview & Architecture Strategy
A full-stack personal portfolio built with a **dual-access architecture**:
1. **Public Portfolio (`/` & `/projects` & `/projects/[slug]`):** Showcases bio, featured projects, embedded YouTube videos, articles, individual post pages, and direct monetization/support links (configurable placeholders: **GitHub Sponsors**, **Ko-fi**, **Buy Me a Coffee**, **PayPal / Stripe** — show only configured links).
2. **Private Admin Hub (`/admin`):** Authenticated dashboard to create, edit, and manage posts, view custom page-view analytics, and cross-post updates to connected social platforms (**Bluesky**, **LinkedIn**).

**Deployment Strategy (Cloud-First → Self-Hosted):**
* **Phase 1 (Launch — $0/month):** Deploy on **Cloudflare Workers** via **`@opennextjs/cloudflare`** (`nodejs_compat` enabled) + free managed PostgreSQL via **[Neon](https://neon.tech)** ([Console](https://console.neon.tech)) using the **Neon serverless driver** (`@prisma/adapter-neon`, swapping to standard `pg` in `src/lib/prisma.ts` for Phase 2) with a free **`*.workers.dev`** subdomain (add a custom domain like `.dev`/`.me` later if moving to Phase 2 Cloudflare Tunnel or permanent branding).
* **Phase 2 (Self-Hosted Migration — $0/month):** Package the exact same codebase with Docker + Docker Compose on a dedicated machine and expose it publicly via **Cloudflare Tunnel (`cloudflared`)** with an optional Cloudflare KV outage-guard fallback.

---

## 2. Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router, `output: "standalone"`) | Full-stack React framework & standalone production builds |
| **Language** | TypeScript | Type-safe application and API development |
| **Styling & Motion** | Tailwind CSS 4 + Framer Motion | Utility-first styling and UI animations |
| **Database & ORM** | PostgreSQL + Prisma ORM | Relational storage via standard `DATABASE_URL` (local Docker Postgres 17 for dev; Neon serverless in Phase 1; zero vendor lock-in) |
| **Authentication** | NextAuth.js v5 (`@auth/prisma-adapter`) | GitHub & Google OAuth protecting all `/admin` routes (restricted via `ADMIN_EMAILS` env allowlist; verify `email_verified === true` where provided; never hardcoded) |
| **Media Storage** | Cloudflare R2 (S3-compatible API) + optional external URLs | Free-tier object storage usable unchanged in Phase 1 (`*.r2.dev` public URL; swap to custom domain later) and Phase 2 (no re-uploads needed) |
| **Containerization & Networking** | Docker + Docker Compose + Cloudflare Tunnel | Self-hosted `web` + `db` orchestration and public exposure (`cloudflared`) |

---

## 3. Repository & Directory Structure
* **Repository Name:** `portfolio` (**Public**; commit `wrangler.toml` and `docker-compose.yml`, ignore `.env*` files)
* **Security Guardrail (Public Repo):** Enforce strict secret hygiene before commits/pushes — never hardcode, generate, or commit any credentials, tokens, API keys, emails/allowlists, or `.env*` files (keep all secrets in env vars/platform secrets; enable **GitHub secret scanning** + local **`gitleaks`** pre-commit hook).

* **`Post` Model (Full):** `title`, `slug` (`@unique`, locked after publishing), `type` (`project` | `video` | `article`), `body`, `status` (`draft` | `published`), `featured`, `tags`, `thumbnailUrl`, `youtubeUrl`, `socialStatus` (Bluesky/LinkedIn delivery status & post IDs; cross-post on `draft → published` only, retry failed platforms only), `createdAt` / `updatedAt`.
* **`PageView` Model:** `path`, `createdAt`, `referrer` (optional), `country` (from Cloudflare `CF-IPCountry` header; never store raw IPs). Filter obvious bots in memory via `user-agent` before logging; index `(createdAt)` and `(path, createdAt)`.
* **Safety & SEO Defaults:** Use `DIRECT_URL` for Neon migrations; filter `status: "published"` on all public queries; sanitize rendered Markdown (no raw HTML) and extract/validate YouTube video IDs only (no raw `<iframe>`); add basic rate-limit/same-origin checks on `POST /api/track`; include `sitemap.xml`, `robots.txt`, and dynamic Open Graph metadata (`og:title`, `og:image`) on `/projects/[slug]`.

```text
portfolio/
├── prisma/
│   └── schema.prisma             # Post (full), PageView, and NextAuth models
├── src/
│   ├── app/
│   │   ├── page.tsx              # Public landing page (bio, featured projects, recent posts)
│   │   ├── projects/
│   │   │   ├── page.tsx          # Filterable gallery (projects, videos, articles)
│   │   │   └── [slug]/page.tsx   # Dedicated post detail page (full Markdown, YouTube embed, shareable URL)
│   │   ├── login/page.tsx        # Admin authentication screen
│   │   ├── admin/
│   │   │   ├── layout.tsx        # Session guard redirecting unauthenticated users
│   │   │   ├── page.tsx          # Analytics dashboard (reads PageView metrics)
│   │   │   ├── posts/page.tsx    # Manage posts (edit, publish/unpublish, feature, delete)
│   │   │   ├── [id]/edit/page.tsx # Edit existing post (reuses Markdown editor)
│   │   │   └── new/page.tsx      # Markdown editor (toolbar + live preview) + social cross-post toggles
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       ├── track/route.ts    # Lightweight endpoint logging page views (path, timestamp, referrer, country; bot-filtered)
│   │       ├── publish/route.ts  # Saves post & dispatches social APIs via Promise.allSettled (auth-checked)
│   │       ├── posts/[id]/route.ts # Edit, delete, toggle status/featured, retry failed socials (auth-checked)
│   │       └── upload/route.ts   # Generates Cloudflare R2 presigned upload URLs (auth-checked)
│   └── lib/
│       ├── prisma.ts             # Singleton Prisma client
│       └── socials/              # Server-side adapters (Bluesky AT Protocol, LinkedIn)
├── .github/
│   └── workflows/
│       └── ci-deploy.yml         # CI checks (gitleaks, lint, type-check, build) & Workers deploy
├── wrangler.toml                 # Cloudflare deployment config (committed)
├── Dockerfile                    # Multi-stage Node 24 production build
├── docker-compose.yml            # Local/self-hosted orchestration (Next.js + Postgres 17)
├── .dockerignore
└── .env.local                    # Local secrets (never committed)
```

---

## 4. CI/CD Pipeline (GitHub Actions — Free for Public Repos)
* **On Push / Pull Request:** Run **`gitleaks`** secret scan, lint, TypeScript type-check (`tsc`), and build check.
* **On Push to `main` (Phase 1 Deploy):** Run `prisma migrate deploy` (using `DIRECT_URL` from GitHub Secrets) and deploy to **Cloudflare Workers** via `@opennextjs/cloudflare` (`CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` stored in GitHub Secrets).
* **Phase 2 (Later):** Add Docker image build/deploy steps once migrating to self-hosted Docker Compose.