import { json, redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, useActionData, useNavigation, Form, useSubmit } from "@remix-run/react";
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
  Modal,
  Badge,
} from "@shopify/polaris";
import { AppProvider } from "@shopify/polaris";
import enTranslations from "@shopify/polaris/locales/en.json";
import { useState, useCallback } from "react";
import { SizeChartBuilder, type Column, type Row } from "~/components/SizeChartBuilder";
import { ProductAssignment } from "~/components/ProductAssignment";
import {
  getSizeChart,
  updateSizeChart,
  deleteSizeChart,
  getChartAssignments,
  assignChartToTag,
  removeAssignment,
} from "~/db/queries";

export async function loader({ params }: LoaderFunctionArgs) {
  const chartId = parseInt(params.id || "0", 10);
  
  if (!chartId) {
    throw new Response("Not Found", { status: 404 });
  }
  
  const chart = getSizeChart(chartId);
  
  if (!chart) {
    throw new Response("Not Found", { status: 404 });
  }
  
  const assignments = getChartAssignments(chartId);
  
  return json({
    chart: {
      ...chart,
      columns: JSON.parse(chart.columns),
      rows: JSON.parse(chart.rows),
    },
    assignments,
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const chartId = parseInt(params.id || "0", 10);
  const formData = await request.formData();
  const intent = formData.get("intent") as string;
  
  if (intent === "delete") {
    deleteSizeChart(chartId);
    return redirect("/");
  }
  
  if (intent === "assign-tag") {
    const tag = formData.get("tag") as string;
    if (tag?.trim()) {
      assignChartToTag(chartId, tag.trim().toLowerCase());
    }
    return json({ success: true });
  }
  
  if (intent === "remove-assignment") {
    const assignmentId = parseInt(formData.get("assignmentId") as string, 10);
    if (assignmentId) {
      removeAssignment(assignmentId);
    }
    return json({ success: true });
  }
  
  // Update chart
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const category = formData.get("category") as string;
  const columnsJson = formData.get("columns") as string;
  const rowsJson = formData.get("rows") as string;
  const defaultUnit = formData.get("defaultUnit") as 'cm' | 'inches';
  const isActive = formData.get("isActive") === "true";
  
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
  
  updateSizeChart(chartId, {
    name,
    description: description || undefined,
    category: category || undefined,
    columns,
    rows,
    defaultUnit: defaultUnit || 'cm',
    isActive,
  });
  
  return json({ success: true, message: "Size chart updated successfully" });
}

export default function EditSizeChart() {
  const { chart, assignments } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const submit = useSubmit();
  const isSubmitting = navigation.state === "submitting";
  
  const [name, setName] = useState(chart.name);
  const [description, setDescription] = useState(chart.description || "");
  const [category, setCategory] = useState(chart.category || "");
  const [isActive, setIsActive] = useState(!!chart.is_active);
  const [chartData, setChartData] = useState<{
    columns: Column[];
    rows: Row[];
    unit: 'cm' | 'inches';
  }>({
    columns: chart.columns,
    rows: chart.rows,
    unit: chart.default_unit as 'cm' | 'inches',
  });
  
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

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

  const handleAssignTag = useCallback((type: string, value: string) => {
    const formData = new FormData();
    formData.append("intent", "assign-tag");
    formData.append("tag", value);
    submit(formData, { method: "post" });
  }, [submit]);

  const handleRemoveAssignment = useCallback((assignmentId: number) => {
    const formData = new FormData();
    formData.append("intent", "remove-assignment");
    formData.append("assignmentId", String(assignmentId));
    submit(formData, { method: "post" });
  }, [submit]);

  const handleDelete = useCallback(() => {
    const formData = new FormData();
    formData.append("intent", "delete");
    submit(formData, { method: "post" });
  }, [submit]);

  return (
    <AppProvider i18n={enTranslations}>
      <Page
        title={chart.name}
        backAction={{ content: "Size Charts", url: "/" }}
        titleMetadata={
          !isActive ? <Badge tone="warning">Inactive</Badge> : <Badge tone="success">Active</Badge>
        }
        secondaryActions={[
          {
            content: "Delete",
            destructive: true,
            onAction: () => setDeleteModalOpen(true),
          },
        ]}
      >
        <Form method="post">
          <input type="hidden" name="columns" value={JSON.stringify(chartData.columns)} />
          <input type="hidden" name="rows" value={JSON.stringify(chartData.rows)} />
          <input type="hidden" name="defaultUnit" value={chartData.unit} />
          <input type="hidden" name="isActive" value={String(isActive)} />
          
          <Layout>
            {actionData?.error && (
              <Layout.Section>
                <Banner tone="critical">
                  <p>{actionData.error}</p>
                </Banner>
              </Layout.Section>
            )}
            
            {actionData?.message && (
              <Layout.Section>
                <Banner tone="success">
                  <p>{actionData.message}</p>
                </Banner>
              </Layout.Section>
            )}
            
            <Layout.Section>
              <BlockStack gap="400">
                <Card>
                  <BlockStack gap="400">
                    <InlineStack align="space-between">
                      <Text as="h2" variant="headingMd">Chart Details</Text>
                      <Button
                        onClick={() => setIsActive(!isActive)}
                        tone={isActive ? "critical" : "success"}
                      >
                        {isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </InlineStack>
                    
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

                <ProductAssignment
                  chartId={chart.id}
                  initialAssignments={assignments.map(a => ({
                    id: a.id,
                    type: a.assignment_type as 'product' | 'collection' | 'tag',
                    value: a.assignment_value,
                    displayName: a.assignment_value,
                  }))}
                  onAssign={handleAssignTag}
                  onRemove={handleRemoveAssignment}
                />
              </BlockStack>
            </Layout.Section>

            <Layout.Section variant="oneThird">
              <BlockStack gap="400">
                <Card>
                  <BlockStack gap="300">
                    <Button
                      variant="primary"
                      submit
                      loading={isSubmitting}
                      disabled={!name.trim()}
                      fullWidth
                    >
                      Save Changes
                    </Button>
                    <Button url="/" fullWidth>Cancel</Button>
                  </BlockStack>
                </Card>

                <Card>
                  <BlockStack gap="400">
                    <Text as="h2" variant="headingMd">Widget Preview</Text>
                    <div style={{ 
                      border: '1px solid var(--p-color-border)', 
                      borderRadius: 'var(--p-border-radius-200)',
                      padding: 'var(--p-space-400)',
                      background: 'var(--p-color-bg-surface)'
                    }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr>
                            {chartData.columns.map(col => (
                              <th key={col.id} style={{ 
                                padding: '6px', 
                                borderBottom: '2px solid var(--p-color-border)',
                                textAlign: 'left',
                                fontWeight: 600,
                                fontSize: '12px'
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
                          {chartData.rows.slice(0, 3).map((row, i) => (
                            <tr key={row.id}>
                              {chartData.columns.map(col => (
                                <td key={col.id} style={{ 
                                  padding: '6px', 
                                  borderBottom: '1px solid var(--p-color-border-subdued)',
                                  fontSize: '12px',
                                  background: i % 2 === 0 ? 'transparent' : 'var(--p-color-bg-surface-secondary)'
                                }}>
                                  {row.cells[col.id] || '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </BlockStack>
                </Card>

                <Card>
                  <BlockStack gap="200">
                    <Text as="h2" variant="headingMd">Assignments</Text>
                    {assignments.length === 0 ? (
                      <Text as="p" variant="bodySm" tone="subdued">
                        No products assigned yet. Add tags to automatically assign this chart.
                      </Text>
                    ) : (
                      <Text as="p" variant="bodySm" tone="subdued">
                        {assignments.length} tag{assignments.length !== 1 ? 's' : ''} assigned
                      </Text>
                    )}
                  </BlockStack>
                </Card>
              </BlockStack>
            </Layout.Section>
          </Layout>
        </Form>

        <Modal
          open={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          title="Delete size chart?"
          primaryAction={{
            content: "Delete",
            destructive: true,
            onAction: handleDelete,
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: () => setDeleteModalOpen(false),
            },
          ]}
        >
          <Modal.Section>
            <Text as="p">
              Are you sure you want to delete "{chart.name}"? This action cannot be undone.
              All product assignments will be removed.
            </Text>
          </Modal.Section>
        </Modal>
      </Page>
    </AppProvider>
  );
}
