import type { Scanner } from "../../..";
import { CommentSize, TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

const StringKind = TokenKinds.String;
const Short = CommentSize.Short;
const Slash = 92; // \
const DoubleQuote = 34; // "
const SingleQuote = 39; // '

/**
 * Escape sequence mapping for short strings.
 *
 * @remarks
 * Based on the Lua short-string rule. Numeric escapes (`\ddd`) are handled separately.
 */
export const ShortStringEscapeSequences: Record<number, number> = {
  [Slash]: Slash, // Backslash
  [DoubleQuote]: DoubleQuote, // Double Quote
  [SingleQuote]: SingleQuote, // Single Quote
  [63]: 63, // Question Mark
  [97]: 0x07, // \a Audible Bell
  [98]: 0x08, // \b Backspace
  [102]: 0x0c, // \f Form Feed
  [110]: 0x0a, // \n Line Feed
  [114]: 0x0d, // \r Carriage return
  [116]: 0x09, // \t Horizontal tab
  [118]: 0x0b, // \v Vertical tab
};
const Escape_sequences = ShortStringEscapeSequences;

function isDigitByte(b: number | undefined): boolean {
  return b != undefined && b >= 48 && b <= 57;
}

export const ShortStringRule = new Rule({
  enter(base: Scanner): boolean {
    return base.cursor.matchAChar(DoubleQuote) || base.cursor.matchAChar(SingleQuote);
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    const symbol = base.cursor.getCurrentCharacter() as byte;
    base.insertChar();
    base.cursor.advance();

    const text: byte[] = [];
    let closed = false;

    while (true) {
      if (base.cursor.isEOF()) break;
      if (base.cursor.isEOL()) break;

      const curchar = base.cursor.getCurrentCharacter();
      if (curchar === Slash) {
        const nextchar = base.cursor.getNextCharacter();
        if (isDigitByte(nextchar)) {
          // Numeric escape: \ddd (up to 3 digits), based on Lua intent.
          base.insertChar(); // backslash
          base.cursor.advance();
          let numStr = "";
          for (let i = 0; i < 3; i++) {
            const d = base.cursor.getCurrentCharacter();
            if (!isDigitByte(d)) break;
            numStr += String.fromCharCode(d as number);
            base.insertChar(d);
            base.cursor.advance();
          }
          const value = Math.min(255, parseInt(numStr, 10));
          text.push(value as byte);
        } else if (nextchar != undefined && Escape_sequences[nextchar] != undefined) {
          base.insertChar(); // backslash
          base.cursor.advance();
          base.insertChar(nextchar);
          text.push(Escape_sequences[nextchar] as byte);
          base.cursor.advance();
        } else {
          const Position = base.cursor.newSpan();
          base.errors.emit({
            text: "Invalid Escape Sequence.",
            location: {
              start: Position,
              end: Position,
            },
          });
          // consume backslash; keep scanning (Lua behavior)
          base.insertChar();
          base.cursor.advance();
          if (nextchar != undefined) {
            base.insertChar(nextchar);
            text.push(nextchar);
            base.cursor.advance();
          }
        }
      } else if (curchar === symbol) {
        base.insertChar();
        base.cursor.advance();
        closed = true;
        break;
      } else {
        base.insertChar(curchar);
        if (curchar != undefined) text.push(curchar);
        base.cursor.advance();
      }
    }

    const End = base.cursor.newSpan();
    if (!closed) {
      base.errors.emit({
        text: "Unterminated string literal.",
        location: {
          start: Start,
          end: End,
        },
      });
    }

    return new Token({
      kind: {
        category: StringKind,
        size: Short,
      },
      location: {
        start: Start,
        end: End,
      },
      token: [...base.token],
      extra: {
        text,
      },
    });
  },
  exportable: [{ Escape_sequences: ShortStringEscapeSequences, Slash, DoubleQuote, SingleQuote }],
});
