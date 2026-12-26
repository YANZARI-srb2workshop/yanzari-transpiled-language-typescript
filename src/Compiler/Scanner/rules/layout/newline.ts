import type { Scanner } from "../..";
import { TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";

/**
 * Newline rule.
 *
 * Emits a NewLine token when the cursor is at EOL and advances to next line.
 */
export const NewlineRule = new Rule({
  enter(base: Scanner): boolean {
    return base.cursor.isEOL();
  },
  loop(base: Scanner): Token | boolean | null {
    const pos = base.cursor.newSpan();
    base.cursor.advance(); // move to next line
    return new Token({
      kind: { category: TokenKinds.NewLine },
      location: { start: pos, end: pos },
    });
  },
  exportable: [TokenKinds.NewLine],
});
