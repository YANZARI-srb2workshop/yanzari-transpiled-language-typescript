import * as z from "zod";
import { $byte, type byte, type everything, type primitives } from "../aliases.ts";
import { SourceCode } from "../SourceCode/init.ts";
import { ErrorBucket } from "./utils/handling/errors.ts";
import { Cursor } from "./utils/scanning/cursor.ts";
import { Token } from "./utils/token.ts";
import { ThrowError } from "../ZodUtils/index.ts";
import { Rule } from "./utils/scanning/rules.ts";
import { assert } from "../Shared/assert.ts";

const $SourceCode = z.instanceof(SourceCode);
const $Token = z.instanceof(Token);

/**
 * Value yielded by the scanner while it has not finished producing tokens.
 *
 * @see {@link Scanner.runRules}
 */
export type ScannerRuleProducing = {
  /** The token produced by the scanner in this step. */
  token: Token;
  /** Whether the scanner has finished producing tokens. Always `false` here. */
  ended: false;
};

/**
 * Final value returned by the scanner when it finishes producing tokens.
 *
 * @see {@link Scanner.runRules}
 */
export type ScannerRuleProduced = {
  /** The final output, with the tokens produced by the scanner. */
  output: Token[][] | null;
  /** Number of tokens produced by the scanner. */
  number_of_tokens: number;
  /** Number of unknown characters found by the scanner. */
  number_of_unknown_characters: number;
  /** Whether the scanner has finished producing tokens. Always `true` here. */
  ended: true;
};

type RuleRunResult = { entered: boolean; token: Token | boolean | null };

/**
 * Handles text tokenization.
 *
 * It transforms the text into tokens so that the parser can convert them into a
 * Concrete Syntax Tree.
 *
 * @remarks
 * The scanner reads from a {@link SourceCode} and advances using a {@link Cursor}.
 * Rules decide when a token is produced. Produced tokens are emitted into
 * {@link Scanner.tokens} and may also be yielded asynchronously by {@link Scanner.runRules}.
 *
 * @see {@link SourceCode}
 * @see {@link Cursor}
 * @see {@link Token}
 * @see {@link Rule}
 */
export class Scanner {
  /** The source code that the scanner reads. */
  private source: SourceCode;
  /** The scanner cursor used to inspect/advance through the source. */
  public cursor: Cursor;
  /** A buffer containing all the stored tokens, grouped by output buffer position. */
  public tokens: Token[][] = [[]];
  /** The content of the current token being built; it contains multiple bytes. */
  public token: byte[] = [];
  /** The current output buffer position (0-based in TS). */
  private current_output_pos: number = 0;
  /** The scanner states; they can be used to store state information. */
  public states: (string | Map<primitives, primitives>)[] = [];
  /** Expandable content in the Scanner. */
  public extra: everything = {};
  /** A bucket that stores all the errors issued. */
  public errors: ErrorBucket = new ErrorBucket([], "SyntaxError");
  /** A bucket that stores all the warnings issued. */
  public warnings: ErrorBucket = new ErrorBucket([], "SyntaxWarning");
  /**
   * The scanner rules.
   *
   * String keys are used for special rules (`StartOfFile`, `EndOfFile`, `Unknown`).
   * Numeric keys are used for normal tokenization rules.
   */
  public rules: Map<any, any>;

  /**
   * Creates a new Scanner.
   *
   * @param source - The source code for the scanner to read.
   * @throws If `source` is not a {@link SourceCode} instance.
   */
  constructor(source: SourceCode) {
    const SafeResult = $SourceCode.safeParse(source);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    this.source = source;
    this.cursor = new Cursor(this.source);
    this.rules = require("./rules/index").Rules;
  }

  /**
   * Inserts a character into the {@link Scanner.token} buffer.
   *
   * If `char` is not provided, inserts the character at the scanner's current cursor position.
   *
   * @param char - The character (byte) to insert.
   * @returns `null`.
   * @throws If `char` is provided/derived and is not a valid byte.
   */
  insertChar(char?: byte): null {
    if (char == undefined) {
      char = this.cursor.getCurrentCharacter();
    }
    const SafeResult = $byte.safeParse(char);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    if (char == undefined) return null;
    this.token.push(char);
    return null;
  }

  /** Removes the most recently inserted character from the {@link Scanner.token} buffer. */
  removeInsertedChar() {
    this.token.pop();
  }

  /**
   * Gets a character inserted into the {@link Scanner.token} buffer.
   *
   * If `offset` is not provided, returns the whole current token buffer.
   */
  getInsertedChar(offset: number | null) {
    if (offset == null) return this.token;
    return this.token[offset];
  }

  /**
   * Emits a token and places it in the {@link Scanner.tokens} buffer.
   *
   * @param token - Token to emit.
   * @throws If `token` is not a {@link Token} instance.
   */
  emitToken(token: Token): void {
    const SafeResult = $Token.safeParse(token);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    this.tokens[this.current_output_pos]?.push(token);
  }

