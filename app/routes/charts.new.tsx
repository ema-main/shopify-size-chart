import { json, redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { useActionData, useNavigation, Form } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  TextField,
  Select,
  Button,
  Banner,
  BlockStack,
  InlineStack,
  Text,
  FormLayout,
} from "@shopify/polaris";
import { AppProvider } from "@shopify/polaris";
import enTranslations from "@shopify/polaris/locales/en.json";
import { useState } from "react";
import { SizeChartBuilder, type Column, type Row } from "~/components/SizeChartBuilder";
import { createSizeChart, getOrCreateShop } from "~/db/queries";

export async function loader({ request }: LoaderFunctionArgs) {
  return json({});
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const category = formData.get("category") as string;
  const columnsJson = formData.get("columns") as string;
  const rowsJson = formData.get("rows") as string;
  const defaultUnit = formData.get("defaultUnit") as 'cm' | 'inches';
  
  if (!name?.trim()) {
    return json({ error: "Name is required" }, { status: 400 });
  }
  
  let columns: Column[];
  let rows: Row[];
  
  try {
    columns = JSON.parse(columnsJson || "[]");
    rows = JSON.parse(rowsJson || "[]");
  } catch (e) {
    return json({ error: "Invalid chart data" }, { status: 400 });
  }
  
  if (columns.length === 0) {
    return json({ error: "At least one column is required" }, { status: 400 });
  }
  
  // Get shop (demo mode)
  const shopDomain = "demo-shop.myshopify.com";
  const shop = getOrCreateShop(shopDomain);
  
  const chart = createSizeChart(
    shop.id,
    name,
    columns,
    rows,
    {
      description: description || undefined,
      category: category || undefined,
      defaultUnit: defaultUnit || 'cm',
    }
  );
  
  return redirect(`/charts/${chart.id}`);
}

export default function NewSizeChart() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [chartData, setChartData] = useState<{
    columns: Column[];
    rows: Row[];
    unit: 'cm' | 'inches';
  }>({
    columns: [
      { id: 'size', label: 'Size', type: 'size' },
      { id: 'chest', label: 'Chest', type: 'measurement' },
      { id: 'waist', label: 'Waist', type: 'measurement' },
      { id: 'hips', label: 'Hips', type: 'measurement' },
    ],
    rows: [
      { id: '1', cells: { size: 'S', chest: '86', waist: '71', hips: '91' } },
      { id: '2', cells: { size: 'M', chest: '91', waist: '76', hips: '96' } },
      { id: '3', cells: { size: 'L', chest: '96', waist: '81', hips: '101' } },
      { id: '4', cells: { size: 'XL', chest: '101', waist: '86', hips: '106' } },
    ],
    unit: 'cm',
  });

  const categoryOptions = [
    { label: "Select a category", value: "" },
    { label: "Shirts & Tops", value: "shirts" },
    { label: "Pants & Bottoms", value: "pants" },
    { label: "Dresses", value: "dresses" },
    { label: "Shoes", value: "shoes" },
    { label: "Outerwear", value: "outerwear" },
    { label: "Accessories", value: "accessories" },
    { label: "Kids", value: "kids" },
    { label: "Other", value: "other" },
  ];

  return (
    <AppProvider i18n={enTranslations}>
      <Page
        title="Create Size Chart"
        backAction={{ content: "Size Charts", url: "/" }}
      >
        <Form method="post">
          <input type="hidden" name="columns" value={JSON.stringify(chartData.columns)} />
          <input type="hidden" name="rows" value={JSON.stringify(chartData.rows)} />
          <input type="hidden" name="defaultUnit" value={chartData.unit} />
          
          <Layout>
            {actionData?.error && (
              <Layout.Section>
                <Banner tone="critical">
                  <p>{actionData.error}</p>
                </Banner>
              </Layout.Section>
            )}
            
            <Layout.Section>
              <BlockStack gap="400">
                <Card>
                  <BlockStack gap="400">
                    <Text as="h2" variant="headingMd">Chart Details</Text>
                    
                    <FormLayout>
                      <TextField
                        label="Chart Name"
                        name="name"
                        value={name}
                        onChange={setName}
                        placeholder="e.g., Men's T-Shirt Size Guide"
                        autoComplete="off"
                        requiredIndicator
                      />
                      
                      <TextField
                        label="Description"
                        name="description"
                        value={description}
                        onChange={setDescription}
                        placeholder="Optional description for internal reference"
                        autoComplete="off"
                        multiline={2}
                      />
                      
                      <Select
                        label="Category"
                        name="category"
                        options={categoryOptions}
                        value={category}
                        onChange={setCategory}
                      />
                    </FormLayout>
                  </BlockStack>
                </Card>

                <SizeChartBuilder
                  initialColumns={chartData.columns}
                  initialRows={chartData.rows}
                  defaultUnit={chartData.unit}
                  onChange={setChartData}
                />
              </BlockStack>
            </Layout.Section>

            <Layout.Section variant="oneThird">
              <BlockStack gap="400">
                <Card>
                  <BlockStack gap="400">
                    <Text as="h2" variant="headingMd">Preview</Text>
                    <Text as="p" variant="bodySm" tone="subdued">
                      This is how your size chart will appear in the popup widget on product pages.
                    </Text>
                    
                    <div style={{ 
                      border: '1px solid var(--p-color-border)', 
                      borderRadius: 'var(--p-border-radius-200)',
                      padding: 'var(--p-space-400)',
                      background: 'var(--p-color-bg-surface)'
                    }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                        <thead>
                          <tr>
                            {chartData.columns.map(col => (
                              <th key={col.id} style={{ 
                                padding: '8px', 
                                borderBottom: '2px solid var(--p-color-border)',
                                textAlign: 'left',
                                fontWeight: 600
                              }}>
                                {col.label}
                                {col.type === 'measurement' && (
                                  <span style={{ fontWeight: 400, color: 'var(--p-color-text-subdued)' }}>
                                    {' '}({chartData.unit})
                                  </span>
                                )}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {chartData.rows.slice(0, 4).map((row, i) => (
                            <tr key={row.id}>
                              {chartData.columns.map(col => (
                                <td key={col.id} style={{ 
                                  padding: '8px', 
                                  borderBottom: '1px solid var(--p-color-border-subdued)',
                                  background: i % 2 === 0 ? 'transparent' : 'var(--p-color-bg-surface-secondary)'
                                }}>
                                  {row.cells[col.id] || '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {chartData.rows.length > 4 && (
                        <Text as="p" variant="bodySm" tone="subdued" alignment="center">
                          +{chartData.rows.length - 4} more sizes
                        </Text>
                      )}
                    </div>
                  </BlockStack>
                </Card>

                <Card>
                  <BlockStack gap="300">
                    <Button
                      variant="primary"
                      submit
                      loading={isSubmitting}
                      disabled={!name.trim()}
                      fullWidth
                    >
                      Create Size Chart
                    </Button>
                    <Button url="/" fullWidth>Cancel</Button>
                  </BlockStack>
                </Card>
              </BlockStack>
            </Layout.Section>
          </Layout>
        </Form>
      </Page>
    </AppProvider>
  );
}
