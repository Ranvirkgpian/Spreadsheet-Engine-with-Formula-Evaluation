import { useMemo, useCallback, useRef, useEffect } from 'react';
import Cell from './Cell';
import { makeCellId } from '../engine/formulaEngine';

export default function Grid({
  cellData,
  selectedCell,
  onSelect,
  onCommit,
  gridSize,
  editingCell,
  setEditingCell,
  editValue,
  setEditValue,
  setCursorPosition,
}) {
  const gridRef = useRef(null);
  const { cols, rows } = gridSize;

  const colHeaders = useMemo(() => {
    const headers = [];
    for (let c = 0; c < cols; c++) {
      headers.push(String.fromCharCode(65 + c));
    }
    return headers;
  }, [cols]);

  // Keyboard arrow navigation
  const handleGridKeyDown = useCallback(
    (e) => {
      if (!selectedCell) return;

      const match = selectedCell.match(/^([A-Z]+)(\d+)$/);
      if (!match) return;

      const col = match[1].charCodeAt(0) - 65;
      const row = parseInt(match[2], 10) - 1;

      let newCol = col;
      let newRow = row;

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          newRow = Math.max(0, row - 1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          newRow = Math.min(rows - 1, row + 1);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          newCol = Math.max(0, col - 1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          newCol = Math.min(cols - 1, col + 1);
          break;
        case 'Tab':
          e.preventDefault();
          if (e.shiftKey) {
            newCol = col > 0 ? col - 1 : cols - 1;
            if (col === 0) newRow = Math.max(0, row - 1);
          } else {
            newCol = col < cols - 1 ? col + 1 : 0;
            if (col === cols - 1) newRow = Math.min(rows - 1, row + 1);
          }
          break;
        default:
          return;
      }

      const newCellId = makeCellId(newCol, newRow);
      onSelect(newCellId);

      // Focus the new cell
      setTimeout(() => {
        const cellEl = gridRef.current?.querySelector(
          `[data-cell-id="${newCellId}"]`
        );
        cellEl?.focus();
      }, 0);
    },
    [selectedCell, rows, cols, onSelect]
  );

  // Focus selected cell on mount or selection change
  useEffect(() => {
    if (selectedCell && gridRef.current) {
      const cellEl = gridRef.current.querySelector(
        `[data-cell-id="${selectedCell}"]`
      );
      cellEl?.focus();
    }
  }, [selectedCell]);

  const gridTemplateColumns = `48px repeat(${cols}, 1fr)`;

  return (
    <div
      className="grid-container"
      ref={gridRef}
      onKeyDown={handleGridKeyDown}
    >
      <div
        className="grid"
        style={{ gridTemplateColumns }}
      >
        {/* Top-left corner */}
        <div className="grid__corner"></div>
        
        {/* Column headers */}
        {colHeaders.map((col) => (
          <div key={col} className="grid__col-header">
            {col}
          </div>
        ))}

        {/* Rows */}
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="grid__row" style={{ display: 'contents' }}>
            {/* Row header */}
            <div className="grid__row-header">{r + 1}</div>
            
            {/* Cells */}
            {Array.from({ length: cols }, (_, c) => {
              const cellId = makeCellId(c, r);
              return (
                <Cell
                  key={cellId}
                  cellId={cellId}
                  data={cellData[cellId]}
                  isSelected={selectedCell === cellId}
                  onSelect={onSelect}
                  onCommit={onCommit}
                  isEditing={editingCell === cellId}
                  setEditingCell={setEditingCell}
                  editValue={editingCell === cellId ? editValue : ''}
                  setEditValue={setEditValue}
                  setCursorPosition={setCursorPosition}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
