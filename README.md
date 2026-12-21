# Olohomes CRM

Furniture-showroom CRM (leads, pipeline, reminders, meetings, catalog, orders, scoreboard, reports) — converted from a single HTML file into a React + Vite + Tailwind project.

## Run it

You need **Node.js 20+** installed.

```bash
npm install      # once, downloads the libraries
npm run dev      # starts the app at http://localhost:5173
```

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Makes a production version in `dist/` (upload this folder to any static host) |
| `npm run preview` | Serves the `dist/` build locally to check it |

First launch shows **Set up your CRM** — create the owner account (mobile + password). On the dashboard, **Load example data** fills it with sample leads, orders and products. The example team members have no logins; give one a password from *Admin panel → Team → Edit* to log in as them.

## Where things are

```
src/
├── main.jsx            React entry point
├── App.jsx             Mounts the CRM and boots it
├── index.css           Tailwind + CRM styles
├── styles/crm.css      All the original design (colours, layout, dark mode)
└── crm/
    ├── app/
    │   ├── boot.js       Startup: loads data, logs you back in, starts alarms
    │   ├── render.js     Sidebar, bottom tab bar, picks which screen to show
    │   └── actions.js    Every button click / form / drag-and-drop handler
    ├── views/            One file per screen (dashboard, leads, orders, …)
    │   └── index.js      Loads all screens
    ├── ui/
    │   ├── modal.js      Pop-up dialogs + form helpers
    │   └── charts.js     SVG bar/donut charts + Reports screen
    └── lib/
        ├── utils.js          Small helpers (dates, ₹ money format, icons, toasts)
        ├── constants.js      Pipeline stages, lead sources, categories
        ├── store.js          Saving and loading data
        ├── session.js        Logged-in user, roles, settings
        ├── automationRules.js Auto follow-up tasks
        ├── alarms.js         Reminder sounds + banners
        ├── scoring.js        Points + Scoreboard screen
        ├── sampleData.js     Example data
        └── …                 voice notes, images, files, art, auth, lead helpers
```

**Want to change something?** e.g. pipeline stages → `lib/constants.js`; dashboard layout → `views/dashboard.js`; colours → top of `styles/crm.css`.

## Good to know

- **Data lives in Supabase** (project `gvnfdlzeynrfhyijuubz`), shared live by the whole team. Each list has its own table (`leads`, `orders`, `team`, `products`, `meetings`, `tasks`, `notes`, `albums`, `photos`, `settings`) with one column per field; anything without its own column is kept in the `extra` column. The layout is defined in [src/crm/lib/tables.js](src/crm/lib/tables.js); after changing it, run `npm run schema` and paste the new [supabase/schema.sql](supabase/schema.sql) into the Supabase SQL Editor (safe to re-run). Only signed-in active team members can read or change data, and only admins can change the team list.
- **Logins** are Supabase users: mobile number + password (at least 6 characters). The owner account is created on first launch; admins add everyone else from *Admin panel → Team*.
- **Server functions** in `api/` (run by Vercel) create, update and delete logins. They need the Vercel environment variable `SUPABASE_SECRET_KEY` (the Supabase secret key). Never put that key in `src/` — the browser only uses the publishable key.
- `npm run dev` talks to the same live database, but the `api/` functions only run on Vercel (or with `npx vercel dev`), so adding team members works only there. Setting `VITE_SUPABASE_URL=` to empty in `.env.local` switches to browser-only preview mode.
- Screens are built as HTML strings, not JSX components. React hosts the app and Tailwind classes work anywhere, but rewriting each screen as real React components is a good next step.
- Microphone recording, notifications and alarm sounds need the page served from `localhost` or HTTPS.

## December 2026 update / ഡിസംബർ 2026 അപ്‌ഡേറ്റ്

| What changed | മാറ്റം |
|---|---|
| **Billing** screen (uses the *Orders & payments* access): estimate, quotation, invoice, receipt, work order, delivery challan. No GST for now; tick *Registered for GST* in Billing → Settings later. Bills are kept as records in the `settings` table, so no database change is needed. | **Billing** സ്ക്രീൻ: എസ്റ്റിമേറ്റ്, ക്വട്ടേഷൻ, ഇൻവോയ്സ്, രസീത്, വർക്ക് ഓർഡർ, ഡെലിവറി ചലാൻ. ഇപ്പോൾ GST ഇല്ല. ഡാറ്റാബേസ് മാറ്റം വേണ്ട. |
| **Corporate A4 PDFs** on the OLO HOMES letterhead (gold logo, address, phone, Instagram, Linktree, page numbers): all bills, order confirmation (Orders), customer statement, sales report (Reports), leads report (Leads), and blank enquiry / site measurement / installation handover forms (Billing → Forms & reports). | എല്ലാ PDF-നും OLO HOMES A4 ലെറ്റർഹെഡ്: ബില്ലുകൾ, ഓർഡർ, സ്റ്റേറ്റ്മെന്റ്, റിപ്പോർട്ടുകൾ, ഫോമുകൾ. |
| **Win rate** is now won ÷ (won + lost); it used to divide by all leads (11 won showed as 1%). | **Win rate** ഇപ്പോൾ won ÷ (won + lost). |
| **Quiet-lead reminders** are capped at 10 open per person, warmest leads first, plus one summary. Managers can close the old pile from Reminders (*Close old nudges*); they move to Completed, nothing is deleted. | **3 ദിവസം അനക്കമില്ലാത്ത ലീഡ് റിമൈൻഡർ** ഒരാൾക്ക് 10 വരെ മാത്രം. പഴയ കൂമ്പാരം ഒറ്റ ക്ലിക്കിൽ അടയ്ക്കാം. |
| **Reminders** has Today / Overdue / Upcoming / Completed tabs; leads without a name show their phone number instead of "No name". | **Reminders**-ൽ ടാബുകൾ; പേരില്ലാത്ത ലീഡിന് ഫോൺ നമ്പർ. |
| **Olo Homes details** (from linktr.ee/hello.olohomes) in `src/crm/lib/brand.js`: social channels, quick replies with address and Google review link, bedroom-set categories. | ഒലോ ഹോംസ് വിവരങ്ങൾ `brand.js`-ൽ: സോഷ്യൽ ലിങ്കുകൾ, മെസേജുകൾ, കാറ്റഗറികൾ. |
