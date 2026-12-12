// Enums are actually quite easy.

export enum TokenKinds {
    'StartOfFile',
    'String',
    'Template',
    'Integer',
    'Float',
    'Exponent',
    'Hexadecimal',
    'Binary',
    'Octal',
    'Identifier',
    'BitString',
    'Keyword',
    'Operator',
    'Indent',
    'Dedent',
    'NewLine',
    'Comment',
    'Directive',
    'Property',
    'Documentation',
    'Miscellanious',
    'WildCard',
    'EndOfFile'
}

export enum CommentSize {
    'Short',
    'Long'
}

export enum MiscellaneousTokenKinds {
    'Parentesis',
	'CurlyBracket',
	'SquareBracket',
	'Semicolon'
}

export enum OperatorsTokenKinds {
    'Plus', // +
	'Plus Plus', // ++
	'Minus', // -
	'Minus Minus', // --
	'Minus GreaterThan', // ->
	'Minus GreaterThan Asterisk', // ->*
	'Asterisk', // *
	'Slash', // /
	'Percent', // %
	'Asterisk Asterisk', // **
	'Colon', // :
	'Colon Colon', // ::
	'Comma', // ,
	'Dot', // .
	'Dot Dot Dot', // ...
	'VerticalLine', // |
	'Ampersand', // &
	'Circumflex', // ^
	'VerticalLine VerticalLine', // ||
	'Ampersand Ampersand', // &&
	'Circumflex Circumflex', // ^^
	'LessThan', // <
	'GreaterThan', // >
	'LessThan LessThan', // <<
	'LessThan LessThan Equals', // <<=
	'GreaterThan GreaterThan', // >>
	'GreaterThan GreaterThan Equals', // >>=
	'LessThan Equals', // <=
	'GreaterThan Equals', // >=
	'LessThan Equals GreaterThan', // <=>
	'Equals Equals', // ==
	'Equals', // =
	'Plus Equals', // +=
	'Minus Equals', // -=
	'Asterisk Equals', // *=
	'Slash Equals', // /=
	'Percent Equals', // %=
	'Asterisk Asterisk Equals', // **=
	'VerticalLine Equals', // |=
	'Ampersand Equals', // &=
	'Circumflex Equals', // ^=
	'Exclamation', // !
	'Exclamation Equals', // !=
	'Tilde', // ~
	'Custom'
}

export enum TokenDirection {
	'Left',
	'Right'
}