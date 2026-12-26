import type { Scanner } from "../../..";
import { TokenKinds } from "../../../utils/enum";
import { Rule } from "../../../utils/scanning/rules";
import { Token } from "../../../utils/token";
import type { byte } from "../../../../aliases";

const IntegerKind = TokenKinds.Integer;
const FloatKind = TokenKinds.Float;
const ExponentKind = TokenKinds.Exponent;

function isDigit(b: number | undefined): boolean { return b != undefined && b >= 48 && b <= 57; }

function consumeDigits(base: Scanner, out?: byte[]): void {
  while (true) {
    if (base.cursor.isEOF() || base.cursor.isEOL()) break;
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    if (!isDigit(c)) {
      if (c === 95 && isDigit(n)) { base.insertChar(); base.cursor.advance(); continue; } // underscore separator
      if (c === 95) {
        const p = base.cursor.newSpan();
        base.warnings.emit({ text: "Malformed Number.", location: { start: p, end: p } });
        base.insertChar(); base.cursor.advance();
        continue;
      }
      break;
    }
    base.insertChar(c);
    out?.push(c as byte);
    base.cursor.advance();
  }
}

/**
 * Numeric rule: integer / float / exponent.
 *
 * @remarks
 * Combined rule (pragmatic) covering integers, floats and exponents.
 * - Integer: `123`, `1_000`
 * - Float: `1.2`, `.2`, `1.`
 * - Exponent: `1e2`, `1.2e-3`, `1E+10`
 */
export const NumberRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    const n = base.cursor.getNextCharacter();
    if (isDigit(c)) return true;
    if (c === 46 && isDigit(n)) return true; // .2
    return false;
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();
    const integerPart: byte[] = [];
    const decimalPart: byte[] = [];
    const exponentPart: byte[] = [];
    let isFloat = false;
    let isExponent = false;

    // leading dot float: .123
    if (base.cursor.matchAChar(46)) {
      isFloat = true;
      base.insertChar(); base.cursor.advance(); // '.'
      consumeDigits(base, decimalPart);
    } else {
      consumeDigits(base, integerPart);

      // float part
      if (!base.cursor.isEOF() && !base.cursor.isEOL() && base.cursor.matchAChar(46) && isDigit(base.cursor.getNextCharacter())) {
        isFloat = true;
        base.insertChar(); base.cursor.advance(); // '.'
        consumeDigits(base, decimalPart);
      } else if (!base.cursor.isEOF() && !base.cursor.isEOL() && base.cursor.matchAChar(46) && !isDigit(base.cursor.getNextCharacter())) {
        // allow trailing dot like 1. (float) only when followed by non-digit non-ident? keep simple: treat as float
        // but avoid consuming '..' operator. If next is '.', don't consume.
        if (base.cursor.getNextCharacter() !== 46) {
          isFloat = true;
          base.insertChar(); base.cursor.advance();
        }
      }
    }

    // exponent part
    if (!base.cursor.isEOF() && !base.cursor.isEOL()) {
      const c = base.cursor.getCurrentCharacter();
      if (c === 69 || c === 101) { // E e
        const n = base.cursor.getNextCharacter();
        const n2 = base.cursor.getCharacter(0, 2);
        const hasSign = n === 43 || n === 45; // + -
        const digitAfter = hasSign ? isDigit(n2) : isDigit(n);
        if (digitAfter) {
          isExponent = true;
          base.insertChar(c); base.cursor.advance(); // e/E
          if (hasSign) { const s = base.cursor.getCurrentCharacter(); if (s!=undefined){ base.insertChar(s); exponentPart.push(s as byte);} base.cursor.advance(); }
          consumeDigits(base, exponentPart);
        }
      }
    }

    const End = base.cursor.newSpan();
    const category = isExponent ? ExponentKind : isFloat ? FloatKind : IntegerKind;
    return new Token({
      kind: { category },
      token: [...base.token],
      location: { start: Start, end: End },
      extra: {
        base: 10,
        details: { integer: integerPart, decimal: decimalPart, exponent: exponentPart },
      },
    });
  },
  exportable: [IntegerKind, FloatKind, ExponentKind],
});
