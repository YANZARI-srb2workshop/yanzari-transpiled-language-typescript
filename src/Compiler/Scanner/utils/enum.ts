// Enums are actually quite easy.

/**
 * Kinds of tokens produced by the scanner.
 *
 * @remarks
 * Based on the Lua scanner enums (`TokenKinds`).
 */
export const TokenKinds = {
  StartOfFile: 0,
  String: 1,
  Template: 2,
  Integer: 3,
  Float: 4,
  Exponent: 5,
  Hexadecimal: 6,
  Binary: 7,
  Octal: 8,
  Identifier: 9,
  BitString: 10,
  Keyword: 11,
  Operator: 12,
  Indent: 13,
  Dedent: 14,
  NewLine: 15,
  Comment: 16,
  Directive: 17,
  Property: 18,
  Documentation: 19,
  Miscellanious: 20,
  WildCard: 21,
  EndOfFile: 22,
  Diagnostic: 23
} as const

/**
 * Comment sizes.
 *
 * @see {@link TokenKinds.Comment}
 */
export const CommentSize = {
  Short: 0,
  Long: 1
} as const

/**
 * Miscellaneous token sub-kinds (extra token categories).
 *
 * @see {@link TokenKinds.Miscellanious}
 */
export const MiscellaneousTokenKinds = {
  Parentesis: 0,
  CurlyBracket: 1,
  SquareBracket: 2,
  Semicolon: 3
} as const

/**
 * Operator token sub-kinds.
 *
 * @remarks
 * Names with spaces are accessed with bracket notation (e.g. `OperatorsTokenKinds["Plus Plus"]`).
 *
 * @see {@link TokenKinds.Operator}
 */
export const OperatorsTokenKinds = {
  Plus: 0,
  "Plus Plus": 1,
  Minus: 2,
  "Minus Minus": 3,
  "Minus GreaterThan": 4,
  "Minus GreaterThan Asterisk": 5,
  Asterisk: 6,
  Slash: 7,
  Percent: 8,
  "Asterisk Asterisk": 9,
  Colon: 10,
  "Colon Colon": 11,
  Comma: 12,
  Dot: 13,
  "Dot Dot Dot": 14,
  VerticalLine: 15,
  Ampersand: 16,
  Circumflex: 17,
  "VerticalLine VerticalLine": 18,
  "Ampersand Ampersand": 19,
  "Circumflex Circumflex": 20,
  LessThan: 21,
  GreaterThan: 22,
  "LessThan LessThan": 23,
  "LessThan LessThan Equals": 24,
  "GreaterThan GreaterThan": 25,
  "GreaterThan GreaterThan Equals": 26,
  "LessThan Equals": 27,
  "GreaterThan Equals": 28,
  "LessThan Equals GreaterThan": 29,
  "Equals Equals": 30,
  Equals: 31,
  "Plus Equals": 32,
  "Minus Equals": 33,
  "Asterisk Equals": 34,
  "Slash Equals": 35,
  "Percent Equals": 36,
  "Asterisk Asterisk Equals": 37,
  "VerticalLine Equals": 38,
  "Ampersand Equals": 39,
  "Circumflex Equals": 40,
  Exclamation: 41,
  "Exclamation Equals": 42,
  Tilde: 43,
  Custom: 44
} as const

/**
 * Direction of tokens that have sides (e.g. left/right parenthesis, brackets, braces).
 */
export const TokenDirection = {
  Left: 0,
  Right: 1
} as const

// Union types derived from the const objects, for use as type annotations.
export type TokenKind = typeof TokenKinds[keyof typeof TokenKinds]
export type CommentSizeKind = typeof CommentSize[keyof typeof CommentSize]
export type MiscellaneousTokenKind = typeof MiscellaneousTokenKinds[keyof typeof MiscellaneousTokenKinds]
export type OperatorTokenKind = typeof OperatorsTokenKinds[keyof typeof OperatorsTokenKinds]
export type TokenDirectionKind = typeof TokenDirection[keyof typeof TokenDirection]
