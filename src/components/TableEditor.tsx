'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Plus, Palette, Trash2, Pilcrow, Ruler, Save, FolderOpen, FilePlus2, Edit, Loader2, MoreVertical } from 'lucide-react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from './ui/drawer';
import { cn } from '@/lib/utils';
import { Slider } from './ui/slider';
import { useSupabase } from '@/lib/supabase/provider';
import { useToast } from '@/hooks/use-toast';
import { createTable, updateTable, getTables, deleteTable } from '@/lib/storage/table-storage-service';
import { TableData } from '@/lib/types'; // Import TableData from lib/types
import { formatDistanceToNow } from 'date-fns';
import { Input } from './ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';

const COLORS = [
    { value: 'none', color: '#FFFFFF', border: true }, // Clear color
    { value: 'red', color: '#f87171' },
    { value: 'green', color: '#4ade80' },
    { value: 'blue', color: '#60a5fa' },
    { value: 'yellow', color: '#facc15' },
    { value: 'purple', color: '#a78bfa' },
    { value: 'gray', color: '#9ca3af' },
    { value: 'black', color: '#4b5563' }, // Using a dark gray for "black" to avoid pure black
];

const TableEditor = () => {
    const { user: supabaseUser } = useSupabase();
    const user = supabaseUser ? { uid: supabaseUser.id } : null;
    const { toast } = useToast();
    const [activeTableId, setActiveTableId] = useState<string | null>(null);
    const [tableName, setTableName] = useState('Untitled Table');
    const [columns, setColumns] = useState([{ id: 'A', label: 'A' }, { id: 'B', label: 'B' }, { id: 'C', label: 'C' }]);
    const [rows, setRows] = useState<{ id: number; cells: { [key: string]: string; } }[]>([{ id: 1, cells: { A: 'Task 1', B: 'In Progress', C: 'John D.' } }, { id: 2, cells: { A: 'Task 2', B: 'Completed', C: 'Jane S.' } }, { id: 3, cells: { A: '', B: '', C: '' } }]);
    const [columnWidths, setColumnWidths] = useState<Record<string, number>>({ A: 150, B: 150, C: 150 });
    const [cellColors, setCellColors] = useState<Record<string, string>>({});
    const [selected, setSelected] = useState<{ type: 'col' | 'row' | 'cell' | null, id: string | null }>({ type: null, id: null });
    const [showColorPalette, setShowColorPalette] = useState(false);
    const [showResizeSlider, setShowResizeSlider] = useState(false);

    const [nextRowId, setNextRowId] = useState(4);
    const [nextColId, setNextColId] = useState(68); // ASCII for 'D'

    const [savedTables, setSavedTables] = useState<TableData[]>([]);
    const [isLoadDrawerOpen, setIsLoadDrawerOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [tableToDelete, setTableToDelete] = useState<TableData | null>(null);
    const [editingTable, setEditingTable] = useState<TableData | null>(null);
    const [newTableName, setNewTableName] = useState("");

    const tableContainerRef = useRef<HTMLDivElement>(null);
    const scrollbarRef = useRef<HTMLDivElement>(null);
    const scrollbarThumbRef = useRef<HTMLDivElement>(null);

    const loadTables = useCallback(async () => {
        if (!user) return;
        const tables = await getTables(null, user.uid);
        setSavedTables(tables);
    }, [user]);

    useEffect(() => {
        loadTables();
    }, [loadTables]);

    const handleNewTable = () => {
        setActiveTableId(null);
        setTableName('Untitled Table');
        setColumns([{ id: 'A', label: 'A' }, { id: 'B', label: 'B' }, { id: 'C', label: 'C' }]);
        setRows([{ id: 1, cells: { 'A': '', 'B': '', 'C': '' } }, { id: 2, cells: { 'A': '', 'B': '', 'C': '' } }, { id: 3, cells: { 'A': '', 'B': '', 'C': '' } }]);
        setColumnWidths({ A: 150, B: 150, C: 150 });
        setCellColors({});
        setNextRowId(4);
        setNextColId(68);
        setSelected({ type: null, id: null });
        toast({ title: 'New table created', description: 'You can start editing the new table.' });
    };

    const handleSaveTable = async () => {
        if (!user) return;
        setIsSaving(true);
        const tableData: Omit<TableData, 'id' | 'createdAt' | 'updatedAt' | 'userId'> = { // Explicitly define type here
            name: tableName,
            columns,
            rows,
            columnWidths,
            cellColors,
            nextRowId,
            nextColId
        };

        try {
            if (activeTableId) {
                await updateTable(null, user.uid, activeTableId, tableData);
                toast({ title: 'Table Saved!', description: `"${tableName}" has been updated.` });
            } else {
                const newId = await createTable(null, user.uid, tableData);
                setActiveTableId(newId);
                toast({ title: 'Table Saved!', description: `A new table "${tableName}" has been saved.` });
            }
            loadTables();
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not save the table.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleLoadTable = (table: TableData) => {
        setActiveTableId(table.id);
        setTableName(table.name);
        setColumns(table.columns);
        setRows(table.rows); // This line is now compatible with the updated state type
        setColumnWidths(table.columnWidths);
        setCellColors(table.cellColors);
        setNextRowId(table.nextRowId);
        setNextColId(table.nextColId);
        setIsLoadDrawerOpen(false);
        toast({ title: 'Table Loaded', description: `Now viewing "${table.name}".` });
    };

    const handleDeleteTable = async () => {
        if (!tableToDelete || !user) return;
        setIsDeleting(true);
        try {
            await deleteTable(null, user.uid, tableToDelete.id);
            if (activeTableId === tableToDelete.id) {
                handleNewTable();
            }
            loadTables();
            toast({ title: 'Table Deleted', description: `"${tableToDelete.name}" has been deleted.` });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete table.' });
        } finally {
            setIsDeleting(false);
            setTableToDelete(null);
        }
    };

    const handleRenameTable = async () => {
        if (!editingTable || !newTableName.trim() || !user) return;
        try {
            await updateTable(null, user.uid, editingTable.id, { name: newTableName.trim() });
            loadTables();
            setEditingTable(null);
            toast({ title: 'Table Renamed' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to rename table.' });
        }
    };

    const updateScrollbar = useCallback(() => {
        const container = tableContainerRef.current;
        const scrollbar = scrollbarRef.current;
        const thumb = scrollbarThumbRef.current;

        if (container && scrollbar && thumb) {
            const { scrollWidth, clientWidth, scrollLeft } = container;
            const scrollbarWidth = scrollbar.clientWidth;

            if (scrollWidth > clientWidth) {
                scrollbar.style.display = 'block';
                const thumbWidth = Math.max(20, (clientWidth / scrollWidth) * scrollbarWidth);
                const thumbPos = (scrollLeft / (scrollWidth - clientWidth)) * (scrollbarWidth - thumbWidth);
                thumb.style.width = `${thumbWidth}px`;
                thumb.style.transform = `translateX(${thumbPos}px)`;
            } else {
                scrollbar.style.display = 'none';
            }
        }
    }, []);

    useEffect(() => {
        const container = tableContainerRef.current;
        if (container) {
            container.addEventListener('scroll', updateScrollbar);
            window.addEventListener('resize', updateScrollbar);
            updateScrollbar();
        }
        return () => {
            if (container) {
                container.removeEventListener('scroll', updateScrollbar);
            }
            window.removeEventListener('resize', updateScrollbar);
        };
    }, [updateScrollbar, columns, columnWidths]);

    const addColumn = () => {
        const newColId = String.fromCharCode(nextColId);
        setColumns([...columns, { id: newColId, label: newColId }]);
        setColumnWidths(prev => ({ ...prev, [newColId]: 150 }));
        setRows(rows.map(row => ({ ...row, cells: { ...row.cells, [newColId]: '' } })));
        setNextColId(nextColId + 1);
    };

    const addRow = () => {
        const newRow = { id: nextRowId, cells: columns.reduce((acc, col) => ({ ...acc, [col.id]: '' }), {}) };
        setRows([...rows, newRow]);
        setNextRowId(nextRowId + 1);
    };

    const handleHeaderChange = (colId: string, value: string) => {
        setColumns(columns.map(col => col.id === colId ? { ...col, label: value } : col));
    };

    const handleCellChange = (rowId: number, colId: string, value: string) => {
        setRows(rows.map(row => row.id === rowId ? { ...row, cells: { ...row.cells, [colId]: value } } : row));
    };

    const selectItem = (type: 'col' | 'row' | 'cell' | null, id: string | null) => {
        setSelected({ type, id });
        setShowResizeSlider(false); // Hide slider when selection changes
    };

    const applyColor = (colorValue: string) => {
        if (!selected.id) return;

        const newColors = { ...cellColors };
        const colorToApply = colorValue === 'none' ? undefined : colorValue;

        if (selected.type === 'cell') {
            if (colorToApply) newColors[selected.id] = colorToApply;
            else delete newColors[selected.id];
        } else if (selected.type === 'col') {
            const colId = selected.id;
            // Header
            if (colorToApply) newColors[`header-${colId}`] = colorToApply;
            else delete newColors[`header-${colId}`];
            // Body cells
            rows.forEach(row => {
                const cellKey = `${row.id}-${colId}`;
                if (colorToApply) newColors[cellKey] = colorToApply;
                else delete newColors[cellKey];
            });
        }

        setCellColors(newColors);
        setShowColorPalette(false);
    };

    const handleColumnResize = (value: number[]) => {
        if (selected.type === 'col' && selected.id) {
            setColumnWidths(prev => ({ ...prev, [selected.id!]: value[0] }));
        }
    }

    const deleteSelection = () => {
        if (!selected.id) return;

        if (selected.type === 'col') {
            if (columns.length <= 1) return;
            const newCols = columns.filter(c => c.id !== selected.id);
            setColumns(newCols);
            setRows(rows.map(row => {
                const newCells = { ...row.cells };
                delete newCells[selected.id!];
                return { ...row, cells: newCells };
            }));
        } else if (selected.type === 'row') {
            if (rows.length <= 1) return;
            setRows(rows.filter(r => r.id !== Number(selected.id)));
        }
        selectItem(null, null);
    };

    return (
        <div className="relative flex h-full flex-col bg-background md:mx-auto md:max-w-full">
            {/* Toolbar */}
            <div className="flex-shrink-0 border-b border-border p-2">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={handleSaveTable} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => { loadTables(); setIsLoadDrawerOpen(true); }}>
                        <FolderOpen className="h-5 w-5" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={handleNewTable}>
                        <FilePlus2 className="h-5 w-5" />
                    </Button>
                </div>
            </div>

            <main className="flex-1 flex flex-col overflow-hidden">
                <div ref={tableContainerRef} className="flex-1 overflow-auto p-4">
                    <table className="w-full min-w-max border-collapse">
                        <thead>
                            <tr>
                                <th className="sticky left-0 z-10 w-12 border-b border-r border-slate-300 bg-slate-100 p-2 dark:border-slate-700 dark:bg-slate-800"></th>
                                {columns.map(col => (
                                    <th
                                        key={col.id}
                                        className={cn(
                                            "cursor-pointer border-b border-r border-slate-300 p-0 text-center font-medium dark:border-slate-700",
                                            selected.type === 'col' && selected.id === col.id && 'bg-primary/20'
                                        )}
                                        style={{ minWidth: `${columnWidths[col.id]}px`, width: `${columnWidths[col.id]}px`, backgroundColor: cellColors[`header-${col.id}`] }}
                                        onClick={() => selectItem('col', col.id)}
                                    >
                                        <input
                                            type="text"
                                            value={col.label}
                                            onChange={(e) => handleHeaderChange(col.id, e.target.value)}
                                            className="h-full w-full bg-transparent px-2 py-3 text-center font-semibold text-foreground focus:outline-none"
                                        />
                                    </th>
                                ))}
                                <th className="border-b border-slate-300 bg-slate-100 p-0 text-center dark:border-slate-700 dark:bg-slate-800">
                                    <button onClick={addColumn} className="flex size-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700">
                                        <Plus className="h-4 w-4" />
                                    </button>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row, rowIndex) => (
                                <tr key={row.id}>
                                    <td
                                        onClick={() => selectItem('row', String(row.id))}
                                        className={cn("sticky left-0 z-10 w-12 cursor-pointer border-b border-r border-slate-300 bg-slate-100 p-2 text-center font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400",
                                            selected.type === 'row' && selected.id === String(row.id) && 'bg-primary/20 text-primary font-bold'
                                        )}
                                    >
                                        {rowIndex + 1}
                                    </td>
                                    {columns.map(col => (
                                        <td
                                            key={`${row.id}-${col.id}`}
                                            className={cn("border-b border-r border-slate-300 p-0 text-slate-800 dark:border-slate-700 dark:text-slate-200",
                                                (selected.type === 'col' && selected.id === col.id) || (selected.type === 'row' && selected.id === String(row.id)) ? 'bg-primary/10' : '',
                                                selected.type === 'cell' && selected.id === `${row.id}-${col.id}` && 'ring-2 ring-primary ring-inset'
                                            )}
                                            style={{ backgroundColor: cellColors[`${row.id}-${col.id}`] }}
                                            onClick={() => selectItem('cell', `${row.id}-${col.id}`)}
                                        >
                                            <input
                                                className="h-full w-full bg-transparent px-2 py-3 text-sm focus:outline-none"
                                                type="text"
                                                value={row.cells[col.id]}
                                                onChange={(e) => handleCellChange(row.id, col.id, e.target.value)}
                                            />
                                        </td>
                                    ))}
                                    <td className="border-b border-r border-slate-300 dark:border-slate-700"></td>
                                </tr>
                            ))}
                            <tr>
                                <td className="sticky left-0 w-12 border-r border-slate-300 bg-slate-100 p-2 text-center dark:border-slate-700 dark:bg-slate-800">
                                    <button onClick={addRow} className="flex size-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700">
                                        <Plus className="h-4 w-4" />
                                    </button>
                                </td>
                                {columns.map(col => <td key={`footer-${col.id}`} className="border-slate-300 dark:border-slate-700"></td>)}
                                <td className="border-slate-300 dark:border-slate-700"></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                {/* Custom Horizontal Scrollbar */}
                <div ref={scrollbarRef} className="h-4 px-4 pb-4 md:hidden">
                    <div ref={scrollbarThumbRef} className="h-2 bg-slate-300 dark:bg-slate-700 rounded-full" />
                </div>
            </main>
            {selected.type && (
                <div className="relative border-t border-border bg-card px-4 py-3">
                    <div className="flex justify-between items-center gap-2">
                        <p className="text-sm font-medium text-muted-foreground">
                            {selected.type === 'col' && `Column selected`}
                            {selected.type === 'row' && `Row selected`}
                            {selected.type === 'cell' && `Cell selected`}
                        </p>
                        <div className="flex items-center gap-2">
                            {(selected.type === 'col' || selected.type === 'cell') && (
                                <Button variant="ghost" size="icon" onClick={() => setShowColorPalette(true)}><Palette className="h-5 w-5" /></Button>
                            )}
                            {selected.type === 'col' && (
                                <Button variant="ghost" size="icon" onClick={() => setShowResizeSlider(!showResizeSlider)}><Ruler className="h-5 w-5" /></Button>
                            )}
                            {(selected.type === 'col' || selected.type === 'row') && (
                                <Button variant="destructive" size="icon" onClick={deleteSelection}><Trash2 className="h-5 w-5" /></Button>
                            )}
                        </div>
                    </div>
                    {showResizeSlider && selected.type === 'col' && selected.id && (
                        <div className="mt-4 animate-fade-in">
                            <Slider
                                defaultValue={[columnWidths[selected.id]]}
                                max={500}
                                min={50}
                                step={10}
                                onValueChange={handleColumnResize}
                            />
                        </div>
                    )}
                </div>
            )}
            <Drawer open={showColorPalette} onOpenChange={setShowColorPalette}>
                <DrawerContent>
                    <div className="p-4 max-w-md mx-auto">
                        <DrawerHeader className="p-0 mb-4 text-left">
                            <DrawerTitle>Choose Color</DrawerTitle>
                        </DrawerHeader>
                        <div className="grid grid-cols-4 gap-4">
                            {COLORS.map(c => (
                                <div key={c.value} className="flex flex-col items-center gap-2" onClick={() => applyColor(c.value === 'none' ? 'none' : c.color)}>
                                    <button className="h-12 w-12 rounded-full" style={{ backgroundColor: c.color, border: c.border ? '2px solid #cbd5e1' : 'none' }}>
                                        {c.value === 'none' && <div className="w-full h-full bg-destructive/80" style={{ clipPath: 'polygon(0 0, 4px 0, 100% calc(100% - 4px), 100% 100%, calc(100% - 4px) 100%, 0 4px, 0 0)' }}></div>}
                                    </button>
                                    <span className="text-xs text-muted-foreground capitalize">{c.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </DrawerContent>
            </Drawer>
            <Drawer open={isLoadDrawerOpen} onOpenChange={setIsLoadDrawerOpen}>
                <DrawerContent>
                    <DrawerHeader>
                        <DrawerTitle>Load Table</DrawerTitle>
                    </DrawerHeader>
                    <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
                        {savedTables.length === 0 && <p className="text-muted-foreground text-center py-8">No saved tables found.</p>}
                        {savedTables.map(table => (
                            <div key={table.id} className="group flex items-center justify-between rounded-lg p-3 hover:bg-muted">
                                <div className="flex-1 cursor-pointer" onClick={() => handleLoadTable(table)}>
                                    {editingTable?.id === table.id ? (
                                        <div className="flex items-center gap-2">
                                            <Input
                                                value={newTableName}
                                                onChange={(e) => setNewTableName(e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                                autoFocus
                                            />
                                            <Button size="sm" onClick={(e) => { e.stopPropagation(); handleRenameTable(); }}>Save</Button>
                                        </div>
                                    ) : (
                                        <>
                                            <p className="font-semibold">{table.name}</p>
                                            <p className="text-sm text-muted-foreground">
                                                Last updated {table.updatedAt ? formatDistanceToNow(new Date(table.updatedAt), { addSuffix: true }) : 'a while ago'}
                                            </p>
                                        </>
                                    )}
                                </div>
                                <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingTable(table); setNewTableName(table.name); }}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setTableToDelete(table)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <DrawerClose asChild>
                        <Button variant="outline" className="m-4">Close</Button>
                    </DrawerClose>
                </DrawerContent>
            </Drawer>
            <AlertDialog open={!!tableToDelete} onOpenChange={(open) => !open && setTableToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the table "{tableToDelete?.name}". This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteTable} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
                            {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};

export default TableEditor;