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
    'Plus',
    'Plus Plus',
    'Minus',
    'Minus Minus',
    'Minus GreaterThan',
    'Minus GreaterThan Asterisk',
    // more soon
}