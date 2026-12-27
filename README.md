# TARQROOM — Polaroid Publisher Storefront

Raw, cult-archive D2C storefront mockup built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Pages Included

- `/` — Editorial Home (Polaroid-first positioning, manifesto, issues, 6 uses, blind drop spotlight, archival prints, kraft packing ritual)
- `/shop` — Full Archive catalog with category filters and search
- `/studio` — Custom 9-frame Polaroid Roll builder (upload photos or load sample frames, captions, date stamps, flip-to-back letter notes)
- `/product/[slug]` — Product detail view with pack/size selector and optional free gift note
- `/checkout` — Pan-India shipping form, Google Sign-In UI, Razorpay checkout adapter, EmailJS order confirmation preview
- `/admin` — Solo-founder Console (Orders queue with 1-click `Packed` / `Dispatched` + EmailJS alert, drag-and-drop release uploader, stock control, integrations status)

## Plugging In Live Services

Copy `.env.example` to `.env.local` and fill in your keys:

- **Supabase** (`src/lib/supabase.ts`) — Google OAuth, Postgres DB, and Storage buckets
- **Razorpay** (`src/lib/razorpay.ts`) — Pan-India UPI / Cards / Netbanking checkout
- **EmailJS** (`src/lib/emailjs.ts`) — Automated order confirmation, dispatch tracking, and drop-waitlist emails
