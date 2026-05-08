import { useEffect, useCallback } from 'react';
import Grid from './components/Grid';
import Toolbar from './components/Toolbar';
import FormulaBar from './components/FormulaBar';
import { useSpreadsheet } from './hooks/useSpreadsheet';

function App() {
  const {
    cellData,
    selectedCell,
    setSelectedCell,
    setCellValue,
    undo,
    redo,
    canUndo,
    canRedo,
    gridSize,
    resizeGrid,
  } = useSpreadsheet(10, 10);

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
      />
      <Grid
        cellData={cellData}
        selectedCell={selectedCell}
        onSelect={setSelectedCell}
        onCommit={setCellValue}
        gridSize={gridSize}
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
