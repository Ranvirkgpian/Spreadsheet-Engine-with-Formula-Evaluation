import { useState, useEffect, useCallback, useRef } from 'react';

export default function FormulaBar({ selectedCell, cellData, onCommit }) {
  const raw = selectedCell ? (cellData[selectedCell]?.raw ?? '') : '';
  const display = selectedCell ? (cellData[selectedCell]?.display ?? '') : '';
  const error = selectedCell ? (cellData[selectedCell]?.error ?? null) : null;

  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef(null);

  // Sync edit value when cell selection changes or cell data updates externally
  useEffect(() => {
    if (!editing) {
      setEditValue(raw);
    }
  }, [raw, editing, selectedCell]);

  const handleFocus = useCallback(() => {
    setEditing(true);
    setEditValue(raw);
  }, [raw]);

  const commitEdit = useCallback(() => {
    setEditing(false);
    if (selectedCell && editValue !== raw) {
      onCommit(selectedCell, editValue);
    }
  }, [selectedCell, editValue, raw, onCommit]);

  const handleBlur = useCallback(() => {
    commitEdit();
  }, [commitEdit]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit();
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setEditing(false);
      setEditValue(raw);
      inputRef.current?.blur();
    }
  }, [commitEdit, raw]);

  const displayValue = editing ? editValue : raw;

  return (
    <div className="formula-bar">
      <div className="formula-bar__cell-ref">
        <span>{selectedCell || '—'}</span>
      </div>
      <div className="formula-bar__fx">
        <span className="formula-bar__fx-icon">fx</span>
      </div>
      <div className="formula-bar__input-wrapper">
        <input
          ref={inputRef}
          className="formula-bar__input"
          value={displayValue}
          onFocus={handleFocus}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={selectedCell ? 'Enter value or formula (e.g., =A1+B2)' : 'Select a cell'}
          disabled={!selectedCell}
          spellCheck={false}
        />
        {error && !editing && (
          <span className="formula-bar__error-badge">{error}</span>
        )}
        {!error && !editing && raw.startsWith('=') && display !== '' && (
          <span className="formula-bar__result-badge">= {display}</span>
        )}
      </div>
    </div>
  );
}
