# PharmaGO

PharmaGO is a responsive website (phone and computer) that helps elderly people in Tashkent
find medicines, compare prices across pharmacies and order delivery by drone or courier. It has
large text and buttons, and a health profile that warns when a medicine is not recommended for
the user's conditions. It is a university MVP: there is no backend, and all data is demo data.

- **Version:** 1.0.0
- **Live demo:** https://pharmago-sooty.vercel.app/
- **Repository:** https://github.com/melis2006/pharmago

## Features

- Search medicines by name, symptom or category, including voice search
- Compare prices of the same medicine across pharmacies
- Health profile with a red "Not recommended for you" warning on conflicting medicines
- Cart and checkout
- Delivery by drone or courier with live order tracking
- Orders: current orders (tracking) and past orders (details)
- Emergency screen: call 103 (after confirmation) and an urgent phone order form
- "Call me back" request for an operator
- Admin panel: orders, pharmacy stock, drone fleet and operator requests
- Privacy page with "Delete my data"

## Requirements

- [Node.js](https://nodejs.org/) 22 (the version used by CI; newer versions also work)
- npm (comes with Node.js)

## Setup and run

1. Clone the repository:
   ```sh
   git clone https://github.com/melis2006/pharmago.git
   cd pharmago
   ```
2. Install dependencies: `npm install`
3. Start the dev server: `npm run dev`
4. Open the address it prints: **http://localhost:8080/**
5. Log in:
   - **User:** anyone can register. Click "I already have an account — Log in" (or open
     `/login`) and enter any name, a full phone number and a password of 4+ characters.
     "Get started" lets you browse without an account.
   - **Admin:** open http://localhost:8080/admin (or Profile → Admin panel) and log in with
     **admin / admin**.

Press `Ctrl+C` in the terminal to stop the server.

## Other commands

- `npm test` — runs the automated tests (Vitest) once.
- `npm run lint` — checks the code with ESLint and Prettier.
- `npm run build` — builds the production version for Vercel into `.vercel/output/`.

## Limitations

- No backend: all data is demo data saved in your browser (localStorage).
- Payments, ambulance-operator requests and drone delivery are simulated. Only "Call 103" on
  the Emergency screen places a real phone call, and only after you confirm.
- Voice search needs Chrome or Edge and an internet connection (the browser sends the audio to
  its speech service). It does not work in Firefox; the microphone button is hidden there.
- English only.

## Deploy

The live demo runs on [Vercel](https://vercel.com). `npm run build` already produces Vercel's
output format, so no configuration and **no environment variables** are needed: import the
`melis2006/pharmago` repository on [vercel.com/new](https://vercel.com/new), keep the default
settings and click **Deploy**. Every push to `main` deploys a new version.

## Project structure

- `src/routes/` — one file per page (file-based routing with TanStack Router)
- `src/components/` — shared UI: header, buttons, forms, medicine cards, `ui/` (shadcn)
- `src/lib/` — logic and demo data: medicines, prices, health warnings, orders, the store
- `src/test/` — automated tests, named after the user-story acceptance criteria
- `docs/` — `testing.md` (user stories → tests) and `security.md` (privacy risks and checks)
