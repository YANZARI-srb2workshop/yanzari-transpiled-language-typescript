import type { Scanner } from "..";
import { OperatorsTokenKinds, TokenKinds } from "../utils/enum";
import type { OperatorTokenKind } from "../utils/enum";
import { Rule } from "../utils/scanning/rules";
import { Token } from "../utils/token";
import type { byte } from "../../aliases";

// The operator value in the Enum related to token types
const Operator = TokenKinds.Operator;

type OperatorKind = OperatorTokenKind;

class OperatorNode {
  value: OperatorKind | null;
  children: Record<number, OperatorKind> | undefined;
  constructor(value: OperatorKind | null, children?: Record<number, OperatorKind>) {
    this.value = value;
    this.children = children;
  }
}

type SetEntry = OperatorKind | OperatorNode;
type SetLevel1 = Record<number, SetEntry>;

// List of Operators
const ListOfOperators: {
  Single: Record<number, OperatorKind>;
  More: Record<number, true>;
  Set: Record<number, Record<number, SetEntry> | undefined>;
} = {
  // Single Character.
  Single: {
    [43]: OperatorsTokenKinds.Plus, // +
    [45]: OperatorsTokenKinds.Minus, // -
    [42]: OperatorsTokenKinds.Asterisk, // *
    [47]: OperatorsTokenKinds.Slash, // /
    [37]: OperatorsTokenKinds.Percent, // %
    [46]: OperatorsTokenKinds.Dot, // .
    [44]: OperatorsTokenKinds.Comma, // ,
    [33]: OperatorsTokenKinds.Exclamation, // !
    [58]: OperatorsTokenKinds.Colon, // :
    [62]: OperatorsTokenKinds.GreaterThan, // >
    [60]: OperatorsTokenKinds.LessThan, // <
    [61]: OperatorsTokenKinds.Equals, // =
    [94]: OperatorsTokenKinds.Circumflex, // ^
    [124]: OperatorsTokenKinds.VerticalLine, // |
    [38]: OperatorsTokenKinds.Ampersand, // &
    [126]: OperatorsTokenKinds.Tilde, // ~
  },
  // Two or More Characters.
  More: {
    [43]: true, // +
    [45]: true, // -
    [42]: true, // *
    [58]: true, // :
    [94]: true, // ^
    [124]: true, // |
    [38]: true, // &
    [62]: true, // >
    [60]: true, // <
    [61]: true, // =
    [46]: true, // .
  },
  // A set of two or more characters that form valid operators.
  Set: {
    [46]: { // .
      [46]: new OperatorNode(null, { // ..
        [46]: OperatorsTokenKinds["Dot Dot Dot"], // ...
      }),
    },
    [43]: { // +
      [43]: OperatorsTokenKinds["Plus Plus"], // ++
      [61]: OperatorsTokenKinds["Plus Equals"], // +=
    },
    [45]: { // -
      [45]: OperatorsTokenKinds["Minus Minus"], // --
      [62]: new OperatorNode(OperatorsTokenKinds["Minus GreaterThan"], { // ->
        [42]: OperatorsTokenKinds["Minus GreaterThan Asterisk"], // ->*
      }),
      [61]: OperatorsTokenKinds["Minus Equals"], // -=
    },
    [47]: { // /
      [61]: OperatorsTokenKinds["Slash Equals"], // /=
    },
    [42]: { // *
      [42]: new OperatorNode(OperatorsTokenKinds["Asterisk Asterisk"], { // **
        [61]: OperatorsTokenKinds["Asterisk Asterisk Equals"], // **=
      }),
      [61]: OperatorsTokenKinds["Asterisk Equals"], // *=
    },
    [58]: { // :
      [58]: OperatorsTokenKinds["Colon Colon"], // ::
    },
    [124]: { // |
      [124]: OperatorsTokenKinds["VerticalLine VerticalLine"], // ||
      [61]: OperatorsTokenKinds["VerticalLine Equals"], // |=
    },
    [38]: { // &
      [38]: OperatorsTokenKinds["Ampersand Ampersand"], // &&
      [61]: OperatorsTokenKinds["Ampersand Equals"], // &=
    },
    [60]: { // <
      [61]: new OperatorNode(OperatorsTokenKinds["LessThan Equals"], { // <=
        [62]: OperatorsTokenKinds["LessThan Equals GreaterThan"], // <=>
      }),
      [60]: new OperatorNode(OperatorsTokenKinds["LessThan LessThan"], { // <<
        [61]: OperatorsTokenKinds["LessThan LessThan Equals"], // <<=
      }),
    },
    [61]: { // =
      [61]: OperatorsTokenKinds["Equals Equals"], // ==
    },
    [62]: { // >
      [61]: OperatorsTokenKinds["GreaterThan Equals"], // >=
      [62]: new OperatorNode(OperatorsTokenKinds["GreaterThan GreaterThan"], { // >>
        [61]: OperatorsTokenKinds["GreaterThan GreaterThan Equals"], // >>=
      }),
    },
    [33]: { // !
      [61]: OperatorsTokenKinds["Exclamation Equals"], // !=
    },
  },
};

