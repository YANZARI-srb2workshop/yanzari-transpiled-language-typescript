import * as z from "zod";
import { SourceCode } from "../SourceCode/init";
import { Token } from "../Scanner/utils/token";
import { ThrowError } from "../ZodUtils";
import { Rule } from "./utils/rules";
import { CommentSize, TokenKinds } from "../Scanner/utils/enum";
import type { Node } from "./utils/enum";

const $Tokens = z.array(z.array(z.instanceof(Token)));
const $SourceCode = z.instanceof(SourceCode);
const $Offset = z.number().int();
const $Node = z.unknown().refine((v) => v !== undefined, { message: "Node cannot be undefined." });

type RuleRunResult = { entered: boolean; node: any | boolean | null };

/**
 * Handles token parsing.
 *
 * It transforms scanner tokens into a Concrete Syntax Tree (CST).
 *
 * @remarks
 * The parser reads tokens produced by the {@link Scanner} and advances through
 * them using a numeric position. Rules decide when a CST node is produced.
 * Trivia tokens (comments/indentation/newlines) are not grammar input; they can
 * be consumed and emitted as trivia nodes.
 *
 * @see {@link Scanner}
 * @see {@link Token}
 * @see {@link Rule}
 */
export class Parser {
  /** Tokens produced by the scanner. */
  public tokens: Token[][];
  /** The source code that originated the tokens. */
  public sourceCode: SourceCode;
  /** Current position in the token stream. */
  public position: number;
  /** The CST node buffer/output. */
  public cst: unknown[][];
  /** Parser rules. String keys for special rules, numeric keys for normal rules. */
  public rules: Map<any, Rule>;

  public line: number

  public token_buffer_position: number

  /**
   * Creates a new Parser.
   *
   * @param tokens - Scanner token output (`Token[][]`).
   * @param sourceCode - Source code that originated the tokens.
   * @throws If inputs do not match the expected schema.
   */
  constructor(tokens: Token[][], sourceCode: SourceCode) {
    const SafeTokens = $Tokens.safeParse(tokens);
    if (SafeTokens.success == false) {
      ThrowError(SafeTokens);
    }
    const SafeSource = $SourceCode.safeParse(sourceCode);
    if (SafeSource.success == false) {
      ThrowError(SafeSource);
    }

    this.tokens = tokens;
    this.sourceCode = sourceCode;
    this.position = 0;
    this.token_buffer_position = 0;
    this.cst = [[]];
    this.line = 0;
    this.rules = new Map()
  }

  public next() {
    const current_buffer = this.tokens[this.token_buffer_position]
    if (typeof current_buffer=="undefined") {
      return undefined
    }
    return current_buffer[this.position+1]
  }

  public current() {
    const current_buffer = this.tokens[this.token_buffer_position]
    if (typeof current_buffer=="undefined") {
      return undefined
    }
    return current_buffer[this.position]
  }

  public previous() {
    const current_buffer = this.tokens[this.token_buffer_position]
    if (typeof current_buffer=="undefined") {
      return undefined
    }
    return current_buffer[this.position-1]
  }

  public advance(limit: number = 1) {
    z.number().int().positive().min(1).parse(limit)

    this.position += limit
  }

  public back(limit: number = 1) {
    z.number().int().positive().min(1).parse(limit)

    this.position -= limit
  }

  public peek(distance: number = 1) {
    z.number().int().parse(distance)

    const current_buffer = this.tokens[this.token_buffer_position]
    if (typeof current_buffer=="undefined") {
      return undefined
    }
    return current_buffer[this.position + distance]
  }

  public bump() {
    const current_buffer = this.tokens[this.token_buffer_position]
    if (typeof current_buffer=="undefined") {
      return undefined
    }
    return current_buffer[this.position++]
  }

  public nextBuffer() {
    this.token_buffer_position++
  }

  public previousBuffer() {
    this.token_buffer_position--
  }

  public nextLine() {
    this.line++
  }

  public previousLine() {
    this.line--
  }

  public emitNode(node: Node): boolean {
    const CSTLine = this.cst[this.line]
    if (typeof CSTLine=="undefined") return false
    CSTLine.push(node)
    return true
  }
}
