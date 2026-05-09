import { useEffect, useCallback, useState } from 'react';
import Grid from './components/Grid';
import Toolbar from './components/Toolbar';
import FormulaBar from './components/FormulaBar';
import { useSpreadsheet } from './hooks/useSpreadsheet';

function App() {
  const {
    cellData,
    selectedCell,
    setSelectedCell,
    editingCell,
    setEditingCell,
    editValue,
    setEditValue,
    setCellValue,
    undo,
    redo,
    canUndo,
    canRedo,
    gridSize,
    resizeGrid,
  } = useSpreadsheet(10, 10);

  const [cursorPosition, setCursorPosition] = useState(null);

  const handleSelectCell = useCallback((cellId) => {
    // If currently editing a formula, insert the cell reference
    if (editingCell && editValue.startsWith('=')) {
      setEditValue((prev) => {
        if (cursorPosition !== null && cursorPosition >= 0 && cursorPosition <= prev.length) {
          const before = prev.slice(0, cursorPosition);
          const after = prev.slice(cursorPosition);

          // Using setTimeout to update cursor position in DOM after render cycle
          setTimeout(() => {
            const input = document.querySelector('.cell__input, .formula-bar__input');
            if (input) {
              const newPos = cursorPosition + cellId.length;
              input.setSelectionRange(newPos, newPos);
            }
          }, 0);

          setCursorPosition(cursorPosition + cellId.length);

          return before + cellId + after;
        }
        return prev + cellId;
      });
    } else {
      if (editingCell) {
        if (cellData[editingCell]?.raw !== editValue) {
          setCellValue(editingCell, editValue);
        }
        setEditingCell(null);
      }
      setSelectedCell(cellId);
    }
  }, [editingCell, editValue, cellData, setCellValue, setEditingCell, setSelectedCell, cursorPosition]);

  // Global keyboard shortcuts
  const handleGlobalKeyDown = useCallback(
    (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === 'y' || (e.key === 'z' && e.shiftKey))
      ) {
        e.preventDefault();
        redo();
      }
    },
    [undo, redo]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [handleGlobalKeyDown]);

  return (
    <div className="app">
      <Toolbar
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        gridSize={gridSize}
        onResize={resizeGrid}
      />
      <FormulaBar
        selectedCell={selectedCell}
        cellData={cellData}
        onCommit={setCellValue}
        editingCell={editingCell}
        setEditingCell={setEditingCell}
        editValue={editValue}
        setEditValue={setEditValue}
        setCursorPosition={setCursorPosition}
      />
      <Grid
        cellData={cellData}
        selectedCell={selectedCell}
        onSelect={handleSelectCell}
        onCommit={setCellValue}
        gridSize={gridSize}
        editingCell={editingCell}
        setEditingCell={setEditingCell}
        editValue={editValue}
        setEditValue={setEditValue}
        setCursorPosition={setCursorPosition}
      />
      <div className="status-bar">
        <span className="status-bar__info">
          {selectedCell
            ? `Cell ${selectedCell} ${cellData[selectedCell]?.error ? `• ${cellData[selectedCell].error}` : cellData[selectedCell]?.raw?.startsWith('=') ? `• Formula: ${cellData[selectedCell].raw}` : ''}`
            : 'Ready'}
        </span>
        <span className="status-bar__grid-info">{gridSize.cols}×{gridSize.rows} grid</span>
      </div>
    </div>
  );
}

export default App;
