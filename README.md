# HOMEFY HOMES CRM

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

First launch shows **Set up your CRM** — create the owner account (mobile + 4-digit PIN). On the dashboard, **Load example data** fills it with sample leads, orders and products. Sample team logins: `9811111111` / PIN `1111` (manager), `9822222222` / `2222` (sales).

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

- **Data is shared through Supabase**: one table per record type (`leads`, `orders`, `products`, `meetings`, `tasks`, `team`, `notes`, `albums`, `photos`, `settings`), and photos/voice notes in the `crm-media` Storage bucket. Create them by running `supabase/schema.sql` in the Supabase SQL Editor. Until then the app keeps using the older single table `crm_docs`, and on first start with the new tables it copies that data across. Copy `.env.example` to `.env.local` and fill in the publishable key; on Vercel the same `VITE_SUPABASE_*` variables are set in project settings. Live site: https://crm.teamhomefy.in
- Screens are built as HTML strings, not JSX components. React hosts the app and Tailwind classes work anywhere, but rewriting each screen as real React components is a good next step.
- Microphone recording, notifications and alarm sounds need the page served from `localhost` or HTTPS.
