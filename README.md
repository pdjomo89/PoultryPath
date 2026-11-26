# PoultryPath

**Your Path to Profitable Livestock Farming.**

A consultancy web application that helps entrepreneurs start poultry businesses, manage farms, train staff, hire people with or without experience, and plan for profitability.

## Features

| Page | Route | What it does |
| --- | --- | --- |
| Home | `/` | Hero, services overview, how-it-works, audience paths, CTA |
| Services | `/services` | Consulting services with detailed deliverables (editable in Admin) |
| Start a Farm | `/start-a-farm` | 12-week launch roadmap with a progress-tracked checklist |
| Profit Calculator | `/calculator` | Broilers, layers, pigs, fish and meat goats: profit, margin, ROI, cost per unit, break-even price, cost breakdown; plus a feed-cost (provenderie) calculator comparing a home-made ration with commercial feed; multi-currency |
| Training | `/training` | Course catalogue filterable by animal/topic and level, with intake dates, prices and an enrolment form |
| Jobs | `/careers` | Jobs board filterable by experience (incl. *No experience*), type and training; apply form; employers can post jobs (`/careers?post=1`) |
| News | `/news`, `/news/<id>` | Articles and farming tips in English and French, written and published from the admin page |
| Contact | `/contact` | Consultation booking form (pre-selects a service via `?service=<id>`); afterwards offers to continue on WhatsApp with the request pre-written |
| FAQ | `/faq` | Common questions in English and French (edit `src/data/faq.ts`), with FAQ data for search engines |
| Gallery | `/gallery` | Photos uploaded in Admin; linked from the footer once there is at least one |

## Languages (English / French)

Visitors switch language with the **EN | FR** toggle in the navigation bar. On a first visit the site follows the browser's language; the choice is then remembered. Links can force a language with `?lang=fr` or `?lang=en`.

- **Interface text** — `src/i18n/messages.ts`. The French object must match the English one key-for-key; a missing translation fails the build.
- **Services, courses, roadmap, sample jobs** — `src/data/services.ts`, `courses.ts`, `roadmap.ts` and `jobs.ts`, with each text written as `{ en: '…', fr: '…' }`.
- **Form error messages from the server** — `convex/lib.ts` (`MESSAGES`).
- Form choices (job type, farm size, etc.) are **stored in English** whatever language the visitor used, and each submission records the visitor's **Language**, so you know whether to reply in English or French. The admin inbox is English-only.

## Hero photos

Each page's hero photo fills the whole hero behind the text. The files live in `public/images/hero/` as `<page>-1600.webp`, `<page>-1200.webp`, `<page>-720.webp` and `<page>-1200.jpg` (pages: home, services, start, calculator, training, jobs, contact, news, notfound). The current photos are from Wikimedia Commons under **CC BY-SA** licences, which require crediting the photographer. That's why each photo has a small caption and the footer links to a **Photo credits** page (`/credits`). Credit details are in `src/data/photo-credits.json`.

To use your own photos, replace the four files for a page (keep the names). The text sits on the left, so the subject should be on the right; `FRAMING` in `src/components/HeroPhoto.tsx` can mirror a photo or move its focal point. If they're your own pictures, remove that page's entry from `photo-credits.json` to drop its caption. Photo descriptions for screen readers are in `src/i18n/messages.ts` under `photos.alt`.

## Logo

The original artwork is kept in `brand/PoultryPath-logo-original.png`. The site uses optimised copies in `public/`: `logo.webp` / `logo.png` (navigation bar and footer), plus `favicon.png` and `apple-touch-icon.png` (cropped from the rooster). To change the logo, replace these files.

## Brand palette

Defined as CSS variables in `src/index.css`:

| Element | Colour | Token |
| --- | --- | --- |
| Navigation bar, headings, secondary buttons | Deep Forest Green `#1F4D2B` | `--forest` |
| Hero section | Warm Cream `#FBF5E6` | `--cream` |
| CTA buttons, icons, highlights | Golden Yellow `#E8B923` | `--gold` |
| Service cards | White `#FFFFFF` | `--white` |
| Footer | Dark Forest Green `#133420` | `--forest-dark` |

