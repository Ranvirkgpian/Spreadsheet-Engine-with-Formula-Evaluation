import { useState, useRef, useEffect, useCallback, memo } from 'react';

const Cell = memo(function Cell({ cellId, data, isSelected, onSelect, onCommit, isEditing, setEditingCell, editValue, setEditValue, setCursorPosition }) {
  const inputRef = useRef(null);

  const raw = data?.raw ?? '';
  const display = data?.display ?? '';
  const error = data?.error ?? null;

  useEffect(() => {
    if (isEditing && inputRef.current && document.activeElement !== inputRef.current) {
      inputRef.current.focus();
      // Only select all if we just started editing
      if (editValue === raw) {
        inputRef.current.select();
      }
    }
  }, [isEditing, editValue, raw]);

  const updateCursorPosition = useCallback(() => {
    if (inputRef.current) {
      setCursorPosition(inputRef.current.selectionStart);
    }
  }, [setCursorPosition]);

  const handleDoubleClick = useCallback(() => {
    setEditingCell(cellId);
    setEditValue(raw);
    onSelect(cellId);
  }, [raw, cellId, onSelect, setEditingCell, setEditValue]);

  const handleClick = useCallback(() => {
    onSelect(cellId);
  }, [cellId, onSelect]);

  const handleBlur = useCallback(() => {
    // Only commit if we click outside the grid entirely, otherwise the parent handles committing
    // actually, let's keep it simple: parent handles blur via grid selection, but here we can just do nothing
    // to avoid committing before the click is handled. Let App handle commit on selection change.
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setEditingCell(null);
      if (editValue !== raw) {
        onCommit(cellId, editValue);
      }
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setEditValue(''); // Not raw, parent won't commit if we just stop editing
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setEditingCell(null);
      if (editValue !== raw) {
        onCommit(cellId, editValue);
      }
    }
  }, [cellId, editValue, raw, onCommit, setEditingCell, setEditValue]);

  // Handle typing when selected but not editing
  const handleCellKeyDown = useCallback((e) => {
    if (!isEditing && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      setEditingCell(cellId);
      setEditValue(e.key);
    } else if (!isEditing && (e.key === 'Enter' || e.key === 'F2')) {
      e.preventDefault();
      setEditingCell(cellId);
      setEditValue(raw);
    } else if (!isEditing && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      onCommit(cellId, '');
    }
  }, [isEditing, raw, cellId, onCommit, setEditingCell, setEditValue]);

  const displayText = error
    ? error
    : typeof display === 'number'
    ? display.toString()
    : display || '';

  const isError = !!error;
  const isFormula = typeof raw === 'string' && raw.startsWith('=');

  return (
    <div
      className={`cell ${isSelected ? 'cell--selected' : ''} ${isError ? 'cell--error' : ''} ${isFormula && !isError ? 'cell--formula' : ''}`}
      onMouseDown={(e) => {
        // We need to prevent focus loss if another cell is currently being edited
        // Wait, here we only know if THIS cell is editing.
        // But App.jsx manages formula insertion, so we don't necessarily want to prevent default here unless we are *in* a formula edit.
        // Actually, preventing default onMouseDown on ANY cell prevents the active input from losing focus.
        // We want to prevent default if we are clicking a cell while ANOTHER cell is editing a formula.
        // Let's rely on the global active element or simply always prevent default on mousedown for the cell itself (not the input).
        if (e.target.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleCellKeyDown}
      tabIndex={isSelected ? 0 : -1}
      data-cell-id={cellId}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          className="cell__input"
          value={editValue}
          onChange={(e) => {
            setEditValue(e.target.value);
            updateCursorPosition();
          }}
          onSelect={updateCursorPosition}
          onKeyUp={updateCursorPosition}
          onMouseUp={updateCursorPosition}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
        />
      ) : (
        <span className="cell__display" title={isError ? raw : displayText}>
          {displayText}
        </span>
      )}
    </div>
  );
});

export default Cell;
