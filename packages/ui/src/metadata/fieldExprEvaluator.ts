export type ExprToken =
  | { kind: 'id'; value: string }
  | { kind: 'str'; value: string }
  | { kind: 'num'; value: number }
  | { kind: 'bool'; value: boolean }
  | { kind: 'null' }
  | { kind: 'op'; value: string }
  | { kind: 'lparen' }
  | { kind: 'rparen' }
  | { kind: 'lbrack' }
  | { kind: 'rbrack' }
  | { kind: 'comma' };

function tokenizeExpr(expr: string): ExprToken[] {
  const tokens: ExprToken[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === '[') {
      tokens.push({ kind: 'lbrack' });
      i += 1;
      continue;
    }
    if (ch === ']') {
      tokens.push({ kind: 'rbrack' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma' });
      i += 1;
      continue;
    }

    const twoChar = expr.slice(i, i + 2);
    if (
      twoChar === '===' ||
      expr.slice(i, i + 3) === '===' ||
      expr.slice(i, i + 3) === '!=='
    ) {
      const three = expr.slice(i, i + 3);
      if (three === '===' || three === '!==') {
        tokens.push({ kind: 'op', value: three === '===' ? '==' : '!=' });
        i += 3;
        continue;
      }
    }
    if (
      twoChar === '==' ||
      twoChar === '!=' ||
      twoChar === '>=' ||
      twoChar === '<=' ||
      twoChar === '&&' ||
      twoChar === '||'
    ) {
      tokens.push({ kind: 'op', value: twoChar });
      i += 2;
      continue;
    }

    if (ch === '=' || ch === '>' || ch === '<' || ch === '!') {
      tokens.push({ kind: 'op', value: ch === '=' ? '==' : ch });
      i += 1;
      continue;
    }

    if (ch === "'" || ch === '"') {
      const quote = ch;
      i += 1;
      let str = '';
      while (i < expr.length && expr[i] !== quote) {
        if (expr[i] === '\\' && i + 1 < expr.length) {
          str += expr[i + 1];
          i += 2;
        } else {
          str += expr[i];
          i += 1;
        }
      }
      if (i >= expr.length) {
        throw new Error('Unterminated string literal');
      }
      i += 1;
      tokens.push({ kind: 'str', value: str });
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '-' && /[0-9]/.test(expr[i + 1] ?? ''))) {
      const start = i;
      if (ch === '-') i += 1;
      while (i < expr.length && /[0-9.]/.test(expr[i])) i += 1;
      const num = Number(expr.slice(start, i));
      if (!Number.isFinite(num)) throw new Error('Invalid number');
      tokens.push({ kind: 'num', value: num });
      continue;
    }

    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < expr.length && /[A-Za-z0-9_.]/.test(expr[i])) i += 1;
      const word = expr.slice(start, i);
      const lower = word.toLowerCase();
      if (lower === 'true') {
        tokens.push({ kind: 'bool', value: true });
      } else if (lower === 'false') {
        tokens.push({ kind: 'bool', value: false });
      } else if (lower === 'null' || lower === 'none') {
        tokens.push({ kind: 'null' });
      } else if (lower === 'and') {
        tokens.push({ kind: 'op', value: '&&' });
      } else if (lower === 'or') {
        tokens.push({ kind: 'op', value: '||' });
      } else if (lower === 'not') {
        if (expr.slice(i).trimStart().toLowerCase().startsWith('in')) {
          const rest = expr.slice(i);
          const match = rest.match(/^\s+in\b/i);
          if (match) {
            i += match[0].length;
            tokens.push({ kind: 'op', value: 'not in' });
            continue;
          }
        }
        tokens.push({ kind: 'op', value: '!' });
      } else if (lower === 'in') {
        tokens.push({ kind: 'op', value: 'in' });
      } else {
        tokens.push({ kind: 'id', value: word });
      }
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

class ExprParser {
  private pos = 0;

  constructor(
    private readonly tokens: ExprToken[],
    private readonly values: Record<string, unknown>,
  ) {}

  private peek(): ExprToken | undefined {
    return this.tokens[this.pos];
  }

  private consume(): ExprToken | undefined {
    const tok = this.tokens[this.pos];
    this.pos += 1;
    return tok;
  }

  parse(): unknown {
    if (this.tokens.length === 0) return false;
    const result = this.parseOr();
    if (this.pos < this.tokens.length) {
      throw new Error('Unexpected trailing token');
    }
    return result;
  }

  private parseOr(): unknown {
    let left = this.parseAnd();
    let next = this.peek();
    while (next?.kind === 'op' && next.value === '||') {
      this.consume();
      const right = this.parseAnd();
      left = Boolean(left) || Boolean(right);
      next = this.peek();
    }
    return left;
  }

  private parseAnd(): unknown {
    let left = this.parseNot();
    let next = this.peek();
    while (next?.kind === 'op' && next.value === '&&') {
      this.consume();
      const right = this.parseNot();
      left = Boolean(left) && Boolean(right);
      next = this.peek();
    }
    return left;
  }

  private parseNot(): unknown {
    const next = this.peek();
    if (next?.kind === 'op' && next.value === '!') {
      this.consume();
      return !Boolean(this.parseNot());
    }
    return this.parseComparison();
  }

  private parseComparison(): unknown {
    const left = this.parsePrimary();
    const next = this.peek();
    if (
      next?.kind === 'op' &&
      ['==', '!=', '>', '>=', '<', '<=', 'in', 'not in'].includes(next.value)
    ) {
      this.consume();
      const right = this.parsePrimary();
      switch (next.value) {
        case '==':
          return left === right || String(left ?? '') === String(right ?? '');
        case '!=':
          return left !== right && String(left ?? '') !== String(right ?? '');
        case '>':
          return Number(left) > Number(right);
        case '>=':
          return Number(left) >= Number(right);
        case '<':
          return Number(left) < Number(right);
        case '<=':
          return Number(left) <= Number(right);
        case 'in': {
          const list = Array.isArray(right) ? right : [right];
          return list.some(
            (item) => item === left || String(item) === String(left ?? ''),
          );
        }
        case 'not in': {
          const list = Array.isArray(right) ? right : [right];
          return !list.some(
            (item) => item === left || String(item) === String(left ?? ''),
          );
        }
      }
    }
    return left;
  }

  private parsePrimary(): unknown {
    const tok = this.peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.kind === 'lparen') {
      this.consume();
      const inner = this.parseOr();
      if (this.peek()?.kind !== 'rparen') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return inner;
    }

    if (tok.kind === 'lbrack') {
      this.consume();
      const arr: unknown[] = [];
      while (this.peek() && this.peek()?.kind !== 'rbrack') {
        arr.push(this.parseOr());
        if (this.peek()?.kind === 'comma') {
          this.consume();
        } else {
          break;
        }
      }
      if (this.peek()?.kind !== 'rbrack') {
        throw new Error('Missing closing bracket');
      }
      this.consume();
      return arr;
    }

    this.consume();
    if (tok.kind === 'str' || tok.kind === 'num' || tok.kind === 'bool') {
      return tok.value;
    }
    if (tok.kind === 'null') {
      return null;
    }
    if (tok.kind === 'id') {
      return this.values[tok.value];
    }

    throw new Error('Invalid token in expression');
  }
}

export function evaluateFieldExpr(
  expr: string | undefined,
  values: Record<string, unknown>,
): boolean {
  if (!expr || !expr.trim()) return false;
  try {
    const tokens = tokenizeExpr(expr.trim());
    const parser = new ExprParser(tokens, values);
    return Boolean(parser.parse());
  } catch {
    return false;
  }
}

export function computeDueDate(offsetDays = 3, baseDate = new Date()): string {
  const target = new Date(baseDate.getTime() + offsetDays * 86400000);
  const year = target.getUTCFullYear();
  const month = String(target.getUTCMonth() + 1).padStart(2, '0');
  const day = String(target.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
