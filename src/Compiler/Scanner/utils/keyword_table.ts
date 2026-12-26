/**
 * Keyword table.
 *
 * @remarks
 * Replaces the huge Lua-generated trie/table with a small array + maps.
 * `KeywordToInt` and `IntToKeyword` provide key-to-value and value-to-key lookup.
 */

export const Keywords = [
  "alignas",
  "alignof",
  "and",
  "and_eq",
  "auto",
  "automatic",
  "bitand",
  "bitor",
  "bitxor",
  "bool",
  "boolean",
  "break",
  "case",
  "catch",
  "char",
  "char_t",
  "char8_t",
  "char16_t",
  "char32_t",
  "class",
  "dataclass",
  "compl",
  "concept",
  "const",
  "const_cast",
  "continue",
  "co_await",
  "co_yield",
  "co_return",
  "decltype",
  "default",
  "delete",
  "do",
  "double",
  "dynamic_cast",
  "else",
  "enum",
  "explicit",
  "export",
  "extern",
  "false",
  "float",
  "for",
  "friend",
  "if",
  "in",
  "inline",
  "import",
  "int",
  "integer",
  "int8_t",
  "int16_t",
  "int32_t",
  "int48_t",
  "int64_t",
  "long",
  "mutable",
  "namespace",
  "new",
  "noexcept",
  "not",
  "not_eq",
  "null",
  "nullptr",
  "operator",
  "or",
  "or_eq",
  "private",
  "protected",
  "public",
  "reinterpret_cast",
  "return",
  "short",
  "signed",
  "sizeof",
  "static",
  "static_assert",
  "static_cast",
  "str",
  "string",
  "struct",
  "switch",
  "template",
  "this",
  "throw",
  "true",
  "try",
  "typedef",
  "typeid",
  "typename",
  "union",
  "unsigned",
  "using",
  "virtual",
  "void",
  "volatile",
  "wchar_t",
  "while",
  "xor",
  "xor_eq",
] as const;

export type KeywordName = (typeof Keywords)[number];

/** Keyword name -> numeric id (1-based, stable with the list order). */
export const KeywordToInt: Record<string, number> = Object.fromEntries(
  Keywords.map((k, i) => [k, i + 1]),
);

/** Numeric id -> keyword name. */
export const IntToKeyword: Record<number, string> = Object.fromEntries(
  Keywords.map((k, i) => [i + 1, k]),
);

/**
 * Checks if a byte sequence is a keyword.
 *
 * @param bytes - Identifier bytes.
 * @returns `[true, id]` when keyword, otherwise `[false, null]`.
 */
export function isKeywordBytes(bytes: number[]): [boolean, number | null] {
  const word = String.fromCharCode(...bytes);
  const id = KeywordToInt[word];
  if (typeof id === "number") return [true, id];
  return [false, null];
}