  /**
   * Gets a token already present in the output.
   *
   * If `offset` is not provided, returns all inserted tokens for the current output buffer.
   */
  public getInsertedToken(offset: number | null): Token | Token[] | undefined {
    if (offset != null) {
      assert(typeof offset == "number", "offset must be a number");
    }
    if (offset == null) return this.tokens[this.current_output_pos];
    const line = this.tokens[this.current_output_pos];
    if (line == undefined) return undefined;
    return line[offset];
  }

  /** Executes a rule and returns its normalized result. */
  private runRule(rule: Rule): RuleRunResult {
    const [entered, token] = rule.run(this);
    if (entered && token != null && typeof token !== "boolean") {
      const safe = $Token.safeParse(token);
      if (safe.success == false) ThrowError(safe);
    }
    return { entered, token };
  }

  /** Emits/yields a produced token if the rule returned a Token. */
  private *acceptToken(token: Token | boolean | null): Generator<ScannerRuleProducing, boolean, void> {
    if (token != null && typeof token !== "boolean") {
      yield { token, ended: false };
      this.emitToken(token);
      this.token = [];
      return true;
    }
    // rule matched but produced no token (or returned boolean)
    this.token = [];
    return token == null ? false : false;
  }

  /** Runs a normal rule (numeric key) and yields emitted token if any. */
  private *runNormalRule(rule: Rule): Generator<ScannerRuleProducing, boolean, void> {
    const { entered, token } = this.runRule(rule);
    if (!entered) return false;
    const produced = yield* this.acceptToken(token);
    // entered=true means the rule consumed/matched; even if no token yielded, it passed.
    return entered || produced;
  }

  /** Runs StartOfFile rule. */
  private *runStartRule(): Generator<ScannerRuleProducing, void, void> {
    const rule = this.rules.get("StartOfFile") as Rule | undefined;
    if (!rule) return;
    const { entered, token } = this.runRule(rule);
    if (entered) yield* this.acceptToken(token);
  }

  /** Runs EndOfFile rule. */
  private *runEndRule(): Generator<ScannerRuleProducing, void, void> {
    const rule = this.rules.get("EndOfFile") as Rule | undefined;
    if (!rule) return;
    const { entered, token } = this.runRule(rule);
    if (entered) yield* this.acceptToken(token);
  }

  /** Runs Unknown rule. Returns whether scanning should stop. */
  private runUnknownRule(): boolean {
    const rule = this.rules.get("Unknown") as Rule | undefined;
    if (!rule) return true; // no unknown handler => stop
    const { entered, token } = this.runRule(rule);
    assert(entered === true, "The result of the 'unknown' function must be a true.");
    this.token = [];
    // Lua semantics: true/nil => stop scanner; false => continue
    if (token === true || token == null) return true;
    if (token === false) return false;
    return true;
  }

  /** Iterates normal (numeric-keyed) rules once. */
  private *runNormalRulesOnce(): Generator<ScannerRuleProducing, boolean, void> {
    for (const [name, rule] of this.rules.entries()) {
      if (typeof name === "string") continue;
      const { entered, token } = this.runRule(rule as Rule);
      if (!entered) continue;
      yield* this.acceptToken(token);
      return true;
    }
    return false;
  }

  /**
   * Runs scanner rules and produces tokens asynchronously.
   *
   * You must call the returned async function and then iterate its async generator.
   * The generator yields token production steps while scanning has not finished,
   * and returns the final scan result when done.
   *
   * @returns An async function that creates the async generator used to scan the text.
   *
   * @example
   * ```ts
   * const scanner = new Scanner(sourceCode);
   * const make = await scanner.runRules();
   * const gen = await make();
   * let step = await gen.next();
   * while (!step.done) {
   *   console.log(step.value.token); // { token, ended: false }
   *   step = await gen.next();
   * }
   * console.log(step.value); // { output, number_of_tokens, number_of_unknown_characters, ended: true }
   * ```
   */
  public async runRules() {
    const scanner = this;
    return async function* inner(): AsyncGenerator<ScannerRuleProducing, ScannerRuleProduced, void> {
      let number_of_unknown_characters = 0;

      if (scanner.rules.size <= 0) {
        return { output: null, number_of_tokens: 0, number_of_unknown_characters: 0, ended: true };
      }

      // Start
      yield* scanner.runStartRule();

      // Main loop
      while (true) {
        if (scanner.cursor.isEOF()) {
          yield* scanner.runEndRule();
          break;
        }

        const passed = yield* scanner.runNormalRulesOnce();
        if (passed) continue;

        // No normal rule matched
        if (scanner.rules.get("Unknown") != undefined) {
          number_of_unknown_characters += 1;
          const shouldStop = scanner.runUnknownRule();
          if (shouldStop) {
            // still emit EndOfFile if we're at EOF after unknown consumed something
            if (scanner.cursor.isEOF()) {
              yield* scanner.runEndRule();
            }
            break;
          }
          continue;
        }

        // No unknown rule: stop
        break;
      }

      const number_of_tokens = (scanner.tokens[scanner.current_output_pos] ?? []).length;
      return {
        output: scanner.tokens,
        number_of_tokens,
        number_of_unknown_characters,
        ended: true,
      };
    };
  }
}
