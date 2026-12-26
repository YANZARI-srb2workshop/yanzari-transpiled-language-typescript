import type { Scanner } from "../..";
import { TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";
import type { byte } from "../../../aliases";
import { isKeywordBytes } from "../../utils/keyword_table";

const IdentifierKind = TokenKinds.Identifier;
const KeywordKind = TokenKinds.Keyword;

/**
 * Decodes one UTF-8 code point from bytes at the current cursor line/column.
 *
 * @returns The decoded code point and byte length, or `null` if unavailable/invalid.
 */
function decodeUtf8AtCursor(base: Scanner): { codePoint: number; length: number } | null {
  const b0 = base.cursor.getCurrentCharacter();
  if (b0 == undefined) return null;

  // ASCII fast path
  if (b0 < 0x80) return { codePoint: b0, length: 1 };

  // Determine UTF-8 sequence length from lead byte
  let length = 0;
  if ((b0 & 0b1110_0000) === 0b1100_0000) length = 2;
  else if ((b0 & 0b1111_0000) === 0b1110_0000) length = 3;
  else if ((b0 & 0b1111_1000) === 0b1111_0000) length = 4;
  else return null; // invalid lead byte

  const bytes: number[] = [b0];
  for (let i = 1; i < length; i++) {
    const bx = base.cursor.getCharacter(0, i);
    if (bx == undefined) return null;
    if ((bx & 0b1100_0000) !== 0b1000_0000) return null;
    bytes.push(bx);
  }

  let codePoint = 0;
  if (length === 2) codePoint = ((bytes[0]! & 0x1f) << 6) | (bytes[1]! & 0x3f);
  else if (length === 3) codePoint = ((bytes[0]! & 0x0f) << 12) | ((bytes[1]! & 0x3f) << 6) | (bytes[2]! & 0x3f);
  else codePoint = ((bytes[0]! & 0x07) << 18) | ((bytes[1]! & 0x3f) << 12) | ((bytes[2]! & 0x3f) << 6) | (bytes[3]! & 0x3f);

  // Reject overlong/surrogate/out-of-range
  const maxByLen = [0, 0x7f, 0x7ff, 0xffff, 0x10ffff];
  const minByLen = [0, 0, 0x80, 0x800, 0x10000];
  if (codePoint < minByLen[length]! || codePoint > maxByLen[length]!) return null;
  if (codePoint >= 0xd800 && codePoint <= 0xdfff) return null;

  return { codePoint, length };
}

function isIdStartCodePoint(cp: number): boolean {
  const ch = String.fromCodePoint(cp);
  // ECMAScript IdentifierStart: Unicode ID_Start, $, _
  if (ch === "_" || ch === "$") return true;
  return /^\p{ID_Start}$/u.test(ch);
}

function isIdContinueCodePoint(cp: number): boolean {
  const ch = String.fromCodePoint(cp);
  // ECMAScript IdentifierPart: ID_Continue, $, ZWNJ, ZWJ
  if (ch === "_" || ch === "$") return true;
  if (cp === 0x200c || cp === 0x200d) return true; // ZWNJ, ZWJ
  return /^\p{ID_Continue}$/u.test(ch);
}

function isAsciiDigitByte(b: number | undefined): boolean {
  return b != undefined && b >= 48 && b <= 57;
}

/**
 * Checks if the current cursor position is a valid identifier start.
 *
 * @remarks
 * Supports ASCII (`A-Z`, `a-z`, `_`, `$`) and Unicode `ID_Start` code points.
 */
function Identifier_Start(scanner: Scanner): boolean {
  const current = scanner.cursor.getCurrentCharacter();
  if (current == undefined) return false;

  if ((current >= 65 && current <= 90) || (current >= 97 && current <= 122) || current === 95 || current === 36) {
    return true;
  }
  if (current < 0x80) return false;

  const decoded = decodeUtf8AtCursor(scanner);
  if (!decoded) return false;
  return isIdStartCodePoint(decoded.codePoint);
}

/**
 * Checks if the current cursor position is a valid identifier continue character.
 *
 * @remarks
 * Supports identifier start chars plus ASCII digits and Unicode `ID_Continue`.
 */
function Identifier_Loop(scanner: Scanner): boolean {
  const current = scanner.cursor.getCurrentCharacter();
  if (current == undefined) return false;
  if (isAsciiDigitByte(current)) return true;
  return Identifier_Start(scanner) || isIdContinueCodePointFromCursor(scanner);
}

function isIdContinueCodePointFromCursor(scanner: Scanner): boolean {
  const decoded = decodeUtf8AtCursor(scanner);
  if (!decoded) return false;
  return isIdContinueCodePoint(decoded.codePoint);
}

/**
 * Checks if a byte sequence is a keyword.
 *
 * @param bytes - Identifier bytes.
 * @returns `[true, id]` when keyword, otherwise `[false, null]`.
 */
function Is_A_Keyword(bytes: byte[]): [boolean, number | null] {
  return isKeywordBytes(bytes as number[]);
}

export const IdentifierRule = new Rule({
  enter(base: Scanner): boolean {
    return Identifier_Start(base);
  },
  loop(base: Scanner): Token | boolean | null {
    const Start = base.cursor.newSpan();

    // consume first char/codepoint
    const first = decodeUtf8AtCursor(base);
    if (!first) {
      const Position = base.cursor.newSpan();
      base.errors.emit({
        text: "Invalid Unicode identifier start.",
        location: { start: Position, end: Position },
      });
      base.cursor.advance();
      return null;
    }
    // insert bytes of the first codepoint
    for (let i = 0; i < first.length; i++) {
      const b = base.cursor.getCurrentCharacter();
      if (b == undefined) break;
      base.insertChar(b);
      base.cursor.advance();
    }

    while (true) {
      if (base.cursor.isEOF()) break;
      if (base.cursor.isEOL()) break;

      const b = base.cursor.getCurrentCharacter();
      if (b == undefined) break;

      if (isAsciiDigitByte(b)) {
        base.insertChar(b);
        base.cursor.advance();
        continue;
      }

      if (b < 0x80) {
        // ASCII continue: letters/_/$ allowed as start class too
        if ((b >= 65 && b <= 90) || (b >= 97 && b <= 122) || b === 95 || b === 36) {
          base.insertChar(b);
          base.cursor.advance();
          continue;
        }
        break;
      }

      const decoded = decodeUtf8AtCursor(base);
      if (!decoded) {
        const Position = base.cursor.newSpan();
        base.errors.emit({
          text: "Invalid Unicode sequence in identifier.",
          location: { start: Position, end: Position },
        });
        break;
      }
      if (!isIdContinueCodePoint(decoded.codePoint)) break;

      for (let i = 0; i < decoded.length; i++) {
        const bb = base.cursor.getCurrentCharacter();
        if (bb == undefined) break;
        base.insertChar(bb);
        base.cursor.advance();
      }
    }

    const End = base.cursor.newSpan();
    const tokenBytes = [...base.token] as byte[];
    const [isKeyword, keywordId] = Is_A_Keyword(tokenBytes);

    if (isKeyword && keywordId != null) {
      return new Token({
        kind: {
          category: KeywordKind,
          keyword: keywordId,
        },
        token: tokenBytes,
        location: { start: Start, end: End },
      });
    }

    return new Token({
      kind: {
        category: IdentifierKind,
      },
      token: tokenBytes,
      location: { start: Start, end: End },
    });
  },
  exportable: [Identifier_Start, Identifier_Loop, IdentifierKind],
});
