import type { Scanner } from "../../..";
import { TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

const BitStringKind = TokenKinds.BitString;

function isHex(b: number | undefined): boolean {
  if (b == undefined) return false;
  return (b >= 48 && b <= 57) || (b >= 65 && b <= 70) || (b >= 97 && b <= 102);
}
function isBit(b: number | undefined): boolean { return b === 48 || b === 49; }

/**
 * Bitstring/blob literal rule.
 *
 * @remarks
 * Supports:
 * - `B'1010'` / `b'1010'` (bit string)
 * - `X'FF00'` / `x'FF00'` (hex blob, SQLite-style reference)
 */
export const BitStringRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    if (n !== 39 && n !== 34) return false; // quote
    return c === 66 || c === 98 || c === 88 || c === 120; // B b X x
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    const prefix = base.cursor.getCurrentCharacter() as byte;
    base.insertChar(prefix); base.cursor.advance();
    const quote = base.cursor.getCurrentCharacter();
    if (quote !== 39 && quote !== 34) {
      const p = base.cursor.newSpan();
      base.errors.emit({ text: "Malformed BitString literal.", location: { start: p, end: p } });
      return new Token({ kind: { category: BitStringKind }, token: [...base.token], location: { start: Start, end: p }, extra: { type: "SyntaxError", text: "Malformed BitString literal." } });
    }
    base.insertChar(quote); base.cursor.advance();

    const isHexMode = prefix === 88 || prefix === 120;
    const data: byte[] = [];
    let closed = false;
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) {
        base.errors.emit({ text: "Unterminated BitString literal.", location: { start: Start, end: base.cursor.newSpan() } });
        break;
      }
      const c = base.cursor.getCurrentCharacter();
      if (c === quote) {
        base.insertChar(c); base.cursor.advance(); closed = true; break;
      }
      const ok = isHexMode ? isHex(c) : isBit(c);
      if (!ok) {
        const p = base.cursor.newSpan();
        base.errors.emit({ text: isHexMode ? "Invalid hex digit in BitString." : "Invalid bit in BitString.", location: { start: p, end: p } });
        // consume bad char to avoid infinite loop
        if (c != undefined) { base.insertChar(c); data.push(c); base.cursor.advance(); }
        continue;
      }
      if (c != undefined) { base.insertChar(c); data.push(c); }
      base.cursor.advance();
    }

    const End = base.cursor.newSpan();
    return new Token({ kind: { category: BitStringKind }, token: [...base.token], location: { start: Start, end: End }, extra: { prefix: String.fromCharCode(prefix), data, mode: isHexMode ? "hex" : "bit" } });
  },
  exportable: [BitStringKind],
});
