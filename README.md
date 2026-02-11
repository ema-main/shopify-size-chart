# Shopify Size Chart App

A Shopify app that allows fashion and apparel merchants to create and manage size guides for their products.

## Features

- **Size Chart Builder** — Create tables with custom columns (S/M/L/XL, measurements)
- **Multiple Charts** — Different charts for different product types (shoes, shirts, pants)
- **Assign to Products** — Link charts to products via tags
- **Popup Widget** — "Size Guide" button on product pages opens modal
- **Unit Conversion** — Toggle between cm/inches with automatic conversion

## Tech Stack

- **Remix** — Shopify's recommended app framework
- **Polaris** — Shopify's design system for admin UI
- **Theme App Extension** — For the storefront popup widget
- **SQLite + WAL mode** — Using better-sqlite3 (no Prisma)
- **TypeScript** — Type-safe development

## Project Structure

```
shopify-size-chart/
├── app/
│   ├── components/
│   │   ├── SizeChartBuilder.tsx    # Visual chart editor
│   │   └── ProductAssignment.tsx   # Tag/product assignment UI
│   ├── db/
│   │   ├── database.ts             # SQLite setup & schema
│   │   └── queries.ts              # Database operations
│   ├── routes/
│   │   ├── _index.tsx              # Dashboard - list charts
│   │   ├── charts.new.tsx          # Create new chart
│   │   ├── charts.$id.tsx          # Edit existing chart
│   │   └── api.size-chart.tsx      # Public API for widget
│   ├── root.tsx
│   ├── entry.client.tsx
│   └── entry.server.tsx
├── extensions/
│   └── size-chart-widget/
│       ├── shopify.extension.toml
│       ├── blocks/
│       │   └── size-guide.liquid   # Theme app block
│       └── assets/
│           └── size-guide.css
├── data/                           # SQLite database (gitignored)
├── shopify.app.toml
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Setup

### Prerequisites

- Node.js 18+
- A Shopify Partner account
- A development store

### Installation

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd shopify-size-chart
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Update `shopify.app.toml` with your app credentials:
   ```toml
   client_id = "YOUR_CLIENT_ID"
   application_url = "https://your-app-url.com"
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

### Database

The app uses SQLite with WAL mode for the database. The database file is created automatically in the `data/` directory on first run.

Schema:
- `shops` — Multi-tenant shop records
- `size_charts` — Size chart definitions (name, columns, rows, unit)
- `chart_assignments` — Links charts to products/tags

## Usage

### Creating a Size Chart

1. Click "Create Size Chart" from the dashboard
2. Enter a name and optional description/category
3. Add columns (sizes like S/M/L or measurements like Chest/Waist)
4. Add rows for each size
5. Set the default unit (cm or inches)
6. Save the chart

### Assigning to Products

1. Open a size chart
2. Go to the "Assign to Products" section
3. Add product tags (e.g., "shirts", "dresses")
4. All products with matching tags will show the size guide

### Theme Widget Setup

1. In your Shopify admin, go to Online Store > Themes
2. Click Customize on your theme
3. Navigate to a product page template
4. Add the "Size Guide" app block
5. Configure the button style and colors
6. Set your app URL in the block settings

## API

### GET /api/size-chart

Fetches the size chart for a product.

**Parameters:**
- `shop` — Shop domain (required)
- `product_id` — Shopify product ID
- `tags` — Comma-separated product tags
- `chart_id` — Direct chart ID (optional)

**Response:**
```json
{
  "chart": {
    "id": 1,
    "name": "Men's T-Shirt Sizes",
    "columns": [
      { "id": "size", "label": "Size", "type": "size" },
      { "id": "chest", "label": "Chest", "type": "measurement" }
    ],
    "rows": [
      { "id": "1", "cells": { "size": "S", "chest": "86" } }
    ],
    "defaultUnit": "cm"
  }
}
```

## Development

### Type Checking

```bash
npm run typecheck
```

### Build

```bash
npm run build
```

### Deploy

```bash
npm run deploy
```

## License

MIT
