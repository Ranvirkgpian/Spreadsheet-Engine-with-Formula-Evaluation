/**
 * Formula Engine
 * 
 * Handles parsing, evaluation, dependency tracking, and circular reference
 * detection for spreadsheet formulas. Uses a recursive descent parser for
 * expression evaluation and a dependency graph with topological sorting
 * for efficient recalculation.
 */

// ─── Token Types ───────────────────────────────────────────────────────────────
const TokenType = {
  NUMBER: 'NUMBER',
  CELL_REF: 'CELL_REF',
  OPERATOR: 'OPERATOR',
  LPAREN: 'LPAREN',
  RPAREN: 'RPAREN',
  EOF: 'EOF',
};

// ─── Tokenizer ─────────────────────────────────────────────────────────────────

function tokenize(formula) {
  const tokens = [];
  let i = 0;

  while (i < formula.length) {
    const ch = formula[i];

    // Skip whitespace
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Numbers (including decimals)
    if (/\d/.test(ch) || (ch === '.' && i + 1 < formula.length && /\d/.test(formula[i + 1]))) {
      let num = '';
      while (i < formula.length && (/\d/.test(formula[i]) || formula[i] === '.')) {
        num += formula[i];
        i++;
      }
      if (isNaN(Number(num))) {
        throw new Error(`Invalid number: ${num}`);
      }
      tokens.push({ type: TokenType.NUMBER, value: Number(num) });
      continue;
    }

    // Cell references (e.g., A1, J10, AA1 would be invalid for our grid)
    if (/[A-Ja-j]/.test(ch)) {
      let ref = '';
      // Capture the column letter(s)
      while (i < formula.length && /[A-Za-z]/.test(formula[i])) {
        ref += formula[i].toUpperCase();
        i++;
      }
      // Capture the row number
      let rowPart = '';
      while (i < formula.length && /\d/.test(formula[i])) {
        rowPart += formula[i];
        i++;
      }
      if (rowPart.length > 0 && ref.length === 1) {
        tokens.push({ type: TokenType.CELL_REF, value: ref + rowPart });
      } else {
        throw new Error(`Invalid reference: ${ref}${rowPart}`);
      }
      continue;
    }

    // Operators
    if ('+-*/'.includes(ch)) {
      tokens.push({ type: TokenType.OPERATOR, value: ch });
      i++;
      continue;
    }

    // Parentheses
    if (ch === '(') {
      tokens.push({ type: TokenType.LPAREN });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: TokenType.RPAREN });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: '${ch}'`);
  }

  tokens.push({ type: TokenType.EOF });
  return tokens;
}

// ─── Recursive Descent Parser & Evaluator ──────────────────────────────────────
// Grammar:
//   expression = term (('+' | '-') term)*
//   term       = unary (('*' | '/') unary)*
//   unary      = ('-' | '+') unary | primary
//   primary    = NUMBER | CELL_REF | '(' expression ')'

class Parser {
  constructor(tokens, getCellValue) {
    this.tokens = tokens;
    this.pos = 0;
    this.getCellValue = getCellValue;
    this.referencedCells = new Set();
  }

  peek() {
    return this.tokens[this.pos];
  }

  consume(expectedType) {
    const token = this.tokens[this.pos];
    if (expectedType && token.type !== expectedType) {
      throw new Error(`Expected ${expectedType} but got ${token.type}`);
    }
    this.pos++;
    return token;
  }

  parse() {
    const result = this.expression();
    if (this.peek().type !== TokenType.EOF) {
      throw new Error('Unexpected tokens after expression');
    }
    return result;
  }

  expression() {
    let left = this.term();

    while (
      this.peek().type === TokenType.OPERATOR &&
      (this.peek().value === '+' || this.peek().value === '-')
    ) {
      const op = this.consume().value;
      const right = this.term();
      if (op === '+') left = left + right;
      else left = left - right;
    }

    return left;
  }

  term() {
    let left = this.unary();

    while (
      this.peek().type === TokenType.OPERATOR &&
      (this.peek().value === '*' || this.peek().value === '/')
    ) {
      const op = this.consume().value;
      const right = this.unary();
      if (op === '*') left = left * right;
      else {
        if (right === 0) throw new Error('Division by zero');
        left = left / right;
      }
    }

    return left;
  }

  unary() {
    if (
      this.peek().type === TokenType.OPERATOR &&
      (this.peek().value === '-' || this.peek().value === '+')
    ) {
      const op = this.consume().value;
      const val = this.unary();
      return op === '-' ? -val : val;
    }
    return this.primary();
  }

  primary() {
    const token = this.peek();

    if (token.type === TokenType.NUMBER) {
      this.consume();
      return token.value;
    }

    if (token.type === TokenType.CELL_REF) {
      this.consume();
      this.referencedCells.add(token.value);
      const val = this.getCellValue(token.value);
      if (val === null || val === undefined || val === '') return 0;
      if (typeof val === 'string') {
        // Try to parse as number
        const num = Number(val);
        if (isNaN(num)) throw new Error(`Non-numeric cell value in ${token.value}`);
        return num;
      }
      return val;
    }

    if (token.type === TokenType.LPAREN) {
      this.consume();
      const result = this.expression();
      this.consume(TokenType.RPAREN);
      return result;
    }

    throw new Error(`Unexpected token: ${token.type}`);
  }
}

// ─── Cell ID Utilities ─────────────────────────────────────────────────────────

export function parseCellId(cellId) {
  const match = cellId.match(/^([A-Z]+)(\d+)$/);
  if (!match) return null;
  const col = match[1].charCodeAt(0) - 65; // A=0, B=1, ...
  const row = parseInt(match[2], 10) - 1;   // 1-indexed -> 0-indexed
  return { col, row };
}

export function makeCellId(col, row) {
  return String.fromCharCode(65 + col) + (row + 1);
}

// ─── Dependency Graph ──────────────────────────────────────────────────────────

export class DependencyGraph {
  constructor() {
    // cell -> Set of cells it depends ON (its formula references)
    this.dependencies = new Map();
    // cell -> Set of cells that depend on IT (reverse lookup)
    this.dependents = new Map();
  }

  /**
   * Set the dependencies for a cell. This updates both the forward and
   * reverse lookup maps.
   */
  setDependencies(cellId, deps) {
    // Remove old reverse links
    const oldDeps = this.dependencies.get(cellId);
    if (oldDeps) {
      for (const dep of oldDeps) {
        const rev = this.dependents.get(dep);
        if (rev) {
          rev.delete(cellId);
          if (rev.size === 0) this.dependents.delete(dep);
        }
      }
    }

    // Set new forward links
    if (deps.size === 0) {
      this.dependencies.delete(cellId);
    } else {
      this.dependencies.set(cellId, new Set(deps));
    }

    // Set new reverse links
    for (const dep of deps) {
      if (!this.dependents.has(dep)) {
        this.dependents.set(dep, new Set());
      }
      this.dependents.get(dep).add(cellId);
    }
  }

  /**
   * Get all cells that directly depend on the given cell.
   */
  getDependents(cellId) {
    return this.dependents.get(cellId) || new Set();
  }

  /**
   * Detect if adding the given dependencies for a cell would create a
   * circular reference. Uses DFS cycle detection.
   */
  hasCircular(cellId, newDeps) {
    // Check if cellId transitively depends on itself through newDeps
    const visited = new Set();
    const stack = [...newDeps];

    while (stack.length > 0) {
      const current = stack.pop();
      if (current === cellId) return true;
      if (visited.has(current)) continue;
      visited.add(current);

      const currentDeps = this.dependencies.get(current);
      if (currentDeps) {
        for (const dep of currentDeps) {
          stack.push(dep);
        }
      }
    }
    return false;
  }

  /**
   * Get all cells that need to be recalculated when the given cell changes,
   * in topological order (cells with no further dependents first... actually
   * we want leaf-to-root, so dependents are computed level by level).
   */
  getRecalculationOrder(cellId) {
    const order = [];
    const visited = new Set();
    const queue = [cellId];

    while (queue.length > 0) {
      const current = queue.shift();
      const deps = this.getDependents(current);
      for (const dep of deps) {
        if (!visited.has(dep)) {
          visited.add(dep);
          order.push(dep);
          queue.push(dep);
        }
      }
    }

    return order;
  }

  /**
   * Remove a cell from the graph entirely.
   */
  removeCell(cellId) {
    this.setDependencies(cellId, new Set());
  }
}

// ─── Spreadsheet Engine ────────────────────────────────────────────────────────

export class SpreadsheetEngine {
  constructor(numCols = 10, numRows = 10) {
    this.numCols = numCols;
    this.numRows = numRows;
    // Raw input values (what the user typed)
    this.rawValues = new Map();
    // Computed/display values
    this.computedValues = new Map();
    // Error state for cells
    this.errors = new Map();
    // Dependency graph
    this.depGraph = new DependencyGraph();
  }

  /**
   * Check if a cell reference is valid for this grid.
   */
  isValidCell(cellId) {
    const parsed = parseCellId(cellId);
    if (!parsed) return false;
    return parsed.col >= 0 && parsed.col < this.numCols &&
           parsed.row >= 0 && parsed.row < this.numRows;
  }

  /**
   * Get the display value for a cell (computed value or raw value).
   */
  getDisplayValue(cellId) {
    if (this.errors.has(cellId)) {
      return this.errors.get(cellId);
    }
    if (this.computedValues.has(cellId)) {
      return this.computedValues.get(cellId);
    }
    return this.rawValues.get(cellId) ?? '';
  }

  /**
   * Get the computed numeric value for a cell (used by formula evaluator).
   */
  getCellValue(cellId) {
    if (this.errors.has(cellId)) {
      throw new Error(`Referenced cell ${cellId} has an error`);
    }
    if (this.computedValues.has(cellId)) {
      return this.computedValues.get(cellId);
    }
    const raw = this.rawValues.get(cellId);
    if (raw === undefined || raw === '') return 0;
    const num = Number(raw);
    return isNaN(num) ? raw : num;
  }

  /**
   * Set a cell's value and trigger recalculation of dependents.
   * Returns the set of cell IDs that were updated (for React to know what changed).
   */
  setCellValue(cellId, rawValue) {
    const updatedCells = new Set([cellId]);

    // Store the raw value
    this.rawValues.set(cellId, rawValue);
    this.errors.delete(cellId);
    this.computedValues.delete(cellId);

    if (rawValue === '' || rawValue === null || rawValue === undefined) {
      // Cell cleared
      this.depGraph.removeCell(cellId);
      this.rawValues.delete(cellId);
    } else if (typeof rawValue === 'string' && rawValue.startsWith('=')) {
      // Formula
      const formulaText = rawValue.substring(1).trim();
      this._evaluateFormula(cellId, formulaText);
    } else {
      // Plain value
      this.depGraph.setDependencies(cellId, new Set());
      const num = Number(rawValue);
      if (!isNaN(num) && rawValue.trim() !== '') {
        this.computedValues.set(cellId, num);
      } else {
        this.computedValues.set(cellId, rawValue);
      }
    }

    // Recalculate dependents
    const order = this.depGraph.getRecalculationOrder(cellId);
    for (const depCellId of order) {
      updatedCells.add(depCellId);
      const depRaw = this.rawValues.get(depCellId);
      if (depRaw && typeof depRaw === 'string' && depRaw.startsWith('=')) {
        this._evaluateFormula(depCellId, depRaw.substring(1).trim());
      }
    }

    return updatedCells;
  }

  /**
   * Extract cell references from a formula string without evaluating it.
   */
  _extractDependencies(formulaText) {
    try {
      const depTokens = tokenize(formulaText);
      const depParser = new Parser(depTokens, () => 0);
      try {
        depParser.parse();
      } catch {
        // Ignore eval errors, we just want cell refs
      }
      return depParser.referencedCells;
    } catch {
      return new Set();
    }
  }

  /**
   * Evaluate a formula for a specific cell.
   */
  _evaluateFormula(cellId, formulaText) {
    try {
      if (!formulaText || formulaText.trim() === '') {
        throw new Error('Empty formula');
      }

      // Extract dependencies first
      const deps = this._extractDependencies(formulaText);

      // Validate all refs
      for (const ref of deps) {
        if (!this.isValidCell(ref)) {
          throw new Error(`Invalid cell reference: ${ref}`);
        }
      }

      // Check for circular references
      if (this.depGraph.hasCircular(cellId, deps)) {
        this.errors.set(cellId, '#CIRCULAR');
        this.computedValues.delete(cellId);
        // Still register dependencies so reverse lookups work correctly.
        // This ensures both sides of a mutual dependency detect #CIRCULAR.
        this.depGraph.setDependencies(cellId, deps);
        return;
      }

      // Check if any referenced cell has a #CIRCULAR error — propagate it
      for (const ref of deps) {
        if (this.errors.get(ref) === '#CIRCULAR') {
          this.errors.set(cellId, '#CIRCULAR');
          this.computedValues.delete(cellId);
          this.depGraph.setDependencies(cellId, deps);
          return;
        }
      }

      // Update dependency graph
      this.depGraph.setDependencies(cellId, deps);

      // Tokenize and parse for evaluation
      const tokens = tokenize(formulaText);
      const parser = new Parser(tokens, (ref) => {
        if (!this.isValidCell(ref)) {
          throw new Error(`Invalid cell reference: ${ref}`);
        }
        // Need to evaluate cell correctly if it hasn't been evaluated yet
        // However, we rely on the dependency graph for correct topological sort
        return this.getCellValue(ref);
      });

      // Evaluate
      const result = parser.parse();

      if (!isFinite(result)) {
        throw new Error('Result is not finite');
      }

      // Round to avoid floating point noise
      const rounded = Math.round(result * 1e10) / 1e10;
      this.computedValues.set(cellId, rounded);
      this.errors.delete(cellId);
    } catch (err) {
      this.errors.set(cellId, '#ERROR');
      this.computedValues.delete(cellId);
    }
  }

  /**
   * Get a complete snapshot of the engine state (for undo/redo).
   */
  getSnapshot() {
    return {
      rawValues: new Map(this.rawValues),
    };
  }

  /**
   * Restore the engine from a snapshot (for undo/redo).
   * Recalculates everything from raw values.
   */
  restoreSnapshot(snapshot) {
    this.rawValues = new Map(snapshot.rawValues);
    this.computedValues = new Map();
    this.errors = new Map();
    this.depGraph = new DependencyGraph();

    // Re-evaluate all cells. Plain values first, then formulas.
    const formulaCells = [];
    for (const [cellId, raw] of this.rawValues) {
      if (typeof raw === 'string' && raw.startsWith('=')) {
        formulaCells.push(cellId);
      } else {
        const num = Number(raw);
        if (!isNaN(num) && raw.toString().trim() !== '') {
          this.computedValues.set(cellId, num);
        } else {
          this.computedValues.set(cellId, raw);
        }
      }
    }

    // Evaluate formulas (may need multiple passes for dependencies)
    let maxPasses = 20;
    let changed = true;
    while (changed && maxPasses-- > 0) {
      changed = false;
      for (const cellId of formulaCells) {
        const oldVal = this.computedValues.get(cellId);
        const oldErr = this.errors.get(cellId);
        this._evaluateFormula(cellId, this.rawValues.get(cellId).substring(1).trim());
        const newVal = this.computedValues.get(cellId);
        const newErr = this.errors.get(cellId);
        if (oldVal !== newVal || oldErr !== newErr) {
          changed = true;
        }
      }
    }
  }

  /**
   * Resize the grid. Clears cells that fall outside the new bounds.
   */
  resize(numCols, numRows) {
    this.numCols = numCols;
    this.numRows = numRows;

    // Remove cells outside new bounds
    for (const cellId of [...this.rawValues.keys()]) {
      if (!this.isValidCell(cellId)) {
        this.rawValues.delete(cellId);
        this.computedValues.delete(cellId);
        this.errors.delete(cellId);
        this.depGraph.removeCell(cellId);
      }
    }
  }
}
