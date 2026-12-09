# DataPulse AI — Mall Inventory & Stock Intelligence Dashboard (₹ INR)

A fast, pure client-side single-page web application for **Challenge 2: Intelligence & Prediction ("Make Data Think")**. Upload any CSV file or click **Load Mall Stock Sample Data (₹)** to track mall department inventory, detect supply surges and shortage risks with plain-English alerts, and forecast the next 7 days in Indian Rupees (`₹` / `en-IN`).

## Core Capabilities

- **One-Click Mall Stock Sample (₹ INR) & CSV Upload**: Instant 30-day Indian Shopping Mall dataset across *Groceries & FMCG*, *Fashion & Apparel*, *Electronics & Gadgets*, *Home & Kitchen*, and *Beauty & Personal Care*, plus drag-and-drop CSV upload and template download.
- **Plain-English Stock Alerts (Zero Math Jargon)**: Automatically flags unusual supply surges (e.g., `₹2,85,000` Weekend Mega Sale Electronics restock) and sudden shortage drops (e.g., `₹12,000` Groceries supplier delay) with clear everyday explanations.
- **Department & Day-of-Week Insights**: Identifies the **Top Mall Department**, **Busiest Day of the Week**, and monthly stock flow trend.
- **Next 7-Day Stock Forecast**: Projects upcoming 7-day stock demand in ₹ with a dashed forecast line and expected range band.
- **Activity Log & CSV Export**: Filterable (`All`, `Alerts`, `Normal`), searchable, and sortable daily stock log plus sanitized CSV Insights Report export.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm test
npm run build
```

## Deployment (Vercel / Netlify)

Deploy directly as a static Vite site:
- **Build command**: `npm run build`
- **Output directory**: `dist`
