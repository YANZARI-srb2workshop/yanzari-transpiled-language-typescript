import * as z from "zod";
import { $byte, type byte, type everything, type primitives } from "../aliases";
import { SourceCode } from "../SourceCode/init";
import { ErrorBucket } from "./utils/handling/errors";
import { Cursor } from "./utils/scanning/cursor";
import { Token } from "./utils/token";
import { ThrowError } from "../ZodUtils";
import type { TokenKinds } from "./utils/enum";
import type { TokenFlags } from "typescript/unstable/ast";
import { Rule } from "./utils/scanning/rules";

const MAX_OUTPUT_POS = 256
const BYTE_MAX_VALUE = 255
const $SourceCode = z.instanceof(SourceCode)
const $Number = z.number()
const $Token = z.instanceof(Token)

// Seriously?
//
// TypeScript is easier to work with because of its asynchronous functions.
// That’s why I’m not a fan of Lua coroutines.
export type ScannerRuleProducing = {
    token: Token,
    ended: false
}
export type ScannerRuleProduced = {
    output: Token[][]|null,
    number_of_tokens: number,
    number_of_unknown_characters: number
    ended: true
}

function runRule(
    base: Scanner,
    rule: Rule,
    callback: (options: {
        base: Scanner,
        token?: Token|boolean|null
    }) => null
): boolean {
    let entered: boolean
    let token: Token|boolean|null

    [entered,token] = rule.run(base)
    if (entered==true) {
        if (token!=true
		&& token!=false
		&& token!=null) {
        }
        callback({base: base,token: token})
        base.token = []
        return true
    }
    return false
}
// I think people might want to use my scanner as a foundation
// for building an AI tokenizer,
// or perhaps even a different language.
export class Scanner {
    private source: SourceCode
    public cursor: Cursor
    public tokens: Token[][] = [[]]
    public token: byte[] = []
    private current_output_pos: number = 1
    public states: (string|Map<primitives,primitives>)[] = []
    public extra: everything = {}
    public errors: ErrorBucket = new ErrorBucket([],"SyntaxError")
    public warnings: ErrorBucket = new ErrorBucket([],"SyntaxWarning")

    public rules: Rule[] = []

    constructor(
        source: SourceCode
    ) {
        let SafeResult = $SourceCode.safeParse(source)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        this.source = source
        this.cursor = new Cursor(this.source)
    }

    insertChar(char?: byte): null {
        if (char==undefined) {
            char = this.cursor.getCurrentCharacter()
        }
        let SafeResult = $byte.safeParse(char)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        if (char==undefined) {
            return null
        }
        this.token.push(char)
        return null
    }

    removeInsertedChar() {
        this.token.pop()
    }

    getInsertedChar(offset: number|null) {
        // Typing Check
        if (offset!=null) {
            //assert(type(offset)=='number','offset must be a number')
        }
        //////
        if (offset == null) {
            return this.token
        }
        return this.token[offset]
    }

    emitToken(token: Token): void {
        // Type Checking
        let SafeResult = $Token.safeParse(token)
        if (SafeResult.success==false) {////////
        /**/ThrowError(SafeResult)//////////////
        }///////////////////////////////////////

        // Add Token to the self.tokens buffer
        this.tokens[this.current_output_pos]?.push(token)
    }

    public async* runRules(): AsyncGenerator<ScannerRuleProducing,ScannerRuleProduced,void> {
        if (this.rules.length<=0) {
            return {
                output: null,
                number_of_tokens: 0,
                number_of_unknown_characters: 0,
                ended: true
            }
        }
        let number_of_tokens = 0
        let number_of_unknown_characters = 0

        while (!this.cursor.isEOF()) {
            let ruleMatched = false
            for (const rule of this.rules) {
                const [entered, token] = rule.run(this)
                if (entered) {
                    ruleMatched = true
                    if (token != null && token !== true && token !== false) {
                        let SafeResult = $Token.safeParse(token)
                        if (SafeResult.success === false) {
                            ThrowError(SafeResult)
                        }
                        number_of_tokens += 1
                        this.emitToken(token)
                        yield { token, ended: false }
                    }
                    break
                }
            }
            if (!ruleMatched) {
                number_of_unknown_characters += 1
                this.cursor.advance()
            }
        }

        return {
            output: this.tokens,
            number_of_tokens,
            number_of_unknown_characters,
            ended: true
        }
    }
}