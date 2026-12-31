# Portfolio & Content Hub — Design System (`DESIGN.md`)

> **Status:** Concept Locked (Lighthouse & Kraken · Sunny / Night modes) — fill in remaining bracketed `[...]` tokens next.
> **Tech Alignment:** Next.js 16 (App Router) · Tailwind CSS 4 · Framer Motion (see [`plan.md`](./plan.md)).

---

## 1. Design Philosophy
* **Core Vibe / Aesthetic:** **Lighthouse & Kraken** — maritime guidance meets deep-sea engineering.
* **In One Sentence:** A calm, atmospheric portfolio contrasting the steady clarity of a lighthouse with the hidden depth and power of a kraken beneath the surface.
* **Design Concept (Two Modes):**
  * **Sunny Mode (Light):** Crisp coastal daylight—clear horizons, bright open surfaces, and lighthouse clarity for easy reading and discovery.
  * **Night Mode (Dark):** Deep ocean twilight—moody dark waters illuminated by a warm lighthouse beam accent, with subtle kraken/abyssal depth.
* **Guiding Principles:**
  1. **The work leads:** Keep chrome, borders, and decoration quiet so projects, videos, and articles take center stage.
  2. **Fast & uncluttered:** Zero popups, zero cookie banners, minimal visual noise.
  3. **Consistent across both worlds:** Public pages and `/admin` share the same tokens, typography, and spacing scale — only density and energy change.
  4. **Accessible by default:** Readable contrast, clear focus rings, keyboard-navigable controls, and `prefers-reduced-motion` support.

---

## 2. Surface Modes
Different routes have different jobs:

| Surface | Routes | Mode | Priority |
| :--- | :--- | :--- | :--- |
| **Public Portfolio** | `/`, `/projects` | **Experience** | Artifact-first; generous whitespace; strong hierarchy. |
| **Articles & Project Write-ups** | `/projects/[slug]` | **Read** | Comfortable measure (`60ch–70ch`), crisp Markdown typography, distraction-free media. |
| **Admin Hub & Login** | `/login`, `/admin`, `/admin/posts`, `/admin/new`, `/admin/[id]/edit` | **Operate** | Dense scanability, clear status badges, fast editing & one-click actions. |

---

## 3. Color Tokens (Tailwind CSS 4)
Replace placeholder hex values once the palette is locked. Target WCAG AA (`≥ 4.5:1` for body text).

* **Theme Mode:** **Two separate modes** — **Sunny Mode** (Light) and **Night Mode** (Dark) with user toggle.

| Token | Role | Light (Placeholder) | Dark (Placeholder) |
| :--- | :--- | :--- | :--- |
| `--color-bg` | Page canvas | `[#FFFFFF]` | `[#0B0D10]` |
| `--color-surface` | Cards, panels, admin tables | `[#F5F6F8]` | `[#14171C]` |
| `--color-surface-hover` | Interactive hover surface | `[#ECEDF0]` | `[#1C2027]` |
| `--color-border` | Hairline dividers & inputs | `[#E2E4E8]` | `[#262B33]` |
| `--color-text` | Primary text | `[#111318]` | `[#F3F4F6]` |
| `--color-text-muted` | Captions, dates, metadata | `[#5A606B]` | `[#9AA2AE]` |
| `--color-accent` | Primary CTA, active links | `[#2563EB]` | `[#60A5FA]` |
| `--color-accent-contrast` | Text on accent buttons | `[#FFFFFF]` | `[#0B0D10]` |
| `--color-success` | Published / social OK | `[#16A34A]` | `[#4ADE80]` |
| `--color-warning` | Draft / pending | `[#D97706]` | `[#FBBF24]` |
| `--color-danger` | Delete / social failed | `[#DC2626]` | `[#F87171]` |

---

## 4. Typography
* **Display / Headings:** `[Font name, e.g., Geist / Inter / Space Grotesk / Instrument Serif]`
* **Body / UI:** `[Font name, e.g., Inter / Geist / Plus Jakarta Sans]`
* **Monospace (code blocks, slugs, metrics):** `[Font name, e.g., JetBrains Mono / Geist Mono]`

| Role | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- |
| Hero Title (`h1`) | `clamp(2.25rem, 5vw, 4rem)` | `700` | `1.05` | `-0.03em` |
| Section Heading (`h2`) | `clamp(1.5rem, 2.5vw, 2rem)` | `600` | `1.2` | `-0.02em` |
| Card Title (`h3`) | `1.125rem` | `600` | `1.35` | `-0.01em` |
| Body | `1rem` | `400` | `1.65` | `normal` |
| Small / Metadata | `0.875rem` | `400` | `1.5` | `normal` |
| Code / Slug / Stats | `0.875rem` | `500` | `1.5` | `normal` (`tabular-nums` for numbers) |

