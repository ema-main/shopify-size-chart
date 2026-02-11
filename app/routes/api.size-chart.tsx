import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { getChartForProduct, getOrCreateShop, getSizeChart } from "~/db/queries";

// Public API endpoint for the theme widget to fetch size chart data
export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const shopDomain = url.searchParams.get("shop");
  const productId = url.searchParams.get("product_id");
  const productTags = url.searchParams.get("tags")?.split(",").filter(Boolean) || [];
  const chartId = url.searchParams.get("chart_id");
  
  // CORS headers for storefront access
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "public, max-age=60", // Cache for 1 minute
  };
  
  // Handle preflight
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }
  
  // If chart_id is provided directly, fetch that chart
  if (chartId) {
    const chart = getSizeChart(parseInt(chartId, 10));
    
    if (!chart || !chart.is_active) {
      return json({ chart: null }, { status: 404, headers });
    }
    
    return json({
      chart: {
        id: chart.id,
        name: chart.name,
        columns: JSON.parse(chart.columns),
        rows: JSON.parse(chart.rows),
        defaultUnit: chart.default_unit,
      },
    }, { headers });
  }
  
  // Otherwise, look up chart by product
  if (!shopDomain) {
    return json({ error: "Missing shop parameter" }, { status: 400, headers });
  }
  
  const shop = getOrCreateShop(shopDomain);
  
  if (!productId && productTags.length === 0) {
    return json({ error: "Missing product_id or tags parameter" }, { status: 400, headers });
  }
  
  const chart = getChartForProduct(shop.id, productId || "", productTags);
  
  if (!chart) {
    return json({ chart: null }, { headers });
  }
  
  return json({
    chart: {
      id: chart.id,
      name: chart.name,
      columns: JSON.parse(chart.columns),
      rows: JSON.parse(chart.rows),
      defaultUnit: chart.default_unit,
    },
  }, { headers });
}
