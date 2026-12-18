import type { Scanner } from "../..";
import { TokenKinds } from "../../utils/enum";
import { Rule } from "../../utils/scanning/rules";
import { Token } from "../../utils/token";

let enter = function(base: Scanner): boolean {
        return true
}
let loop = function(base: Scanner): Token {
    const Position = base.cursor.newSpan()
    return new Token({
        kind: {
            category: TokenKinds.StartOfFile
        },
        location: {
            start: Position,
            end: Position
        }
    })
}

const ModuleRule = new Rule({
    enter: enter,
    loop: loop,
    exportable: [
        TokenKinds.StartOfFile
    ]
})
export {
    ModuleRule as StartRule
}