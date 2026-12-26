import type { Scanner } from "../../..";
import { TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

const OctalKind = TokenKinds.Octal;
function isOct(b: number | undefined): boolean { return b != undefined && b >= 48 && b <= 55; }

export const OctalRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    const n2 = base.cursor.getCharacter(0, 2);
    return c === 48 && (n === 79 || n === 111) && (isOct(n2) || n2 === 95); // 0o / 0O
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar(); base.cursor.advance(); // 0
    base.insertChar(); base.cursor.advance(); // o/O
    const digits: byte[] = [];
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      const c = base.cursor.getCurrentCharacter();
      const n = base.cursor.getNextCharacter();
      if (!isOct(c)) {
        if (c === 95 && isOct(n)) { base.insertChar(); base.cursor.advance(); continue; }
        if (c === 95) { const p = base.cursor.newSpan(); base.warnings.emit({ text: "Malformed Octal.", location: { start: p, end: p } }); base.insertChar(); base.cursor.advance(); continue; }
        break;
      }
      base.insertChar(c); digits.push(c as byte); base.cursor.advance();
    }
    const End = base.cursor.newSpan();
    return new Token({ kind: { category: OctalKind }, token: [...base.token], location: { start: Start, end: End }, extra: { base: 8, digits } });
  },
  exportable: [OctalKind],
});
