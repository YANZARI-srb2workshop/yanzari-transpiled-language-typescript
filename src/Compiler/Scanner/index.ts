import * as z from "zod";
import { $byte, type byte, type everything, type primitives } from "../aliases";
import { SourceCode } from "../SourceCode/init";
import { ErrorBucket } from "./utils/handling/errors";
import { Cursor } from "./utils/scanning/cursor";
import { Token } from "./utils/token";
import { ThrowError } from "../ZodUtils";
import type { TokenKinds } from "./utils/enum";
import type { TokenFlags } from "typescript/unstable/ast";

const MAX_OUTPUT_POS = 256
const BYTE_MAX_VALUE = 255
const $SourceCode = z.instanceof(SourceCode)
const $Number = z.number()

// Seriously?
// 
// TypeScript is easier to work with because of its asynchronous functions.
// That’s why I’m not a fan of Lua coroutines.
export type ScannerRuleProducing = {
    token: Token,
    ended: false
}
export type ScannerRuleProduced = {
    output: Token[][],
    number_of_tokens: number,
    number_of_unknown_characters: number
    ended: true
}

// I think people might want to use my scanner as a foundation
// for building an AI tokenizer,
// or perhaps even a different language.
export class Scanner {
    private source: SourceCode
    public cursor: Cursor
    protected tokens: Token[][] = [[]]
    private token: byte[] = []
    private current_output_pos: number = 1
    private states: (string|Map<primitives,primitives>)[] = []
    private extra: everything = {}
    protected errors: ErrorBucket = new ErrorBucket([],"SyntaxError")
    protected warnings: ErrorBucket = new ErrorBucket([],"SyntaxWarning")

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

    /*
    public async* runRules(): AsyncGenerator<ScannerRuleProducing,ScannerRuleProduced,void> {

    }
    */
}