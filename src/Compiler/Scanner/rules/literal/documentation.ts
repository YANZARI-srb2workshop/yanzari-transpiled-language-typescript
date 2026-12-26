import type { Scanner } from "../..";
import { TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";
import type { byte } from "../../../aliases";

const DocumentationKind = TokenKinds.Documentation;

/**
 * Documentation rule (`//@ ...`).
 *
 * @remarks
 * Consumes a documentation comment line. Emits a Documentation token with raw words.
 * When malformed, emits a Diagnostic token payload via extra.
 */
export const DocumentationRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    const n2 = base.cursor.getCharacter(0, 2);
    return c === 47 && n === 47 && n2 === 64; // //@
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    // consume '//@'
    base.insertChar(); base.cursor.advance();
    base.insertChar(); base.cursor.advance();
    base.insertChar(); base.cursor.advance();

    const words: byte[][] = [];
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      if (base.cursor.matchAChar(32)) {
        base.insertChar();
        base.cursor.advance();
      } else {
        const word: byte[] = [];
        words.push(word);
        const c = base.cursor.getCurrentCharacter();
        if (c != undefined) word.push(c);
        base.insertChar();
        base.cursor.advance();
        while (true) {
          if (base.cursor.isEOF() || base.cursor.isEOL()) break;
          if (base.cursor.matchAChar(32)) break;
          const c2 = base.cursor.getCurrentCharacter();
          if (c2 != undefined) word.push(c2);
          base.insertChar();
          base.cursor.advance();
        }
      }
    }

    const End = base.cursor.newSpan();
    return new Token({
      kind: { category: DocumentationKind },
      token: [...base.token],
      location: { start: Start, end: End },
      extra: { words },
    });
  },
  exportable: [DocumentationKind],
});
