import type { Scanner } from "../..";
import { MiscellaneousTokenKinds, TokenDirection, TokenKinds } from "../../utils/enum";
import type { MiscellaneousTokenKind } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";

type ParenState = { category: MiscellaneousTokenKind; isRight: boolean };

/**
 * Parenthesis/bracket/brace rule.
 *
 * @remarks
 * Based on the Lua rule. Handles `()`, `[]`, `{}` as Miscellaneous tokens with direction.
 */
export const ParentesisRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const anyBase = base as any;
    if (!anyBase._parenState) anyBase._parenState = null;
    if (c === 40 || c === 41) { anyBase._parenState = { category: MiscellaneousTokenKinds.Parentesis, isRight: c === 41 } as ParenState; return true; }
    if (c === 91 || c === 93) { anyBase._parenState = { category: MiscellaneousTokenKinds.SquareBracket, isRight: c === 93 } as ParenState; return true; }
    if (c === 123 || c === 125) { anyBase._parenState = { category: MiscellaneousTokenKinds.CurlyBracket, isRight: c === 125 } as ParenState; return true; }
    return false;
  },
  loop(base: Scanner): Token | boolean | null {
    const anyBase = base as any;
    const state = anyBase._parenState as ParenState | null;
    anyBase._parenState = null;
    const Start = base.cursor.newSpan();
    base.insertChar();
    base.cursor.advance();
    const End = base.cursor.newSpan();
    return new Token({
      kind: {
        category: TokenKinds.Miscellanious,
        miscellaneous: state?.category ?? MiscellaneousTokenKinds.Parentesis,
        direction: state?.isRight ? TokenDirection.Right : TokenDirection.Left,
      },
      token: [...base.token],
      location: { start: Start, end: End },
    });
  },
  exportable: [MiscellaneousTokenKinds.Parentesis, MiscellaneousTokenKinds.CurlyBracket, MiscellaneousTokenKinds.SquareBracket],
});
