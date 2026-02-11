import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'size-chart.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Initialize schema
db.exec(`
  -- Shops table for multi-tenant support
  CREATE TABLE IF NOT EXISTS shops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_domain TEXT UNIQUE NOT NULL,
    access_token TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- Size charts table
  CREATE TABLE IF NOT EXISTS size_charts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT, -- shirts, pants, shoes, etc.
    columns TEXT NOT NULL, -- JSON array of column definitions
    rows TEXT NOT NULL, -- JSON array of row data
    default_unit TEXT DEFAULT 'cm', -- cm or inches
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id)
  );

  -- Product assignments - links charts to products/collections
  CREATE TABLE IF NOT EXISTS chart_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chart_id INTEGER NOT NULL,
    assignment_type TEXT NOT NULL, -- 'product', 'collection', 'tag'
    assignment_value TEXT NOT NULL, -- product ID, collection ID, or tag name
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chart_id) REFERENCES size_charts(id) ON DELETE CASCADE
  );

  -- Indexes for performance
  CREATE INDEX IF NOT EXISTS idx_size_charts_shop ON size_charts(shop_id);
  CREATE INDEX IF NOT EXISTS idx_chart_assignments_chart ON chart_assignments(chart_id);
  CREATE INDEX IF NOT EXISTS idx_chart_assignments_value ON chart_assignments(assignment_type, assignment_value);
`);

export default db;

// Type definitions
export interface Shop {
  id: number;
  shop_domain: string;
  access_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface SizeChart {
  id: number;
  shop_id: number;
  name: string;
  description: string | null;
  category: string | null;
  columns: string; // JSON string
  rows: string; // JSON string
  default_unit: 'cm' | 'inches';
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface ChartAssignment {
  id: number;
  chart_id: number;
  assignment_type: 'product' | 'collection' | 'tag';
  assignment_value: string;
  created_at: string;
}

// Column definition for size charts
export interface ColumnDef {
  id: string;
  label: string;
  type: 'size' | 'measurement';
  unit?: 'cm' | 'inches';
}

// Row data
export interface RowData {
  id: string;
  cells: Record<string, string | number>;
}
