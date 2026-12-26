import type { Scanner } from "../..";
import { TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";

const WildCardKind = TokenKinds.WildCard;

/**
 * Wildcard rule (`?`).
 *
 * @remarks
 * Based on the Lua wildcard rule (Java-style wildcard token reference).
 */
export const WildcardRule = new Rule({
  enter(base: Scanner): boolean {
    return base.cursor.matchAChar(63); // ?
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar();
    base.cursor.advance();
    const End = base.cursor.newSpan();
    return new Token({
      kind: { category: WildCardKind },
      token: [...base.token],
      location: { start: Start, end: End },
    });
  },
  exportable: [WildCardKind],
});
