import { useState, useEffect, useCallback, useRef } from 'react';

export default function FormulaBar({ selectedCell, cellData, onCommit, editingCell, setEditingCell, editValue, setEditValue, setCursorPosition }) {
  const raw = selectedCell ? (cellData[selectedCell]?.raw ?? '') : '';
  const display = selectedCell ? (cellData[selectedCell]?.display ?? '') : '';
  const error = selectedCell ? (cellData[selectedCell]?.error ?? null) : null;

  const inputRef = useRef(null);

  // Is the formula bar editing the selected cell?
  const isEditing = editingCell === selectedCell && selectedCell !== null;

  const updateCursorPosition = useCallback(() => {
    if (inputRef.current) {
      setCursorPosition(inputRef.current.selectionStart);
    }
  }, [setCursorPosition]);

  const handleFocus = useCallback(() => {
    if (selectedCell) {
      setEditingCell(selectedCell);
      setEditValue(raw);
    }
  }, [selectedCell, raw, setEditingCell, setEditValue]);

  const commitEdit = useCallback(() => {
    if (selectedCell && editValue !== raw) {
      onCommit(selectedCell, editValue);
    }
    setEditingCell(null);
  }, [selectedCell, editValue, raw, onCommit, setEditingCell]);

  const handleBlur = useCallback(() => {
    commitEdit();
  }, [commitEdit]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit();
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setEditValue('');
      inputRef.current?.blur();
    }
  }, [commitEdit, setEditingCell, setEditValue]);

  const displayValue = isEditing ? editValue : raw;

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
          onChange={(e) => {
            setEditValue(e.target.value);
            updateCursorPosition();
          }}
          onSelect={updateCursorPosition}
          onKeyUp={updateCursorPosition}
          onMouseUp={updateCursorPosition}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={selectedCell ? 'Enter value or formula (e.g., =A1+B2)' : 'Select a cell'}
          disabled={!selectedCell}
          spellCheck={false}
        />
        {error && !isEditing && (
          <span className="formula-bar__error-badge">{error}</span>
        )}
        {!error && !isEditing && raw.startsWith('=') && display !== '' && (
          <span className="formula-bar__result-badge">= {display}</span>
        )}
      </div>
    </div>
  );
}
