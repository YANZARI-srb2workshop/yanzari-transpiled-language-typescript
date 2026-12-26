// Enums are actually quite easy.

/**
 * Kinds of tokens produced by the scanner.
 *
 * @remarks
 * Based on the Lua scanner enums (`TokenKinds`).
 */
export enum TokenKinds {
  StartOfFile,
  String, // "1"
  Template, // `1`
  Integer, // 1
  Float, // 1.2
  Exponent, // 1e2
  Hexadecimal, // 0xAA 0xBB
  Binary, // 0b00110011
  Octal, // 0o001
  Identifier, // Flower
  BitString, // b"hihi"
  Keyword, // is
  Operator, // +
  Indent,
  Dedent,
  NewLine,
  Comment, // //
  Directive, // //!
  Property, // //$
  Documentation, // //@
  Miscellanious, // Miscellaneous token category.
  WildCard, // ?
  EndOfFile, // EOF
  Diagnostic,
}

/**
 * Comment sizes.
 *
 * @see {@link TokenKinds.Comment}
 */
export enum CommentSize {
  Short, // //
  Long, // /* */
}

/**
 * Miscellaneous token sub-kinds (extra token categories).
 *
 * @see {@link TokenKinds.Miscellanious}
 */
export enum MiscellaneousTokenKinds {
  Parentesis,
  CurlyBracket,
  SquareBracket,
  Semicolon,
}

/**
 * Operator token sub-kinds.
 *
 * @remarks
 * Names with spaces are accessed with bracket notation (e.g. `OperatorsTokenKinds["Plus Plus"]`).
 *
 * @see {@link TokenKinds.Operator}
 */
export enum OperatorsTokenKinds {
  Plus, // +
  "Plus Plus", // ++
  Minus, // -
  "Minus Minus", // --
  "Minus GreaterThan", // ->
  "Minus GreaterThan Asterisk", // ->*
  Asterisk, // *
  Slash, // /
  Percent, // %
  "Asterisk Asterisk", // **
  Colon, // :
  "Colon Colon", // ::
  Comma, // ,
  Dot, // .
  "Dot Dot Dot", // ...
  VerticalLine, // |
  Ampersand, // &
  Circumflex, // ^
  "VerticalLine VerticalLine", // ||
  "Ampersand Ampersand", // &&
  "Circumflex Circumflex", // ^^
  LessThan, // <
  GreaterThan, // >
  "LessThan LessThan", // <<
  "LessThan LessThan Equals", // <<=
  "GreaterThan GreaterThan", // >>
  "GreaterThan GreaterThan Equals", // >>=
  "LessThan Equals", // <=
  "GreaterThan Equals", // >=
  "LessThan Equals GreaterThan", // <=>
  "Equals Equals", // ==
  Equals, // =
  "Plus Equals", // +=
  "Minus Equals", // -=
  "Asterisk Equals", // *=
  "Slash Equals", // /=
  "Percent Equals", // %=
  "Asterisk Asterisk Equals", // **=
  "VerticalLine Equals", // |=
  "Ampersand Equals", // &=
  "Circumflex Equals", // ^=
  Exclamation, // !
  "Exclamation Equals", // !=
  Tilde, // ~
  Custom,
}

/**
 * Direction of tokens that have sides (e.g. left/right parenthesis, brackets, braces).
 */
export enum TokenDirection {
  Left,
  Right,
}
