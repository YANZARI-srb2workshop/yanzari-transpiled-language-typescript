import type { Scanner } from "../../..";
import { CommentSize, TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";
import { ShortStringRule } from "./short";

const StringKind = TokenKinds.String;
const Long = CommentSize.Long;

const exported = (ShortStringRule.exportable?.[0] ?? {}) as {
  Escape_sequences: Record<number, number>;
  Slash: number;
  DoubleQuote: number;
  SingleQuote: number;
};

const Escape_sequences = exported.Escape_sequences;
const Slash = exported.Slash;
const DoubleQuote = 34;
const SingleQuote = 39;

function isDigitByte(b: number | undefined): boolean {
  return b != undefined && b >= 48 && b <= 57;
}

/**
 * Checks if there are 3 quotation marks at the current cursor position.
 *
 * @param scanner - Scanner instance.
 * @param symbol - Optional quote symbol to match (`"` or `'`).
 * @returns `true` when three matching quotes are found.
 */
function startQuotes(scanner: Scanner, symbol?: number): boolean {
  const curChar = scanner.cursor.getCurrentCharacter();
  const nextChar = scanner.cursor.getNextCharacter();
  const nextestChar = scanner.cursor.getCharacter(0, 2);

  if (symbol != undefined) {
    return curChar === symbol && nextChar === symbol && nextestChar === symbol;
  }

  if (curChar === DoubleQuote && nextChar === DoubleQuote && nextestChar === DoubleQuote) return true;
  if (curChar === SingleQuote && nextChar === SingleQuote && nextestChar === SingleQuote) return true;
  return false;
}

export const LongStringRule = new Rule({
  enter(base: Scanner): boolean {
    return startQuotes(base);
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    const symbol = base.cursor.getCurrentCharacter() as byte;

    // consume opening """
    base.insertChar();
    base.cursor.advance();
    base.insertChar();
    base.cursor.advance();
    base.insertChar();
    base.cursor.advance();

    const text: byte[][] = [[]];
    let closed = false;

    while (true) {
      if (base.cursor.isEOF()) {
        base.errors.emit({
          text: "Unfinished Long String.",
          location: {
            start: Start,
            end: base.cursor.newSpan(),
          },
        });
        break;
      }
      if (base.cursor.isEOL()) {
        // Keep line structure in extra.text. Newline byte is not inserted as token content.
        text.push([]);
        base.cursor.advance();
        continue;
      }

      const line = text[text.length - 1]!;
      const curchar = base.cursor.getCurrentCharacter();

      if (curchar === Slash) {
        const nextchar = base.cursor.getNextCharacter();
        if (isDigitByte(nextchar)) {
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
          line.push(value as byte);
        } else if (nextchar != undefined && Escape_sequences[nextchar] != undefined) {
          base.insertChar(); // backslash
          base.cursor.advance();
          base.insertChar(nextchar);
          line.push(Escape_sequences[nextchar] as byte);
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
          base.insertChar();
          base.cursor.advance();
          if (nextchar != undefined && !base.cursor.isEOF() && !base.cursor.isEOL()) {
            // keep behavior safe: consume next char too if present
            const n2 = base.cursor.getCurrentCharacter();
            if (n2 != undefined) {
              base.insertChar(n2);
              line.push(n2);
              base.cursor.advance();
            }
          }
        }
      } else if (startQuotes(base, symbol)) {
        base.insertChar();
        base.cursor.advance();
        base.insertChar();
        base.cursor.advance();
        base.insertChar();
        base.cursor.advance();
        closed = true;
        break;
      } else {
        base.insertChar(curchar);
        if (curchar != undefined) line.push(curchar);
        base.cursor.advance();
      }
    }

    const End = base.cursor.newSpan();
    if (!closed && !base.errors.bucket.some((e) => e.text === "Unfinished Long String.")) {
      base.errors.emit({
        text: "Unfinished Long String.",
        location: { start: Start, end: End },
      });
    }

    return new Token({
      kind: {
        category: StringKind,
        size: Long,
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
  exportable: [],
});
