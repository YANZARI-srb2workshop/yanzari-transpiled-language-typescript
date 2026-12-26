import type { Scanner } from "../../..";
import { TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

const TemplateKind = TokenKinds.Template;
const Backtick = 96;
const Dollar = 36;
const LBrace = 123;
const RBrace = 125;
const Slash = 92;

/**
 * Template string rule (TypeScript-like reference).
 *
 * @remarks
 * Supports backtick templates. Handles escapes and `${ ... }` blocks by consuming
 * nested braces so the template doesn't end early. (Full expression tokenization
 * inside interpolation is not performed here.)
 */
export const TemplateStringRule = new Rule({
  enter(base: Scanner): boolean {
    return base.cursor.matchAChar(Backtick);
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    base.insertChar(); base.cursor.advance(); // `
    const text: byte[] = [];
    let closed = false;

    while (true) {
      if (base.cursor.isEOF()) break;
      if (base.cursor.isEOL()) { text.push(10 as byte); base.cursor.advance(); continue; }
      const c = base.cursor.getCurrentCharacter();
      if (c === Slash) {
        base.insertChar(c); base.cursor.advance();
        const n = base.cursor.getCurrentCharacter();
        if (n != undefined) { base.insertChar(n); text.push(n); base.cursor.advance(); }
        continue;
      }
      if (c === Dollar && base.cursor.getNextCharacter() === LBrace) {
        // consume ${ ... } with simple brace nesting
        base.insertChar(c); text.push(c as byte); base.cursor.advance(); // $
        base.insertChar(LBrace); text.push(LBrace as byte); base.cursor.advance(); // {
        let depth = 1;
        while (depth > 0 && !base.cursor.isEOF()) {
          if (base.cursor.isEOL()) { text.push(10 as byte); base.cursor.advance(); continue; }
          const cc = base.cursor.getCurrentCharacter();
          if (cc == undefined) { base.cursor.advance(); continue; }
          base.insertChar(cc); text.push(cc);
          base.cursor.advance();
          if (cc === LBrace) depth++;
          else if (cc === RBrace) depth--;
          else if (cc === Slash) {
            const nn = base.cursor.getCurrentCharacter();
            if (nn != undefined) { base.insertChar(nn); text.push(nn); base.cursor.advance(); }
          }
        }
        continue;
      }
      if (c === Backtick) {
        base.insertChar(c); base.cursor.advance(); closed = true; break;
      }
      if (c != undefined) { base.insertChar(c); text.push(c); }
      base.cursor.advance();
    }

    const End = base.cursor.newSpan();
    if (!closed) {
      base.errors.emit({ text: "Unterminated template string.", location: { start: Start, end: End } });
    }

    return new Token({
      kind: { category: TemplateKind },
      token: [...base.token],
      location: { start: Start, end: End },
      extra: { text },
    });
  },
  exportable: [TemplateKind],
});
