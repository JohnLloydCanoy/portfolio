# Portfolio & Content Hub — Implementation Plan (`plan.md`)

## 1. Overview & Architecture Strategy
A full-stack personal portfolio built with a **dual-access architecture**:
1. **Public Portfolio (`/` & `/projects`):** Showcases bio, featured projects, embedded videos, articles, and direct monetization/support links.
2. **Private Admin Hub (`/admin`):** Authenticated dashboard to publish new posts, view custom page-view analytics, and cross-post updates to connected social platforms.

**Deployment Strategy (Cloud-First → Self-Hosted):**
* **Phase 1 (Launch — $0/month):** Deploy on free third-party cloud infrastructure (Cloudflare/Netlify + free managed PostgreSQL via Neon/Supabase) using a free hosting subdomain (`.pages.dev` or `.netlify.app`) for 24/7 availability without hardware overhead.
* **Phase 2 (Self-Hosted Migration — $0/month):** Package the exact same codebase with Docker + Docker Compose on a dedicated machine and expose it publicly via **Cloudflare Tunnel (`cloudflared`)** with an optional Cloudflare KV outage-guard fallback.

---

## 2. Tech Stack
* **Framework:** Next.js 16 (App Router, `output: "standalone"`)
* **Language:** TypeScript
* **Styling & Motion:** Tailwind CSS 4 + Framer Motion
* **Database & ORM:** PostgreSQL + Prisma ORM (standard `DATABASE_URL` for zero vendor lock-in)
* **Authentication:** NextAuth.js v5 (`@auth/prisma-adapter`) protecting all `/admin` routes
* **Containerization & Networking:** Docker + Docker Compose (`web` + `db` services) + Cloudflare Tunnel

---

## 3. Repository & Directory Structure
* **Repository Name:** `portfolio` (Private or Public; commit `wrangler.toml` and `docker-compose.yml`, ignore `.env*` files)

```text
portfolio/
├── prisma/
│   └── schema.prisma             # Post, PageView, and NextAuth models
├── src/
│   ├── app/
│   │   ├── page.tsx              # Public landing page (bio, featured projects, recent posts)
│   │   ├── projects/page.tsx     # Filterable gallery (projects, videos, articles)
│   │   ├── login/page.tsx        # Admin authentication screen
│   │   ├── admin/
│   │   │   ├── layout.tsx        # Session guard redirecting unauthenticated users
│   │   │   ├── page.tsx          # Analytics dashboard (reads PageView metrics)
│   │   │   └── new/page.tsx      # Editor to publish content + toggle social cross-posting
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       ├── track/route.ts    # Lightweight endpoint logging page views to Postgres
│   │       └── publish/route.ts  # Saves post & dispatches social APIs via Promise.allSettled
│   └── lib/
│       ├── prisma.ts             # Singleton Prisma client
│       └── socials/              # Server-side adapters (Bluesky AT Protocol, LinkedIn, etc.)
├── Dockerfile                    # Multi-stage Node 24 production build
├── docker-compose.yml            # Local/self-hosted orchestration (Next.js + Postgres 17)
├── .dockerignore
└── .env.local                    # Local secrets (never committed)