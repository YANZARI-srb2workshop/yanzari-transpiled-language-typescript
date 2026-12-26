import type { Scanner } from "../../..";
import { CommentSize, TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

function startComment(c?: number, n?: number) { return c === 47 && n === 42; } // /*
function endComment(c?: number, n?: number) { return c === 42 && n === 47; }   // */

export const LongCommentRule = new Rule({
  enter(base: Scanner): boolean {
    return startComment(base.cursor.getCurrentCharacter(), base.cursor.getNextCharacter());
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    // consume /*
    base.insertChar(); base.cursor.advance();
    base.insertChar(); base.cursor.advance();

    const words: byte[][][] = [[]];
    while (true) {
      if (base.cursor.isEOF()) break;
      if (endComment(base.cursor.getCurrentCharacter(), base.cursor.getNextCharacter())) break;
      if (base.cursor.isEOL()) { words.push([]); base.cursor.advance(); continue; }
      if (base.cursor.matchAChar(32)) { base.insertChar(); base.cursor.advance(); continue; }
      const line = words[words.length - 1]!;
      const word: byte[] = [];
      line.push(word);
      while (true) {
        if (base.cursor.isEOF() || base.cursor.isEOL()) break;
        if (endComment(base.cursor.getCurrentCharacter(), base.cursor.getNextCharacter())) break;
        if (base.cursor.matchAChar(32)) break;
        const c = base.cursor.getCurrentCharacter();
        if (c != undefined) word.push(c);
        base.insertChar();
        base.cursor.advance();
      }
    }

    // consume */ if present
    if (endComment(base.cursor.getCurrentCharacter(), base.cursor.getNextCharacter())) {
      base.insertChar(); base.cursor.advance();
      base.insertChar(); base.cursor.advance();
    } else {
      base.errors.emit({ text: "Unfinished Long Comment.", location: { start: Start, end: base.cursor.newSpan() } });
    }

    const End = base.cursor.newSpan();
    return new Token({
      kind: { category: TokenKinds.Comment, size: CommentSize.Long },
      token: [...base.token],
      location: { start: Start, end: End },
      extra: { words },
    });
  },
  exportable: [TokenKinds.Comment, CommentSize.Long],
});
