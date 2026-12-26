import type { Scanner } from "..";
import { TokenKinds } from "../utils/enum";
import { Rule } from "../utils/scanning/rules";
import { Token } from "../utils/token";
import type { byte } from "../../aliases";

const DirectiveKind = TokenKinds.Directive;

function isAsciiAlpha(b: number | undefined): boolean {
  return b != undefined && ((b >= 65 && b <= 90) || (b >= 97 && b <= 122));
}
function isAsciiDigit(b: number | undefined): boolean {
  return b != undefined && b >= 48 && b <= 57;
}
function isIdentStart(b: number | undefined): boolean {
  return b != undefined && (isAsciiAlpha(b) || b === 95 || b > 127);
}
function isIdentLoop(b: number | undefined): boolean {
  return isIdentStart(b) || isAsciiDigit(b);
}

/**
 * Directive rule (`#name args...`).
 *
 * @remarks
 * Based on the Lua directive rule. Reads a directive name and space-separated args until EOL/EOF.
 */
export const DirectiveRule = new Rule({
  enter(base: Scanner): boolean {
    return base.cursor.getCurrentCharacter() === 35 && isIdentStart(base.cursor.getNextCharacter());
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar(); // '#'
    base.cursor.advance();

    // directive name
    const name: byte[] = [];
    const n = base.cursor.getCurrentCharacter();
    if (n != undefined) {
      base.insertChar(n);
      name.push(n);
      base.cursor.advance();
    }
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      const c = base.cursor.getCurrentCharacter();
      if (!isIdentLoop(c)) break;
      if (c != undefined) {
        base.insertChar(c);
        name.push(c);
      }
      base.cursor.advance();
    }

    // args
    const args: byte[][] = [];
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      if (base.cursor.matchAChar(32)) {
        base.insertChar();
        base.cursor.advance();
      } else {
        const arg: byte[] = [];
        args.push(arg);
        const c = base.cursor.getCurrentCharacter();
        if (c != undefined) arg.push(c);
        base.insertChar();
        base.cursor.advance();
        while (true) {
          if (base.cursor.isEOF() || base.cursor.isEOL()) break;
          if (base.cursor.matchAChar(32)) break;
          const c2 = base.cursor.getCurrentCharacter();
          if (c2 != undefined) arg.push(c2);
          base.insertChar();
          base.cursor.advance();
        }
      }
    }

    const End = base.cursor.newSpan();
    return new Token({
      kind: { category: DirectiveKind },
      token: [...base.token],
      location: { start: Start, end: End },
      extra: { name, args },
    });
  },
  exportable: [DirectiveKind],
});
