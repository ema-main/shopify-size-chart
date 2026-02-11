import db, { type SizeChart, type ChartAssignment, type Shop } from './database';

// Shop queries
export function getOrCreateShop(shopDomain: string, accessToken?: string): Shop {
  const existing = db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(shopDomain) as Shop | undefined;
  
  if (existing) {
    if (accessToken && accessToken !== existing.access_token) {
      db.prepare('UPDATE shops SET access_token = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(accessToken, existing.id);
    }
    return db.prepare('SELECT * FROM shops WHERE id = ?').get(existing.id) as Shop;
  }
  
  const result = db.prepare('INSERT INTO shops (shop_domain, access_token) VALUES (?, ?)')
    .run(shopDomain, accessToken || null);
  
  return db.prepare('SELECT * FROM shops WHERE id = ?').get(result.lastInsertRowid) as Shop;
}

export function getShopByDomain(shopDomain: string): Shop | undefined {
  return db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(shopDomain) as Shop | undefined;
}

// Size chart queries
export function createSizeChart(
  shopId: number,
  name: string,
  columns: object[],
  rows: object[],
  options?: {
    description?: string;
    category?: string;
    defaultUnit?: 'cm' | 'inches';
  }
): SizeChart {
  const result = db.prepare(`
    INSERT INTO size_charts (shop_id, name, description, category, columns, rows, default_unit)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    shopId,
    name,
    options?.description || null,
    options?.category || null,
    JSON.stringify(columns),
    JSON.stringify(rows),
    options?.defaultUnit || 'cm'
  );
  
  return db.prepare('SELECT * FROM size_charts WHERE id = ?').get(result.lastInsertRowid) as SizeChart;
}

export function updateSizeChart(
  chartId: number,
  updates: {
    name?: string;
    description?: string;
    category?: string;
    columns?: object[];
    rows?: object[];
    defaultUnit?: 'cm' | 'inches';
    isActive?: boolean;
  }
): SizeChart | undefined {
  const fields: string[] = [];
  const values: (string | number | null)[] = [];
  
  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(updates.name);
  }
  if (updates.description !== undefined) {
    fields.push('description = ?');
    values.push(updates.description);
  }
  if (updates.category !== undefined) {
    fields.push('category = ?');
    values.push(updates.category);
  }
  if (updates.columns !== undefined) {
    fields.push('columns = ?');
    values.push(JSON.stringify(updates.columns));
  }
  if (updates.rows !== undefined) {
    fields.push('rows = ?');
    values.push(JSON.stringify(updates.rows));
  }
  if (updates.defaultUnit !== undefined) {
    fields.push('default_unit = ?');
    values.push(updates.defaultUnit);
  }
  if (updates.isActive !== undefined) {
    fields.push('is_active = ?');
    values.push(updates.isActive ? 1 : 0);
  }
  
  if (fields.length === 0) return getSizeChart(chartId);
  
  fields.push('updated_at = CURRENT_TIMESTAMP');
  values.push(chartId);
  
  db.prepare(`UPDATE size_charts SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  
  return getSizeChart(chartId);
}

export function getSizeChart(chartId: number): SizeChart | undefined {
  return db.prepare('SELECT * FROM size_charts WHERE id = ?').get(chartId) as SizeChart | undefined;
}

export function getSizeChartsByShop(shopId: number, includeInactive = false): SizeChart[] {
  const query = includeInactive
    ? 'SELECT * FROM size_charts WHERE shop_id = ? ORDER BY created_at DESC'
    : 'SELECT * FROM size_charts WHERE shop_id = ? AND is_active = 1 ORDER BY created_at DESC';
  
  return db.prepare(query).all(shopId) as SizeChart[];
}

export function deleteSizeChart(chartId: number): boolean {
  const result = db.prepare('DELETE FROM size_charts WHERE id = ?').run(chartId);
  return result.changes > 0;
}

// Chart assignment queries
export function assignChartToProduct(chartId: number, productId: string): ChartAssignment {
  // Remove existing assignment for this product
  db.prepare('DELETE FROM chart_assignments WHERE assignment_type = ? AND assignment_value = ?')
    .run('product', productId);
  
  const result = db.prepare(`
    INSERT INTO chart_assignments (chart_id, assignment_type, assignment_value)
    VALUES (?, 'product', ?)
  `).run(chartId, productId);
  
  return db.prepare('SELECT * FROM chart_assignments WHERE id = ?').get(result.lastInsertRowid) as ChartAssignment;
}

export function assignChartToCollection(chartId: number, collectionId: string): ChartAssignment {
  db.prepare('DELETE FROM chart_assignments WHERE assignment_type = ? AND assignment_value = ?')
    .run('collection', collectionId);
  
  const result = db.prepare(`
    INSERT INTO chart_assignments (chart_id, assignment_type, assignment_value)
    VALUES (?, 'collection', ?)
  `).run(chartId, collectionId);
  
  return db.prepare('SELECT * FROM chart_assignments WHERE id = ?').get(result.lastInsertRowid) as ChartAssignment;
}

export function assignChartToTag(chartId: number, tag: string): ChartAssignment {
  db.prepare('DELETE FROM chart_assignments WHERE assignment_type = ? AND assignment_value = ?')
    .run('tag', tag);
  
  const result = db.prepare(`
    INSERT INTO chart_assignments (chart_id, assignment_type, assignment_value)
    VALUES (?, 'tag', ?)
  `).run(chartId, tag);
  
  return db.prepare('SELECT * FROM chart_assignments WHERE id = ?').get(result.lastInsertRowid) as ChartAssignment;
}

export function getChartAssignments(chartId: number): ChartAssignment[] {
  return db.prepare('SELECT * FROM chart_assignments WHERE chart_id = ?').all(chartId) as ChartAssignment[];
}

export function removeAssignment(assignmentId: number): boolean {
  const result = db.prepare('DELETE FROM chart_assignments WHERE id = ?').run(assignmentId);
  return result.changes > 0;
}

export function getChartForProduct(shopId: number, productId: string, productTags: string[] = []): SizeChart | undefined {
  // First check direct product assignment
  const directAssignment = db.prepare(`
    SELECT sc.* FROM size_charts sc
    JOIN chart_assignments ca ON sc.id = ca.chart_id
    WHERE sc.shop_id = ? AND sc.is_active = 1
    AND ca.assignment_type = 'product' AND ca.assignment_value = ?
  `).get(shopId, productId) as SizeChart | undefined;
  
  if (directAssignment) return directAssignment;
  
  // Then check tag assignments
  if (productTags.length > 0) {
    const placeholders = productTags.map(() => '?').join(',');
    const tagAssignment = db.prepare(`
      SELECT sc.* FROM size_charts sc
      JOIN chart_assignments ca ON sc.id = ca.chart_id
      WHERE sc.shop_id = ? AND sc.is_active = 1
      AND ca.assignment_type = 'tag' AND ca.assignment_value IN (${placeholders})
      LIMIT 1
    `).get(shopId, ...productTags) as SizeChart | undefined;
    
    if (tagAssignment) return tagAssignment;
  }
  
  return undefined;
}
