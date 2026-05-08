import { useState, useRef, useEffect, useCallback, memo } from 'react';

const Cell = memo(function Cell({ cellId, data, isSelected, onSelect, onCommit }) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef(null);

  const raw = data?.raw ?? '';
  const display = data?.display ?? '';
  const error = data?.error ?? null;

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleDoubleClick = useCallback(() => {
    setEditing(true);
    setEditValue(raw);
    onSelect(cellId);
  }, [raw, cellId, onSelect]);

  const handleClick = useCallback(() => {
    if (!editing) {
      onSelect(cellId);
    }
  }, [editing, cellId, onSelect]);

  const handleBlur = useCallback(() => {
    setEditing(false);
    if (editValue !== raw) {
      onCommit(cellId, editValue);
    }
  }, [cellId, editValue, raw, onCommit]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setEditing(false);
      if (editValue !== raw) {
        onCommit(cellId, editValue);
      }
    } else if (e.key === 'Escape') {
      setEditing(false);
      setEditValue(raw);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setEditing(false);
      if (editValue !== raw) {
        onCommit(cellId, editValue);
      }
    }
  }, [cellId, editValue, raw, onCommit]);

  // Handle typing when selected but not editing
  const handleCellKeyDown = useCallback((e) => {
    if (!editing && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      setEditing(true);
      setEditValue(e.key);
    } else if (!editing && (e.key === 'Enter' || e.key === 'F2')) {
      e.preventDefault();
      setEditing(true);
      setEditValue(raw);
    } else if (!editing && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      onCommit(cellId, '');
    }
  }, [editing, raw, cellId, onCommit]);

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
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleCellKeyDown}
      tabIndex={isSelected ? 0 : -1}
      data-cell-id={cellId}
    >
      {editing ? (
        <input
          ref={inputRef}
          className="cell__input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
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
