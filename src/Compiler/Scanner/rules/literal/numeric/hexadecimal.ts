import type { Scanner } from "../../..";
import { TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

const HexKind = TokenKinds.Hexadecimal;

function isHexDigit(b: number | undefined): boolean {
  if (b == undefined) return false;
  return (b >= 48 && b <= 57) || (b >= 65 && b <= 70) || (b >= 97 && b <= 102);
}
function isDigit(b: number | undefined): boolean { return b != undefined && b >= 48 && b <= 57; }

export const HexadecimalRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    const n2 = base.cursor.getCharacter(0, 2);
    return c === 48 && (n === 88 || n === 120) && isHexDigit(n2);
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar(); base.cursor.advance(); // 0
    base.insertChar(); base.cursor.advance(); // x/X
    const digits: byte[] = [];
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      const c = base.cursor.getCurrentCharacter();
      const n = base.cursor.getNextCharacter();
      if (!isHexDigit(c)) {
        if (c === 95 && isHexDigit(n)) { base.insertChar(); base.cursor.advance(); continue; }
        if (c === 95) {
          const p = base.cursor.newSpan();
          base.warnings.emit({ text: "Malformed Hexadecimal.", location: { start: p, end: p } });
          base.insertChar(); base.cursor.advance(); continue;
        }
        break;
      }
      base.insertChar(c);
      digits.push(c as byte);
      base.cursor.advance();
    }
    const End = base.cursor.newSpan();
    return new Token({ kind: { category: HexKind }, token: [...base.token], location: { start: Start, end: End }, extra: { base: 16, digits } });
  },
  exportable: [HexKind],
});
