import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, Link } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Button,
  EmptyState,
  ResourceList,
  ResourceItem,
  Text,
  Badge,
  InlineStack,
  BlockStack,
  Box,
  Banner,
} from "@shopify/polaris";
import { PlusIcon } from "@shopify/polaris-icons";
import { AppProvider } from "@shopify/polaris";
import enTranslations from "@shopify/polaris/locales/en.json";
import { getSizeChartsByShop, getOrCreateShop, getChartAssignments } from "~/db/queries";

export async function loader({ request }: LoaderFunctionArgs) {
  // In production, get shop from session/auth
  // For demo, use a test shop
  const shopDomain = "demo-shop.myshopify.com";
  const shop = getOrCreateShop(shopDomain);
  
  const charts = getSizeChartsByShop(shop.id, true);
  
  // Get assignment counts for each chart
  const chartsWithAssignments = charts.map(chart => {
    const assignments = getChartAssignments(chart.id);
    return {
      ...chart,
      assignmentCount: assignments.length,
      columns: JSON.parse(chart.columns),
      rows: JSON.parse(chart.rows),
    };
  });
  
  return json({ charts: chartsWithAssignments, shopDomain });
}

export default function Index() {
  const { charts, shopDomain } = useLoaderData<typeof loader>();

  return (
    <AppProvider i18n={enTranslations}>
      <Page
        title="Size Charts"
        primaryAction={
          <Button variant="primary" icon={PlusIcon} url="/charts/new">
            Create Size Chart
          </Button>
        }
      >
        <Layout>
          <Layout.Section>
            <Banner tone="info">
              <p>
                Create size charts and assign them to products using tags. 
                The size guide widget will automatically appear on product pages.
              </p>
            </Banner>
          </Layout.Section>

          <Layout.Section>
            {charts.length === 0 ? (
              <Card>
                <EmptyState
                  heading="Create your first size chart"
                  action={{ content: "Create Size Chart", url: "/charts/new" }}
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>
                    Help your customers find the perfect fit with detailed size guides.
                    Create custom size charts for different product categories.
                  </p>
                </EmptyState>
              </Card>
            ) : (
              <Card padding="0">
                <ResourceList
                  resourceName={{ singular: "size chart", plural: "size charts" }}
                  items={charts}
                  renderItem={(chart) => {
                    const { id, name, category, is_active, columns, rows, assignmentCount } = chart;
                    
                    return (
                      <ResourceItem
                        id={String(id)}
                        url={`/charts/${id}`}
                        accessibilityLabel={`View ${name}`}
                      >
                        <InlineStack align="space-between" blockAlign="center">
                          <BlockStack gap="100">
                            <InlineStack gap="200" align="center">
                              <Text as="h3" variant="bodyMd" fontWeight="bold">
                                {name}
                              </Text>
                              {!is_active && (
                                <Badge tone="warning">Inactive</Badge>
                              )}
                              {category && (
                                <Badge>{category}</Badge>
                              )}
                            </InlineStack>
                            <Text as="p" variant="bodySm" tone="subdued">
                              {columns.length} columns · {rows.length} sizes · {assignmentCount} assignments
                            </Text>
                          </BlockStack>
                          
                          <Button url={`/charts/${id}`}>Edit</Button>
                        </InlineStack>
                      </ResourceItem>
                    );
                  }}
                />
              </Card>
            )}
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">Quick Tips</Text>
                
                <BlockStack gap="200">
                  <Text as="h3" variant="headingSm">📏 Creating Charts</Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    Add columns for sizes (S, M, L) and measurements (chest, waist, hips).
                    Measurements auto-convert between cm and inches.
                  </Text>
                </BlockStack>

                <BlockStack gap="200">
                  <Text as="h3" variant="headingSm">🏷️ Using Tags</Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    Assign charts to product tags like "shirts" or "dresses".
                    All products with that tag will show the size guide.
                  </Text>
                </BlockStack>

                <BlockStack gap="200">
                  <Text as="h3" variant="headingSm">🎨 Theme Widget</Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    Enable the Size Guide app block in your theme customizer
                    to show the popup button on product pages.
                  </Text>
                </BlockStack>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    </AppProvider>
  );
}
