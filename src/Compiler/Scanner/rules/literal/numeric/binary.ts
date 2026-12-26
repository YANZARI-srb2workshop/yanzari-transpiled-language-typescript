import type { Scanner } from "../../..";
import { TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

const BinaryKind = TokenKinds.Binary;
function isBin(b: number | undefined): boolean { return b === 48 || b === 49; }

export const BinaryRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    const n2 = base.cursor.getCharacter(0, 2);
    return c === 48 && (n === 66 || n === 98) && (isBin(n2) || n2 === 95);
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar(); base.cursor.advance(); // 0
    base.insertChar(); base.cursor.advance(); // b/B
    const digits: byte[] = [];
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      const c = base.cursor.getCurrentCharacter();
      const n = base.cursor.getNextCharacter();
      if (!isBin(c)) {
        if (c === 95 && isBin(n)) { base.insertChar(); base.cursor.advance(); continue; }
        if (c === 95) { const p = base.cursor.newSpan(); base.warnings.emit({ text: "Malformed Binary.", location: { start: p, end: p } }); base.insertChar(); base.cursor.advance(); continue; }
        break;
      }
      base.insertChar(c); digits.push(c as byte); base.cursor.advance();
    }
    const End = base.cursor.newSpan();
    return new Token({ kind: { category: BinaryKind }, token: [...base.token], location: { start: Start, end: End }, extra: { base: 2, digits } });
  },
  exportable: [BinaryKind],
});
