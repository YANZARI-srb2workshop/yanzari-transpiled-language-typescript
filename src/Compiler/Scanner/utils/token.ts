import * as z from "zod";
import { Span } from "../../Shared/span";
import { ThrowError } from "../../ZodUtils";
import { $byte } from "../../aliases";
import {
  CommentSize,
  MiscellaneousTokenKinds,
  OperatorsTokenKinds,
  TokenDirection,
  TokenKinds,
} from "./enum";
import type {
  CommentSizeKind,
  MiscellaneousTokenKind,
  OperatorTokenKind,
  TokenDirectionKind,
  TokenKind as TokenKindValue,
} from "./enum";

/**
 * Zod schema for a token kind object.
 *
 * @see {@link TokenKind}
 */
const $TokenKind = () =>
  z.object({
    category: z.enum(TokenKinds),
    keyword: z.optional(z.number()), // Keywords Soon
    miscellaneous: z.optional(z.enum(MiscellaneousTokenKinds)),
    operator: z.optional(z.enum(OperatorsTokenKinds)),
    size: z.optional(z.enum(CommentSize)),
    direction: z.optional(z.enum(TokenDirection)),
  });

/**
 * Describes the kind of a token.
 */
type TokenKind = z.infer<ReturnType<typeof $TokenKind>>;

/**
 * Zod schema for a scanner token.
 *
 * @see {@link Token}
 */
const $Token = () =>
  z.object({
    kind: $TokenKind(),
    token: z.optional(z.array($byte)),
    location: z.object({
      start: z.instanceof(Span),
      end: z.instanceof(Span),
    }),
    extra: z.optional(z.any()),
  });

/**
 * Token constructor options / token shape.
 */
type TokenType = z.infer<ReturnType<typeof $Token>>;

/**
 * Represents a scanner token.
 *
 * @typeParam _Category - Token category (kept for compatibility).
 *
 * @remarks
 * Based on the Lua scanner token structure. A token stores its kind, optional
 * byte content, source location span, and optional extra metadata.
 *
 * @see {@link TokenKind}
 * @see {@link Span}
 */
export class Token<_Category extends TokenKindValue = TokenKindValue> {
  /** The token kind (category and optional sub-kind info). */
  protected kind;
  /** The token content as a byte array. */
  protected token;
  /** The token location (start/end spans). */
  protected location;
  /** Extra content for cases requiring additional information. */
  public extra;

  /** Returns the token kind. */
  public getKind() {
    return this.kind;
  }

  /** Returns the token bytes. */
  public getToken() {
    return this.token;
  }

  /** Returns the token location. */
  public getLocation() {
    return this.location;
  }

  /**
   * Creates a new token.
   *
   * @param options - Token options (kind, optional bytes, location, optional extra).
   * @throws If `options` does not match the token schema.
   */
  constructor(options: TokenType) {
    // Zod is a huge help;
    // I don’t even miss Lua’s asserts.
    let SafeResult = $Token().safeParse(options);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    this.kind = options.kind;
    this.token = options.token;
    this.location = options.location;
    this.extra = options.extra;
  }
}