---

## 5. Layout, Spacing & Radius
* **Max Content Width:**
  * Public landing & gallery (`/`, `/projects`): `[1120px]` (`max-w-6xl`)
  * Article reading column (`/projects/[slug]`): `[720px]` (`max-w-3xl`)
  * Admin dashboard (`/admin/*`): `[1280px]` (`max-w-7xl`)
* **Spacing Scale:** Tailwind default (`4px` base unit); section rhythm `[py-16 md:py-24]`.
* **Breakpoints:** Mobile-first — `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), `xl` (`1280px`).
* **Corner Radius:** `[Sharp 4px / Balanced 10px / Soft 16px]` — keep consistent across cards, inputs, modals, and buttons.
* **Elevation:** Prefer crisp `1px` borders and subtle tonal shifts over heavy drop shadows.

---

## 6. Core Components
Tie design specs directly to the components in [`plan.md`](./plan.md):

* **Public Navigation:** Minimal top bar (Name/Logo, Projects, Support CTA, mobile menu).
* **Hero (`/`):** Short bio, primary CTA to `/projects`, optional featured work preview.
* **Content Card (`project` | `video` | `article`):** 16:9 thumbnail (`object-cover`), type badge, title, short summary, tags, date.
* **Gallery Filter (`/projects`):** Clean horizontal pill/tab filter (`All`, `Projects`, `Videos`, `Articles`).
* **Markdown Article Renderer (`/projects/[slug]`):** Styled prose (headings, links, blockquotes, lists, code blocks); sanitized HTML only.
* **YouTube Embed:** Responsive `aspect-video` container rendered strictly from a validated YouTube video ID.
* **Support Links Bar:** Compact row rendering **only** configured platforms (`GitHub Sponsors`, `Ko-fi`, `Buy Me a Coffee`, `PayPal / Stripe`).
* **Admin Analytics (`/admin`):** Summary stat cards (`tabular-nums`), top pages table, referrer & country breakdown.
* **Admin Posts Table (`/admin/posts`):** Title, type, status badge (`Draft` / `Published`), featured toggle, social delivery status (`Bluesky` / `LinkedIn` + **Retry failed** button), Edit & Delete actions.
* **Markdown Editor (`/admin/new`, `/admin/[id]/edit`):** Split toolbar + editor / live preview layout, R2 thumbnail uploader, slug field (locked after publishing), social cross-post toggles.

---

## 7. Motion (Framer Motion)
* **Motion Personality:** `[Crisp & restrained / Snappy / Subtle editorial]`
* **Timing:** Micro-interactions `120–180ms`; page/section reveals `280–420ms`.
* **Easing:** `[e.g., ease-out / cubic-bezier(0.22, 1, 0.36, 1)]`
* **Rules:**
  * Animate `transform` and `opacity` only (avoid animating layout dimensions).
  * Wrap motion with `<MotionConfig reducedMotion="user">` so users who prefer reduced motion get instant transitions.
  * Keep `/admin` motion minimal so editing feels instant.

---

## 8. Accessibility & Craft Checklist
* [ ] Visible keyboard focus styles on all links, buttons, tabs, and inputs
* [ ] Text contrast ≥ `4.5:1` (≥ `3:1` for large text & UI icons)
* [ ] Meaningful `alt` text on all uploaded R2 thumbnails and external images
* [ ] Consistent empty states (no posts yet, no analytics yet, no search matches)
* [ ] Clear error & loading states (failed R2 upload, failed social cross-post, saving spinner)
* [ ] Responsive check on mobile (`390px`), tablet (`768px`), and desktop (`1280px+`)

---

## 9. Anti-Patterns (Avoid)
* `[Add project-specific don'ts here — e.g., no distracting gradients, no autoplay video/audio, no cramped card grids, no fake placeholder metrics.]`

---

## 10. Open Visual Decisions
- [x] Pick theme mode (**Sunny / Light** + **Night / Dark** toggle)
- [ ] Confirm default initial mode (`Sunny` vs. `Night` vs. system preference)
- [ ] Pick **exact color palette** (replace placeholders in §3)
- [ ] Pick **display, body, and mono fonts** (§4)
- [ ] Pick **corner radius & border style** (§5)
- [ ] Define **brand mark / favicon** and default **Open Graph image** template
- [ ] Decide **card layout** on `/` (featured grid vs. editorial list)