const CustomOperator = OperatorsTokenKinds["Custom"];

const enter = function (base: Scanner): boolean {
  const ch = base.cursor.getCurrentCharacter();
  if (ch != undefined && ListOfOperators.Single[ch] != undefined) {
    return true;
  }
  return false;
};

const loop = function (base: Scanner): Token | boolean | null {
  const Start = base.cursor.newSpan();
  base.insertChar(base.cursor.getCurrentCharacter());
  base.cursor.advance();

  while (true) {
    if (base.cursor.isEOF()) break;
    if (base.cursor.isEOL()) break;
    const ch = base.cursor.getCurrentCharacter();
    if (ch == undefined) break;
    if (ListOfOperators.More[ch] == undefined) break;
    if (base.token.length >= 64) break;
    base.insertChar(ch);
    base.cursor.advance();
  }

  const End = base.cursor.newSpan();
  const tok = base.token as byte[];

  if (tok.length === 1) {
    const singleChar = ListOfOperators.Single[tok[0] as number];
    if (typeof singleChar === "number") {
      return new Token({
        kind: {
          category: Operator,
          operator: singleChar,
        },
        token: [...tok],
        location: {
          start: Start,
          end: End,
        },
      });
    }
  } else if (tok.length <= 3) {
    const firstCharInSet = ListOfOperators.Set[tok[0] as number];
    if (firstCharInSet != undefined) {
      const secondCharInSet = firstCharInSet[tok[1] as number] as SetEntry | undefined;
      if (typeof secondCharInSet === "number") {
        if (tok.length >= 3) {
          return new Token({
            kind: {
              category: Operator,
              operator: CustomOperator,
            },
            token: [...tok],
            location: {
              start: Start,
              end: End,
            },
          });
        }
        return new Token({
          kind: {
            category: Operator,
            operator: secondCharInSet,
          },
          token: [...tok],
          location: {
            start: Start,
            end: End,
          },
        });
      } else if (secondCharInSet instanceof OperatorNode) {
        if (secondCharInSet.value == null && tok.length === 2) {
          const singleChar = ListOfOperators.Single[tok[0] as number]!;
          base.emitToken(
            new Token({
              kind: {
                category: Operator,
                operator: singleChar,
              },
              token: [tok[0] as byte],
              location: {
                start: Start,
                end: Start,
              },
            }),
          );
          return new Token({
            kind: {
              category: Operator,
              operator: singleChar,
            },
            token: [tok[1] as byte],
            location: {
              start: End,
              end: End,
            },
          });
        }
        if (tok.length === 2) {
          return new Token({
            kind: {
              category: Operator,
              operator: secondCharInSet.value as OperatorKind,
            },
            token: [...tok],
            location: {
              start: Start,
              end: End,
            },
          });
        }
        if (secondCharInSet.children != undefined) {
          const thirdCharInSet = secondCharInSet.children[tok[2] as number];
          if (typeof thirdCharInSet === "number") {
            return new Token({
              kind: {
                category: Operator,
                operator: thirdCharInSet,
              },
              token: [...tok],
              location: {
                start: Start,
                end: End,
              },
            });
          } else {
            return new Token({
              kind: {
                category: Operator,
                operator: CustomOperator,
              },
              token: [...tok],
              location: {
                start: Start,
                end: End,
              },
            });
          }
        }
      }
    }
  }

  return new Token({
    kind: {
      category: Operator,
      operator: CustomOperator,
    },
    token: [...tok],
    location: {
      start: Start,
      end: End,
    },
  });
};

export const OperatorRule = new Rule({
  enter,
  loop,
  exportable: [Operator, ListOfOperators],
});
