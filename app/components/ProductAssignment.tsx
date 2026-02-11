import { useState, useCallback } from 'react';
import {
  Card,
  TextField,
  Button,
  Tag,
  InlineStack,
  BlockStack,
  Text,
  Tabs,
  EmptyState,
  ResourceList,
  ResourceItem,
  Thumbnail,
  Badge,
} from '@shopify/polaris';
import { SearchIcon, PlusIcon } from '@shopify/polaris-icons';

interface Assignment {
  id: number;
  type: 'product' | 'collection' | 'tag';
  value: string;
  displayName?: string;
}

interface ProductAssignmentProps {
  chartId: number;
  initialAssignments?: Assignment[];
  onAssign?: (type: 'product' | 'collection' | 'tag', value: string) => void;
  onRemove?: (assignmentId: number) => void;
}

export function ProductAssignment({
  chartId,
  initialAssignments = [],
  onAssign,
  onRemove,
}: ProductAssignmentProps) {
  const [selectedTab, setSelectedTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments);

  const tabs = [
    { id: 'products', content: 'Products', accessibilityLabel: 'Assign to products' },
    { id: 'tags', content: 'Tags', accessibilityLabel: 'Assign by tags' },
  ];

  const handleAddTag = useCallback(() => {
    if (!tagInput.trim()) return;
    
    const normalizedTag = tagInput.trim().toLowerCase();
    const existing = assignments.find(a => a.type === 'tag' && a.value === normalizedTag);
    if (existing) return;

    const newAssignment: Assignment = {
      id: Date.now(),
      type: 'tag',
      value: normalizedTag,
      displayName: tagInput.trim(),
    };
    
    setAssignments(prev => [...prev, newAssignment]);
    onAssign?.('tag', normalizedTag);
    setTagInput('');
  }, [tagInput, assignments, onAssign]);

  const handleRemoveAssignment = useCallback((assignmentId: number) => {
    setAssignments(prev => prev.filter(a => a.id !== assignmentId));
    onRemove?.(assignmentId);
  }, [onRemove]);

  const productAssignments = assignments.filter(a => a.type === 'product');
  const tagAssignments = assignments.filter(a => a.type === 'tag');

  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingMd">Assign to Products</Text>
        
        <Tabs tabs={tabs} selected={selectedTab} onSelect={setSelectedTab}>
          <Box paddingBlockStart="400">
            {selectedTab === 0 && (
              <BlockStack gap="400">
                <TextField
                  label="Search products"
                  value={searchQuery}
                  onChange={setSearchQuery}
                  prefix={<Icon source={SearchIcon} />}
                  placeholder="Search by product name..."
                  autoComplete="off"
                />
                
                <Text as="p" tone="subdued">
                  Product search requires Shopify Admin API connection.
                  For now, use tags to assign size charts to products.
                </Text>

                {productAssignments.length > 0 && (
                  <BlockStack gap="200">
                    <Text as="h3" variant="headingSm">Assigned Products</Text>
                    <ResourceList
                      resourceName={{ singular: 'product', plural: 'products' }}
                      items={productAssignments}
                      renderItem={(item) => (
                        <ResourceItem
                          id={String(item.id)}
                          onClick={() => {}}
                          shortcutActions={[
                            {
                              content: 'Remove',
                              destructive: true,
                              onAction: () => handleRemoveAssignment(item.id),
                            },
                          ]}
                        >
                          <InlineStack gap="400" align="center">
                            <Thumbnail
                              source="https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-image_large.png"
                              alt={item.displayName || item.value}
                              size="small"
                            />
                            <Text as="span">{item.displayName || item.value}</Text>
                          </InlineStack>
                        </ResourceItem>
                      )}
                    />
                  </BlockStack>
                )}
              </BlockStack>
            )}

            {selectedTab === 1 && (
              <BlockStack gap="400">
                <Text as="p" tone="subdued">
                  Add product tags to automatically assign this size chart to all products with those tags.
                  This is the recommended way to manage size charts for product categories.
                </Text>

                <InlineStack gap="300">
                  <Box minWidth="300px">
                    <TextField
                      label="Product Tag"
                      value={tagInput}
                      onChange={setTagInput}
                      placeholder="e.g., shirts, mens-clothing"
                      autoComplete="off"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddTag();
                        }
                      }}
                    />
                  </Box>
                  <Box paddingBlockStart="600">
                    <Button onClick={handleAddTag} icon={PlusIcon}>
                      Add Tag
                    </Button>
                  </Box>
                </InlineStack>

                {tagAssignments.length > 0 ? (
                  <BlockStack gap="200">
                    <Text as="h3" variant="headingSm">Assigned Tags</Text>
                    <InlineStack gap="200" wrap>
                      {tagAssignments.map((assignment) => (
                        <Tag
                          key={assignment.id}
                          onRemove={() => handleRemoveAssignment(assignment.id)}
                        >
                          {assignment.displayName || assignment.value}
                        </Tag>
                      ))}
                    </InlineStack>
                  </BlockStack>
                ) : (
                  <EmptyState
                    heading="No tags assigned"
                    image=""
                  >
                    <p>Add tags above to assign this size chart to products.</p>
                  </EmptyState>
                )}

                <Card background="bg-surface-secondary">
                  <BlockStack gap="200">
                    <Text as="h4" variant="headingSm">Common Tags</Text>
                    <InlineStack gap="200" wrap>
                      {['shirts', 'pants', 'dresses', 'shoes', 'mens', 'womens', 'kids'].map((tag) => (
                        <Badge
                          key={tag}
                          tone="info"
                          onClick={() => {
                            if (!assignments.find(a => a.type === 'tag' && a.value === tag)) {
                              setTagInput(tag);
                            }
                          }}
                        >
                          {tag}
                        </Badge>
                      ))}
                    </InlineStack>
                  </BlockStack>
                </Card>
              </BlockStack>
            )}
          </Box>
        </Tabs>
      </BlockStack>
    </Card>
  );
}

// Helper component for Box (not using from Polaris since we need custom props)
function Box({ children, ...props }: { children: React.ReactNode; [key: string]: any }) {
  return <div style={boxStyles(props)}>{children}</div>;
}

function boxStyles(props: any): React.CSSProperties {
  const styles: React.CSSProperties = {};
  if (props.minWidth) styles.minWidth = props.minWidth;
  if (props.paddingBlockStart) styles.paddingTop = `var(--p-space-${props.paddingBlockStart})`;
  return styles;
}

// Re-export Icon since we use it
import { Icon } from '@shopify/polaris';
