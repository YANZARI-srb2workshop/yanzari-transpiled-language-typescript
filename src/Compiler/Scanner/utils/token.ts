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

/**
 * Zod schema helper for a token category (a {@link TokenKinds} value).
 *
 * @typeParam Key - Token kind category.
 * @internal
 */
const $GenericToken = <Key extends TokenKinds = TokenKinds>(): z.ZodCustom<
  Key,
  Key
> =>
  z.custom<Key>((Key) => {
    const values = Object.values(TokenKinds);
    return values.includes(Key as any);
  });

/**
 * Zod schema for a token kind object.
 *
 * @typeParam Category - Token kind category.
 * @see {@link TokenKind}
 */
const $TokenKind = <Category extends TokenKinds>() =>
  z.object({
    category: $GenericToken<Category>(),
    keyword: z.optional(z.number()), // Keywords Soon
    miscellaneous: z.optional(z.enum(MiscellaneousTokenKinds)),
    operator: z.optional(z.enum(OperatorsTokenKinds)),
    size: z.optional(z.enum(CommentSize)),
    direction: z.optional(z.enum(TokenDirection)),
  });

/**
 * Describes the kind of a token.
 *
 * @typeParam Category - Token category.
 *
 * @property category - Token category.
 * @property keyword - Keyword category (for keyword tokens).
 * @property miscellaneous - Miscellaneous token category.
 * @property operator - Operator token category.
 * @property size - Comment size (used only for comment tokens).
 * @property direction - Token direction (used for parentheses/braces/brackets).
 */
type TokenKind<Category extends TokenKinds = TokenKinds> = z.infer<
  ReturnType<typeof $TokenKind<Category>>
>;

/**
 * Zod schema for a scanner token.
 *
 * @typeParam Category - Token kind category.
 * @see {@link Token}
 */
const $Token = <Category extends TokenKinds = TokenKinds>() =>
  z.object({
    kind: $TokenKind<Category>(),
    token: z.optional(z.array($byte)),
    location: z.object({
      start: z.instanceof(Span),
      end: z.instanceof(Span),
    }),
    extra: z.optional(z.any()),
  });

/**
 * Token constructor options / token shape.
 *
 * @typeParam Category - Token category.
 */
type TokenType<Category extends TokenKinds = TokenKinds> = z.infer<
  ReturnType<typeof $Token<Category>>
>;

/**
 * Represents a scanner token.
 *
 * @typeParam Category - Token category ({@link TokenKinds}).
 *
 * @remarks
 * Based on the Lua scanner token structure. A token stores its kind, optional
 * byte content, source location span, and optional extra metadata.
 *
 * @see {@link TokenKind}
 * @see {@link Span}
 */
export class Token<Category extends TokenKinds = TokenKinds> {
  /** The token kind (category and optional sub-kind info). */
  protected kind;
  /** The token content as a byte array. */
  protected token;
  /** The token location (start/end spans). */
  protected location;
  /** Extra content for cases requiring additional information. */
  public extra;

  /**
   * Creates a new token.
   *
   * @param options - Token options (kind, optional bytes, location, optional extra).
   * @throws If `options` does not match the token schema.
   */
  constructor(options: TokenType<Category>) {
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
