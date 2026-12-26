import * as z from "zod";
import { SourceCode } from "../../../SourceCode/init";
import { ThrowError } from "../../../ZodUtils";
import { Span } from "../../../Shared/span";
import type { byte } from "../../../aliases";
import { Marker } from "../backtracking/marker";

const BYTE_MAX_VALUE = 255;
const RANGE_MAX_VALUE = 255;
const $SourceCodeInstance = z.instanceof(SourceCode);
const $OptionalNumber = z.optional(z.number());
const $Marker = z.instanceof(Marker);

// I can agree that Microsoft made the right call here by including `const`.
// It fits perfectly for constants or things that don’t need to change.

/**
 * Cursor used by the scanner to read source text and advance through it.
 *
 * @remarks
 * Based on the Lua `ScannerCursor`. It tracks the previous/current/next byte
 * around a source location (`Span`) inside a normalized 2D byte-array source.
 *
 * @see {@link SourceCode}
 * @see {@link Span}
 * @see {@link Marker}
 */
export class Cursor {
  /** Source code that allows the cursor to advance and capture characters. */
  private source: SourceCode;
  /** Previous character that the cursor has already passed. */
  protected previous: byte | undefined;
  /** Current character the cursor is on. */
  protected current: byte | undefined;
  /** Next character the cursor will pass over. */
  protected next: byte | undefined;
  /** Current location of the cursor. */
  protected location: Span = new Span(0, 0);

  /**
   * Creates a new cursor.
   *
   * @param source - Source code to read from.
   * @throws If `source` is not a {@link SourceCode} instance.
   */
  constructor(source: SourceCode) {
    let Result = $SourceCodeInstance.safeParse(source);
    if (Result.success == false) {
      ThrowError(Result);
    }
    this.source = source;
    if (this.source.content.normalized.length >= 1) {
      let Line = this.source.content.normalized[this.location.line];
      if (Line != undefined) {
        this.previous = Line[this.location.column - 1];
        this.current = Line[this.location.column];
        this.next = Line[this.location.column + 1];
      }
    }
  }

  /**
   * Advances the cursor by one or more character steps.
   *
   * @param limit - Number of extra advance iterations (default `0`, meaning one step in this implementation).
   * @returns `null` when already at EOF; otherwise `void`.
   * @throws If `limit` is not a number.
   */
  public advance(limit: number = 0): void | null {
    if (
      this.current == undefined &&
      this.source.content.normalized[this.location.line + 1] == undefined
    ) {
      return null;
    }
    let SafeResult = $OptionalNumber.safeParse(limit);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    for (let _ = 0; _ <= limit; _++) {
      let cur = this.current;
      let jumplines: number = 0;
      if (cur == undefined) {
        let NextLine = this.source.content.normalized[this.location.line + 1];
        if (NextLine == undefined) break;
        jumplines = 1;
      }
      if (jumplines >= 1) {
        this.location = new Span(this.location.line + jumplines, 1);
      } else {
        this.location = new Span(this.location.line, this.location.column + 1);
      }
      let currentLine = this.source.content.normalized[this.location.line];
      if (currentLine != undefined) {
        this.previous = currentLine[this.location.column - 1];
        this.current = currentLine[this.location.column];
        this.next = currentLine[this.location.column + 1];
      }
    }
  }

  /**
   * Performs backtracking to a previously created marker.
   *
   * @param marker - Marker to restore cursor position from.
   * @returns The current character at the restored position before refresh, or `undefined`.
   * @throws If `marker` is not a {@link Marker} instance.
   * @see {@link Cursor.newSpan}
   */
  public backtrack(marker: Marker): byte | undefined {
    let SafeResult = $Marker.safeParse(marker);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    this.location = new Span(marker.line, marker.column);

    let Line = this.source.content.normalized[this.location.line];
    if (Line == undefined) return undefined;
    let old = Line[this.location.column];

    this.previous = Line[this.location.column - 1];
    this.current = Line[this.location.column];
    this.next = Line[this.location.column + 1];
    return old;
  }

  /**
   * Checks whether the cursor is at end-of-line (EOL).
   *
   * @returns `true` when current is undefined but a next line exists.
   */
  public isEOL(): boolean {
    if (
      this.current == null &&
      this.source.content.normalized[this.location.line + 1] != null
    ) {
      return true;
    }
    return false;
  }

  /**
   * Checks whether the cursor is at end-of-file (EOF).
   *
   * @returns `true` when current is undefined and there is no next line.
   */
  public isEOF(): boolean {
    if (
      this.current == null &&
      this.source.content.normalized[this.location.line + 1] == null
    ) {
      return true;
    }
    return false;
  }

  /**
   * Gets the previous character at the cursor's current position.
   */
  public getPreviousCharacter(): Readonly<byte | undefined> {
    return this.previous;
  }

  /**
   * Gets the character at the cursor's current position.
   */
  public getCurrentCharacter(): Readonly<byte | undefined> {
    return this.current;
  }

  /**
   * Gets the next character at the cursor's current position.
   */
  public getNextCharacter(): Readonly<byte | undefined> {
    return this.next;
  }

  /**
   * Gets a character by relative line/column offset from the current cursor location.
   *
   * @param line - Relative line offset (default `0`).
   * @param column - Relative column offset (default `0`).
   * @returns The byte at the requested position, or `undefined` if out of bounds.
   * @throws If `line` or `column` is not a number.
   */
  public getCharacter(line: number = 0, column: number = 0): byte | undefined {
    let SafeResult = $OptionalNumber.safeParse(line);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    SafeResult = $OptionalNumber.safeParse(column);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    let Line = this.source.content.normalized[this.location.line + line];
    if (Line == undefined) {
      return undefined;
    }
    if (line >= 1) {
      if (
        !(this.location.line + line <= this.source.content.normalized.length)
      ) {
        return undefined;
      }
      if (
        !(
          typeof this.source.content.normalized[this.location.line + line] ==
          "object"
        )
      ) {
        return undefined;
      }
      if (!(column + 1 <= Line.length)) {
        return undefined;
      }
    }
    if (!(this.location.line <= this.source.content.normalized.length)) {
      return undefined;
    }
    if (!(this.location.column + column <= Line.length)) {
      return undefined;
    }
    return Line[this.location.column + column];
  }

  /**
   * Checks whether the current character matches a specific byte.
   *
   * @param the_char_to_match - Byte to compare.
   * @returns `true` if current character equals `the_char_to_match`.
   */
  public matchAChar(the_char_to_match: byte): boolean {
    return this.current === the_char_to_match;
  }

  /**
   * Checks whether the current character is inside an inclusive byte range.
   *
   * @param start_range - Range start (inclusive).
   * @param end_range - Range end (inclusive).
   * @returns `true` if current character is within range.
   */
  public matchRangeAChar(start_range: byte, end_range: byte): boolean {
    if (this.current === undefined) return false;
    return this.current >= start_range && this.current <= end_range;
  }

  /**
   * Checks whether the current character is outside an inclusive byte range.
   *
   * @param start_range - Range start (inclusive).
   * @param end_range - Range end (inclusive).
   * @returns `true` if current character is outside range.
   */
  public matchOutOfRangeAChar(start_range: byte, end_range: byte): boolean {
    if (this.current === undefined) return false;
    return this.current < start_range || this.current > end_range;
  }

  /**
   * Creates a span at the current cursor location.
   *
   * @returns A new {@link Span} for the current line/column.
   */
  public newSpan() {
    return new Span(this.location.line, this.location.column);
  }
}