## Getting started

The backend runs on [Convex](https://convex.dev) (database + server functions).

```bash
npm install
npx convex dev         # first run: log in / create a Convex project; writes .env.local. Ctrl+C once it says "ready".
npx convex env set ADMIN_PASSWORD "choose-a-long-password"
npm run dev            # site on http://localhost:5173 + Convex dev sync
npm test               # Convex function + profit-model tests
```

## Receiving form submissions

Every form (consultations, job applications, course registrations, employer job posts) calls a Convex mutation in `convex/forms.ts`, which validates the input and saves it to the `submissions` table. You can also browse the data in the Convex dashboard (`npx convex dashboard`).

- **Email alerts** — set `NOTIFY_EMAIL` and the `SMTP_*` variables with `npx convex env set` (see `.env.example`). Each new submission is emailed to you, with reply-to set to the sender. For Gmail use `smtp.gmail.com`, port 587 and an [App Password](https://myaccount.google.com/apppasswords). Without SMTP, submissions are saved and the email is only logged in the Convex dashboard.
- **Admin inbox** — open `/admin` and sign in with `ADMIN_PASSWORD`. Updates live as submissions arrive. Tabs per form type, mark handled, delete spam.
- **News** — the admin page's **News** tab is where you write, edit, publish, unpublish and delete articles. English is required; French is optional (French visitors see the English article, with a note, until you add it). Text is plain: leave a blank line between paragraphs. Articles can also be written as files in `content/news/` — they are published on every deploy (see `content/news/README.md`); the three starter articles live there.
- **Services and courses** — the admin page's **Services** and **Courses** tabs edit the cards on the Services and Training pages: text in English and French, icon, order, and for courses the category, level, format, **next intake date** and **price** (both shown on the course card; a past date is hidden automatically). Until you click **Start editing**, the site shows the built-in lists from `src/data/services.ts` and `src/data/courses.ts`; that button copies them into the database, and from then on the database is what the site shows. A service's or course's id can't be changed after it's created, because links and past submissions use it.
- **Testimonials** — the **Testimonials** tab adds testimonials (English, optional French) shown under “What farmers say” on the News page, next to any in `content/testimonials/`. Only publish testimonials people agreed to share.
- **Gallery** — the **Gallery** tab uploads photos (shrunk in the browser to at most 1600 px), with optional captions in both languages, reordering and deleting.
- **Notes and follow-ups** — every submission can carry a private note and a follow-up date; due and overdue follow-ups are highlighted in red.
- **Follow-up reminder** — every morning at 07:00 (Cameroon time), `NOTIFY_EMAIL` gets one email listing follow-ups due today or overdue, with contact details and your note. Nothing is sent when none are due. Needs the SMTP settings; set `FOLLOW_UP_REMINDERS=false` to turn it off.
- **Errors** — errors that happen in visitors' browsers are recorded (grouped, with a count, the page and the browser; no personal data) and listed in the admin page's **Errors** tab. The first time a new kind of error appears, `NOTIFY_EMAIL` gets an alert (at most 10 a day; `ERROR_ALERTS=false` turns them off). If a page crashes, visitors see a friendly “Something went wrong — reload” message in their language. After a deploy, tabs opened on the old version reload themselves once instead of failing to load pages. Errors not seen for 30 days are forgotten.
- **Download CSV** — each inbox tab has a **Download CSV** button: every submission of that type (including handled ones) with your notes and follow-up dates, ready for Excel or Google Sheets. Accents display correctly, and on a French-language computer the columns are separated with `;` as French Excel expects.
- **Stats** — the **Stats** tab shows page views per day and per page, and inquiries per service and per course, for the last 7, 30 or 90 days. Views are counted without cookies or personal data (page views, not unique visitors); Admin and automated browsers aren't counted.
- **Confirmation emails** — when a visitor who gave an email address books a consultation, registers for a course or applies for a job, they get a “we received your request” email in their language (with the course's next intake and price when set). Replies go to `NOTIFY_EMAIL`. Needs the SMTP settings; set `SEND_CONFIRMATIONS=false` to turn it off.
- **Job posts are moderated** — they arrive as *pending* and appear on the public jobs board only after **Approve & publish**. Employer contact details are never public.
- **Spam protection** — hidden honeypot field, a cap of 100 submissions per form per 10 minutes, and a 15-minute lockout after 10 wrong admin passwords.

### Importing from the old SQLite database

If you ran the earlier Express version and have a `poultryfarm.db` file:

```bash
npm run import:sqlite -- path/to/poultryfarm.db          # into your dev deployment
npm run import:sqlite -- path/to/poultryfarm.db --prod   # into production
```

Original dates and statuses are kept, and re-running skips rows already imported. Requires Node 22.18+.

## Deploying

1. In the Convex dashboard, create a production deploy key and set it as `CONVEX_DEPLOY_KEY` on your static host (Vercel, Netlify, Cloudflare Pages…).
2. Use `npm run deploy` as the build command, and `dist` as the output directory. This deploys the Convex functions and builds the site against the production URL.
3. Set production settings: `npx convex env set --prod ADMIN_PASSWORD ...` (plus `SITE_URL`, `NOTIFY_EMAIL`, `SMTP_*`).

### Search engines and link previews

The build pre-renders every public page (`scripts/prerender.mjs`): `/services` is served as `services.html` with the page's own content, title and description, plus the tags WhatsApp, Facebook and LinkedIn read to show a preview card. The browser then takes over with the live app. Pre-rendered pages are in English; French visitors see the French page straight away, without an English flash. Search engines are pointed at the French versions (`?lang=fr`) too.

The build also writes `robots.txt` (Admin is excluded) and `sitemap.xml`. Both need the site's public address: on Vercel the production domain is used automatically; on other hosts set `SITE_URL` (e.g. `https://poultrypath.com`) as a build environment variable. Without it, there's no sitemap and previews have no image.

Articles written in Admin get their title and summary in previews if they were published before the last deploy; newer ones show the general News preview until the next deploy.

`vercel.json` (`cleanUrls`) and `public/_redirects` (Netlify) serve those pages, and send everything else (Admin, unknown pages) to `app.html`, the plain app. `npm run preview` does the same locally.

Every push to GitHub runs the type checks, tests and a build (`.github/workflows/ci.yml`); a red cross on the commit means something broke.

## Project structure

```
convex/
  schema.ts     tables: submissions, news, services, courses, testimonials, photos, pageViews, adminSessions, rateLimits
  forms.ts      public form mutations (validation, honeypot, rate limit)
  jobs.ts       approved jobs for the public board
  admin.ts      admin sign-in, live inbox, status changes, delete
  notify.ts     email notifications (Node action, nodemailer)
  crons.ts      daily cleanup of expired admin sessions
  migrations.ts helper for the SQLite import
scripts/
  import-sqlite.ts
  prerender.mjs     writes pre-rendered pages, sitemap.xml and robots.txt after the build
src/
  components/   Navbar, Footer, ServiceCard, Modal, CtaBand, FormBits
  data/         services.ts, courses.ts, roadmap.ts, jobs.ts — built-in content
  entry-server.tsx  renders pages to HTML at build time (see scripts/prerender.mjs)
  lib/          forms.ts (error helpers), profit.ts (+ tests), format.ts, storage.ts
  pages/        one file per route, incl. Admin.tsx
```

## Before going live

- Set a strong `ADMIN_PASSWORD` and configure SMTP in the **production** Convex environment.
- Replace placeholder contact details in `Footer.tsx` / `Contact.tsx`.
- Hide the example job listings with `SHOW_SAMPLE_JOBS = false` in `src/data/jobs.ts` once you have real vacancies.
- Adjust the calculator defaults to typical prices in your market.
