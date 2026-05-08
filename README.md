# ReactSheet — React Spreadsheet Grid

A fully client-side React spreadsheet with formula evaluation, dependency tracking, circular reference detection, and undo/redo support.

![React](https://img.shields.io/badge/React-18-blue)
![Vite](https://img.shields.io/badge/Vite-6-purple)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

### Core
- **10×10 editable grid** (resizable up to 26×100)
- Columns **A–J**, rows **1–10** (default)
- Supports numeric values, text, and formulas

### Formula Engine
- Formulas start with `=` (e.g., `=A1+B2`, `=A1*2`, `=(C1+D1)/3`)
- Full arithmetic support: `+`, `-`, `*`, `/`
- Parentheses for grouping
- Unary operators (`=-A1`)
- Cell references across the grid
- Recursive descent parser — no external parsing libraries

### Dependency Management
- Automatic dependency graph tracking
- Topological recalculation order
- Efficient updates: only affected cells are recalculated
- Cascading updates propagate automatically

### Error Handling
- **`#CIRCULAR`** — Circular reference detected
- **`#ERROR`** — Invalid formula, bad cell reference, division by zero
- Errors are isolated — one bad cell won't break the grid

### Bonus Features
- ✅ **Undo/Redo** — Ctrl+Z / Ctrl+Y (up to 100 history steps)
- ✅ **Dynamic grid sizing** — Resize to any dimensions via toolbar
- ✅ **Optimized recalculation** — Only recalculates affected dependents

## Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### Install & Run

```bash
# Clone the repository
git clone <repository-url>
cd react-spreadsheet

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

## Usage Guide

| Action | How |
|--------|-----|
| Select a cell | Click on it |
| Edit a cell | Double-click or start typing |
| Enter a formula | Type `=` followed by an expression (e.g., `=A1+B2`) |
| Confirm input | Press **Enter** or **Tab** |
| Cancel editing | Press **Escape** |
| Navigate | Arrow keys, Tab, Shift+Tab |
| Undo | **Ctrl+Z** |
| Redo | **Ctrl+Y** or **Ctrl+Shift+Z** |
| Resize grid | Click the grid size button in the toolbar |
| Delete cell | Press **Delete** or **Backspace** |

## Example Scenario

1. Enter `5` in cell **A1**
2. Enter `=A1+3` in cell **B1** → displays **8**
3. Enter `=B1*2` in cell **C1** → displays **16**
4. Change **A1** to `10`
5. **B1** automatically updates to **13**
6. **C1** automatically updates to **26**

### Circular Reference
- Enter `=B2` in **A2** and `=A2` in **B2**
- Both cells display **#CIRCULAR**

### Error Handling
- Enter `=A1+` in **C3** → displays **#ERROR**
- Other cells remain unaffected

## Architecture

```
src/
├── engine/
│   └── formulaEngine.js     # Tokenizer, parser, evaluator, dependency graph
├── hooks/
│   └── useSpreadsheet.js     # React state management, undo/redo
├── components/
│   ├── Cell.jsx              # Individual cell (memoized)
│   ├── Grid.jsx              # Grid layout with headers & navigation
│   ├── FormulaBar.jsx        # Formula bar with cell ref & result display
│   └── Toolbar.jsx           # Undo/redo, grid resize controls
├── App.jsx                   # Root component
├── index.css                 # Design system & styles
└── main.jsx                  # Entry point
```

## Technical Details

- **Formula Parsing**: Custom recursive descent parser (tokenizer → AST → evaluator)
- **Dependency Tracking**: Forward + reverse dependency maps for O(1) lookup
- **Cycle Detection**: DFS-based cycle detection before dependency registration
- **Recalculation**: BFS-based topological ordering of affected cells
- **Performance**: React.memo on Cell components, minimal re-renders

## License

MIT
