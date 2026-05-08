import { useState } from 'react';

export default function Toolbar({ onUndo, onRedo, canUndo, canRedo, gridSize, onResize }) {
  const [showResize, setShowResize] = useState(false);
  const [newCols, setNewCols] = useState(gridSize.cols);
  const [newRows, setNewRows] = useState(gridSize.rows);

  const handleResize = () => {
    const cols = Math.max(1, Math.min(26, newCols));
    const rows = Math.max(1, Math.min(100, newRows));
    onResize(cols, rows);
    setShowResize(false);
  };

  return (
    <div className="toolbar">
      <div className="toolbar__left">
        <div className="toolbar__brand">
          <span className="toolbar__logo">⊞</span>
          <span className="toolbar__title">ReactSheet</span>
        </div>
      </div>

      <div className="toolbar__center">
        <button
          className="toolbar__btn"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          <span>Undo</span>
        </button>
        <button
          className="toolbar__btn"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10" />
          </svg>
          <span>Redo</span>
        </button>

        <div className="toolbar__divider" />

        <button
          className={`toolbar__btn ${showResize ? 'toolbar__btn--active' : ''}`}
          onClick={() => setShowResize(!showResize)}
          title="Resize Grid"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
          </svg>
          <span>{gridSize.cols}×{gridSize.rows}</span>
        </button>
      </div>

      <div className="toolbar__right">
        <span className="toolbar__hint">Double-click or type to edit • Tab/Enter to confirm</span>
      </div>

      {showResize && (
        <div className="toolbar__resize-panel">
          <div className="toolbar__resize-field">
            <label>Columns (1-26):</label>
            <input
              type="number"
              min="1"
              max="26"
              value={newCols}
              onChange={(e) => setNewCols(parseInt(e.target.value) || 1)}
            />
          </div>
          <div className="toolbar__resize-field">
            <label>Rows (1-100):</label>
            <input
              type="number"
              min="1"
              max="100"
              value={newRows}
              onChange={(e) => setNewRows(parseInt(e.target.value) || 1)}
            />
          </div>
          <button className="toolbar__resize-apply" onClick={handleResize}>
            Apply
          </button>
        </div>
      )}
    </div>
  );
}
