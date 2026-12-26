import type { Scanner } from "../..";
import { MiscellaneousTokenKinds, TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";

export const SemicolonRule = new Rule({
  enter(base: Scanner): boolean {
    return base.cursor.matchAChar(59); // ;
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar();
    base.cursor.advance();
    const End = base.cursor.newSpan();
    return new Token({
      kind: { category: TokenKinds.Miscellanious, miscellaneous: MiscellaneousTokenKinds.Semicolon },
      token: [...base.token],
      location: { start: Start, end: End },
    });
  },
  exportable: [MiscellaneousTokenKinds.Semicolon],
});
