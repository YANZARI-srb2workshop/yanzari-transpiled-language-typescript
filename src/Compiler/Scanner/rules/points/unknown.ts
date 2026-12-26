import type { Scanner } from "../..";
import { TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";

let enter = function (base: Scanner): boolean {
  return true;
};
let loop = function (base: Scanner): boolean {
  var Position = base.cursor.newSpan();
  base.errors.emit({
    text: "Unknown character.",
    location: {
      start: Position,
      ["end"]: Position,
    },
  });
  base.cursor.advance();
  base.emitToken(
    new Token({
      kind: {
        category: TokenKinds.Diagnostic,
      },
      location: {
        start: Position,
        end: Position,
      },
      extra: {
        type: "SyntaxError",
        text: "Unknown character.",
      },
    }),
  );
  return false;
};

const ModuleRule = new Rule({
  enter: enter,
  loop: loop,
});
export { ModuleRule as UnknownRule };
