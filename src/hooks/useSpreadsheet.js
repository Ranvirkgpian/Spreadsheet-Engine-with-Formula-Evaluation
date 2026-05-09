import { useState, useCallback, useRef } from 'react';
import { SpreadsheetEngine } from '../engine/formulaEngine';

const MAX_HISTORY = 100;

export function useSpreadsheet(initialCols = 10, initialRows = 10) {
  const engineRef = useRef(new SpreadsheetEngine(initialCols, initialRows));
  const [cellData, setCellData] = useState({});
  const [selectedCell, setSelectedCell] = useState(null);
  const [editingCell, setEditingCell] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [gridSize, setGridSize] = useState({ cols: initialCols, rows: initialRows });

  // Undo/Redo history
  const historyRef = useRef([engineRef.current.getSnapshot()]);
  const historyIndexRef = useRef(0);

  const syncCellData = useCallback((updatedCells) => {
    const engine = engineRef.current;
    setCellData((prev) => {
      const next = { ...prev };
      for (const cellId of updatedCells) {
        const raw = engine.rawValues.get(cellId) ?? '';
        const display = engine.getDisplayValue(cellId);
        const error = engine.errors.get(cellId) || null;
        next[cellId] = { raw, display, error };
      }
      return next;
    });
  }, []);

  const syncAllCells = useCallback(() => {
    const engine = engineRef.current;
    const allData = {};
    for (const [cellId] of engine.rawValues) {
      const raw = engine.rawValues.get(cellId) ?? '';
      const display = engine.getDisplayValue(cellId);
      const error = engine.errors.get(cellId) || null;
      allData[cellId] = { raw, display, error };
    }
    setCellData(allData);
  }, []);

  const pushHistory = useCallback(() => {
    const engine = engineRef.current;
    const snapshot = engine.getSnapshot();
    const idx = historyIndexRef.current;
    // Truncate future history
    historyRef.current = historyRef.current.slice(0, idx + 1);
    historyRef.current.push(snapshot);
    // Cap history size
    if (historyRef.current.length > MAX_HISTORY) {
      historyRef.current.shift();
    } else {
      historyIndexRef.current = historyRef.current.length - 1;
    }
  }, []);

  const setCellValue = useCallback((cellId, value) => {
    const engine = engineRef.current;
    const updatedCells = engine.setCellValue(cellId, value);
    syncCellData(updatedCells);
    pushHistory();
  }, [syncCellData, pushHistory]);

  const undo = useCallback(() => {
    const idx = historyIndexRef.current;
    if (idx <= 0) return false;
    historyIndexRef.current = idx - 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    engineRef.current.restoreSnapshot(snapshot);
    syncAllCells();
    return true;
  }, [syncAllCells]);

  const redo = useCallback(() => {
    const idx = historyIndexRef.current;
    if (idx >= historyRef.current.length - 1) return false;
    historyIndexRef.current = idx + 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    engineRef.current.restoreSnapshot(snapshot);
    syncAllCells();
    return true;
  }, [syncAllCells]);

  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;

  const resizeGrid = useCallback((cols, rows) => {
    engineRef.current.resize(cols, rows);
    setGridSize({ cols, rows });
    syncAllCells();
    pushHistory();
  }, [syncAllCells, pushHistory]);

  const getRawValue = useCallback((cellId) => {
    return engineRef.current.rawValues.get(cellId) ?? '';
  }, []);

  return {
    cellData,
    selectedCell,
    setSelectedCell,
    editingCell,
    setEditingCell,
    editValue,
    setEditValue,
    setCellValue,
    getRawValue,
    undo,
    redo,
    canUndo,
    canRedo,
    gridSize,
    resizeGrid,
  };
}
