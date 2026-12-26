import type { Scanner } from "../..";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";
import { Shared } from "../shared";

const ListOfWhiteSpaces: Record<number, boolean> = {
  [Shared.Space]: true,
  [Shared.Tab]: true,
};

export const SpaceRule = new Rule({
  enter(base: Scanner): boolean {
    const c = base.cursor.getCurrentCharacter();
    return c != undefined && ListOfWhiteSpaces[c] === true;
  },
  loop(base: Scanner): Token | boolean | null {
    while (true) {
      if (base.cursor.isEOF() || base.cursor.isEOL()) break;
      const c = base.cursor.getCurrentCharacter();
      if (c == undefined || ListOfWhiteSpaces[c] !== true) break;
      base.cursor.advance();
    }
    return null;
  },
  exportable: [ListOfWhiteSpaces],
});
