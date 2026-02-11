import { useState, useCallback } from 'react';
import {
  Card,
  TextField,
  Button,
  ButtonGroup,
  DataTable,
  Icon,
  InlineStack,
  BlockStack,
  Text,
  Select,
  Badge,
  Box,
} from '@shopify/polaris';
import {
  PlusIcon,
  DeleteIcon,
  EditIcon,
} from '@shopify/polaris-icons';

export interface Column {
  id: string;
  label: string;
  type: 'size' | 'measurement';
}

export interface Row {
  id: string;
  cells: Record<string, string>;
}

interface SizeChartBuilderProps {
  initialColumns?: Column[];
  initialRows?: Row[];
  defaultUnit?: 'cm' | 'inches';
  onChange?: (data: { columns: Column[]; rows: Row[]; unit: 'cm' | 'inches' }) => void;
}

const CM_TO_INCH = 0.393701;
const INCH_TO_CM = 2.54;

export function SizeChartBuilder({
  initialColumns = [
    { id: 'size', label: 'Size', type: 'size' },
    { id: 'chest', label: 'Chest', type: 'measurement' },
    { id: 'waist', label: 'Waist', type: 'measurement' },
    { id: 'hips', label: 'Hips', type: 'measurement' },
  ],
  initialRows = [
    { id: '1', cells: { size: 'S', chest: '86', waist: '71', hips: '91' } },
    { id: '2', cells: { size: 'M', chest: '91', waist: '76', hips: '96' } },
    { id: '3', cells: { size: 'L', chest: '96', waist: '81', hips: '101' } },
    { id: '4', cells: { size: 'XL', chest: '101', waist: '86', hips: '106' } },
  ],
  defaultUnit = 'cm',
  onChange,
}: SizeChartBuilderProps) {
  const [columns, setColumns] = useState<Column[]>(initialColumns);
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [unit, setUnit] = useState<'cm' | 'inches'>(defaultUnit);
  const [newColumnLabel, setNewColumnLabel] = useState('');
  const [newColumnType, setNewColumnType] = useState<'size' | 'measurement'>('measurement');
  const [editingCell, setEditingCell] = useState<{ rowId: string; colId: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  const notifyChange = useCallback((newColumns: Column[], newRows: Row[], newUnit: 'cm' | 'inches') => {
    onChange?.({ columns: newColumns, rows: newRows, unit: newUnit });
  }, [onChange]);

  const addColumn = useCallback(() => {
    if (!newColumnLabel.trim()) return;
    
    const newCol: Column = {
      id: newColumnLabel.toLowerCase().replace(/\s+/g, '_'),
      label: newColumnLabel,
      type: newColumnType,
    };
    
    const updatedColumns = [...columns, newCol];
    const updatedRows = rows.map(row => ({
      ...row,
      cells: { ...row.cells, [newCol.id]: '' },
    }));
    
    setColumns(updatedColumns);
    setRows(updatedRows);
    setNewColumnLabel('');
    notifyChange(updatedColumns, updatedRows, unit);
  }, [newColumnLabel, newColumnType, columns, rows, unit, notifyChange]);

  const removeColumn = useCallback((colId: string) => {
    const updatedColumns = columns.filter(c => c.id !== colId);
    const updatedRows = rows.map(row => {
      const { [colId]: _, ...remainingCells } = row.cells;
      return { ...row, cells: remainingCells };
    });
    
    setColumns(updatedColumns);
    setRows(updatedRows);
    notifyChange(updatedColumns, updatedRows, unit);
  }, [columns, rows, unit, notifyChange]);

  const addRow = useCallback(() => {
    const newRow: Row = {
      id: Date.now().toString(),
      cells: columns.reduce((acc, col) => ({ ...acc, [col.id]: '' }), {}),
    };
    
    const updatedRows = [...rows, newRow];
    setRows(updatedRows);
    notifyChange(columns, updatedRows, unit);
  }, [columns, rows, unit, notifyChange]);

  const removeRow = useCallback((rowId: string) => {
    const updatedRows = rows.filter(r => r.id !== rowId);
    setRows(updatedRows);
    notifyChange(columns, updatedRows, unit);
  }, [columns, rows, unit, notifyChange]);

  const startEdit = useCallback((rowId: string, colId: string, currentValue: string) => {
    setEditingCell({ rowId, colId });
    setEditValue(currentValue);
  }, []);

  const saveEdit = useCallback(() => {
    if (!editingCell) return;
    
    const updatedRows = rows.map(row => {
      if (row.id === editingCell.rowId) {
        return {
          ...row,
          cells: { ...row.cells, [editingCell.colId]: editValue },
        };
      }
      return row;
    });
    
    setRows(updatedRows);
    setEditingCell(null);
    setEditValue('');
    notifyChange(columns, updatedRows, unit);
  }, [editingCell, editValue, rows, columns, unit, notifyChange]);

  const toggleUnit = useCallback(() => {
    const newUnit = unit === 'cm' ? 'inches' : 'cm';
    const conversionFactor = newUnit === 'inches' ? CM_TO_INCH : INCH_TO_CM;
    
    const updatedRows = rows.map(row => {
      const newCells = { ...row.cells };
      columns.forEach(col => {
        if (col.type === 'measurement') {
          const value = parseFloat(newCells[col.id]);
          if (!isNaN(value)) {
            newCells[col.id] = (value * conversionFactor).toFixed(1);
          }
        }
      });
      return { ...row, cells: newCells };
    });
    
    setUnit(newUnit);
    setRows(updatedRows);
    notifyChange(columns, updatedRows, newUnit);
  }, [unit, rows, columns, notifyChange]);

  // Build table data
  const tableHeadings = columns.map(col => (
    <InlineStack key={col.id} gap="200" align="center">
      <Text as="span" fontWeight="semibold">{col.label}</Text>
      {col.type === 'measurement' && (
        <Badge tone="info">{unit}</Badge>
      )}
      <Button
        icon={DeleteIcon}
        variant="plain"
        tone="critical"
        onClick={() => removeColumn(col.id)}
        accessibilityLabel={`Remove ${col.label} column`}
      />
    </InlineStack>
  ));

  const tableRows = rows.map(row => [
    ...columns.map(col => {
      const isEditing = editingCell?.rowId === row.id && editingCell?.colId === col.id;
      const value = row.cells[col.id] || '';
      
      if (isEditing) {
        return (
          <TextField
            label=""
            labelHidden
            value={editValue}
            onChange={setEditValue}
            onBlur={saveEdit}
            autoComplete="off"
            autoFocus
          />
        );
      }
      
      return (
        <Box
          onClick={() => startEdit(row.id, col.id, value)}
          minHeight="32px"
          paddingBlock="100"
        >
          <InlineStack gap="100" align="space-between">
            <Text as="span">{value || '—'}</Text>
            <Icon source={EditIcon} tone="subdued" />
          </InlineStack>
        </Box>
      );
    }),
    <Button
      icon={DeleteIcon}
      variant="plain"
      tone="critical"
      onClick={() => removeRow(row.id)}
      accessibilityLabel="Remove row"
    />,
  ]);

  return (
    <BlockStack gap="400">
      {/* Unit Toggle */}
      <Card>
        <InlineStack align="space-between">
          <Text as="h3" variant="headingMd">Measurement Unit</Text>
          <ButtonGroup variant="segmented">
            <Button
              pressed={unit === 'cm'}
              onClick={() => unit !== 'cm' && toggleUnit()}
            >
              Centimeters (cm)
            </Button>
            <Button
              pressed={unit === 'inches'}
              onClick={() => unit !== 'inches' && toggleUnit()}
            >
              Inches (in)
            </Button>
          </ButtonGroup>
        </InlineStack>
      </Card>

      {/* Add Column */}
      <Card>
        <BlockStack gap="300">
          <Text as="h3" variant="headingMd">Add Column</Text>
          <InlineStack gap="300" align="start">
            <Box minWidth="200px">
              <TextField
                label="Column Name"
                value={newColumnLabel}
                onChange={setNewColumnLabel}
                autoComplete="off"
                placeholder="e.g., Sleeve Length"
              />
            </Box>
            <Box minWidth="150px">
              <Select
                label="Column Type"
                options={[
                  { label: 'Size (S/M/L)', value: 'size' },
                  { label: 'Measurement', value: 'measurement' },
                ]}
                value={newColumnType}
                onChange={(val) => setNewColumnType(val as 'size' | 'measurement')}
              />
            </Box>
            <Box paddingBlockStart="600">
              <Button onClick={addColumn} icon={PlusIcon}>
                Add Column
              </Button>
            </Box>
          </InlineStack>
        </BlockStack>
      </Card>

      {/* Size Chart Table */}
      <Card>
        <BlockStack gap="300">
          <InlineStack align="space-between">
            <Text as="h3" variant="headingMd">Size Chart</Text>
            <Button onClick={addRow} icon={PlusIcon}>
              Add Row
            </Button>
          </InlineStack>
          
          <DataTable
            columnContentTypes={[...columns.map(() => 'text' as const), 'text' as const]}
            headings={[...tableHeadings, '']}
            rows={tableRows}
          />
          
          <Text as="p" tone="subdued">
            Click any cell to edit. Measurements will automatically convert when switching units.
          </Text>
        </BlockStack>
      </Card>
    </BlockStack>
  );
}
