import type { Scanner } from "../..";
import { TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";

const SpaceChar = 32;
const TabChar = 9;

type IndentState = { stack: number[]; spaces: number; tabs: number };

function getState(base: Scanner): IndentState {
  const anyBase = base as any;
  if (!anyBase.extra) anyBase.extra = {};
  if (!anyBase.extra.indentation) {
    anyBase.extra.indentation = { stack: [0], spaces: 0, tabs: 0 } as IndentState;
  }
  return anyBase.extra.indentation as IndentState;
}

/**
 * Indentation rule (Python-like reference).
 *
 * @remarks
 * Runs at line start (column 0) when current char is space/tab.
 * Emits Indent/Dedent tokens based on indentation stack.
 */
export const IndentationRule = new Rule({
  enter(base: Scanner): boolean {
    const loc = (base.cursor as any).location; // Span has line/column
    const col = loc?.column ?? 0;
    if (col !== 0) return false;
    const c = base.cursor.getCurrentCharacter();
    return c === SpaceChar || c === TabChar;
  },
  loop(base: Scanner): Token | boolean | null {
    const state = getState(base);
    const Start = base.cursor.newSpan();
    let count = 0;
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      const c = base.cursor.getCurrentCharacter();
      if (c === SpaceChar) { state.spaces++; count += 1; base.cursor.advance(); continue; }
      if (c === TabChar) { state.tabs++; count += 4; base.cursor.advance(); continue; }
      break;
    }
    // ignore blank/comment-only lines? simple heuristic: if EOL/EOF after indent, do nothing
    const End = base.cursor.newSpan();
    if (base.cursor.isEOL() || base.cursor.isEOF()) return null;

    const top = state.stack[state.stack.length - 1] ?? 0;
    if (count > top) {
      state.stack.push(count);
      return new Token({ kind: { category: TokenKinds.Indent }, location: { start: Start, end: End } });
    }
    if (count < top) {
      // emit one dedent now; remaining will be handled on next passes by re-entering when column 0? 
      // Simple approach: pop once and emit one Dedent; if still mismatch, push a marker by moving cursor? not possible.
      // Better: emit one Dedent and keep column at 0 by not advancing; but cursor already advanced past spaces.
      // Pragmatic: emit multiple dedents by looping via tokens buffer directly.
      while ((state.stack[state.stack.length - 1] ?? 0) > count) {
        state.stack.pop();
        base.emitToken(new Token({ kind: { category: TokenKinds.Dedent }, location: { start: Start, end: End } }));
        if ((state.stack[state.stack.length - 1] ?? 0) < count) {
          base.errors.emit({ text: "Inconsistent indentation.", location: { start: Start, end: End } });
          break;
        }
      }
      return null;
    }
    return null;
  },
  exportable: [TokenKinds.Indent, TokenKinds.Dedent, TokenKinds.NewLine],
});
