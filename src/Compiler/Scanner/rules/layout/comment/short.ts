import type { Scanner } from "../../..";
import { CommentSize, TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

export const ShortCommentRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    const n2 = base.cursor.getCharacter(0, 2);
    // // but not //@ (documentation). (//! //$ reserved if added later)
    return c === 47 && n === 47 && n2 !== 64;
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar(); base.cursor.advance(); // /
    base.insertChar(); base.cursor.advance(); // /

    const words: byte[][] = [];
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      if (base.cursor.matchAChar(32)) { base.insertChar(); base.cursor.advance(); continue; }
      const word: byte[] = [];
      words.push(word);
      while (true) {
        if (base.cursor.isEOF() || base.cursor.isEOL()) break;
        if (base.cursor.matchAChar(32)) break;
        const c = base.cursor.getCurrentCharacter();
        if (c != undefined) word.push(c);
        base.insertChar();
        base.cursor.advance();
      }
    }

    const End = base.cursor.newSpan();
    return new Token({
      kind: { category: TokenKinds.Comment, size: CommentSize.Short },
      token: [...base.token],
      location: { start: Start, end: End },
      extra: { words },
    });
  },
  exportable: [TokenKinds.Comment, CommentSize.Short],
});
