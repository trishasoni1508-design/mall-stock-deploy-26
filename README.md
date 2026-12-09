# DataPulse AI — 3D Interactive Mall Stock Intelligence Dashboard (₹ INR)

An interactive 3D glassmorphic and isometric analytics web app for **Challenge 2: Intelligence & Prediction ("Make Data Think")**.

## Highlights

- **3D Glassmorphic Cosmic Aesthetic**: Deep `#090812` backdrop with ambient neon glows, frosted glass cards (`backdrop-filter: blur(16px)`), 3D perspective depth (`perspective: 1200px`), and mouse-hover 3D card tilt.
- **Interactive 3D Isometric Mall Store Visualizer**: Glowing 3D isometric blocks for **Fashion 👗**, **Electronics 📱**, **Beauty 💄**, and **Footwear 👟** whose height and neon glow dynamically reflect stock health and profit. Clicking any store block or sidebar category switches the theme, greeting (`Hello, Mall Manager 👋`), and filters predictions.
- **Clickable 3D Drill-Down KPIs**: Click **Total Stock 📦**, **Stockout Risk ⚠️**, **Profit / Benefit 📈**, or **Loss / Dead-Stock Risk 📉** to immediately filter and inspect the SKU table.
- **Multi-Type 3D-Styled Charts**: Gradient Area Wave Chart (7-day stockout forecast), 3D-Shaded Donut Ring Chart (Profit vs. Dead-Stock Capital), and 3D Bar Comparison Chart (Store-wise 14-day reorder budget in ₹).
- **Excel-Safe CSV Export**: Wraps exported `YYYY-MM-DD` dates as `="YYYY-MM-DD"` text strings so Excel never renders `#####`.

## Testing & Build

```bash
npm test
npm run build
```
