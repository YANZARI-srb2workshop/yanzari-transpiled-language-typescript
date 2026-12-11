import * as z from "zod";
import { $byte, type byte } from "../aliases";
import { SourceCode } from "../SourceCode/init";
import { ErrorBucket } from "./utils/handling/errors";
import { Cursor } from "./utils/scanning/cursor";
import { Token } from "./utils/token";
import { ThrowError } from "../ZodUtils";

const MAX_OUTPUT_POS = 256
const BYTE_MAX_VALUE = 255
const $SourceCode = z.instanceof(SourceCode)
const $Number = z.number()
const $OptionalNumber = z.optional($Number)

type table = Map<any,any>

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
export class Scanner {
    private source: SourceCode
    public cursor: Cursor
    protected tokens: Token[][] = [[]]
    private token: byte[] = []
    private current_output_pos: number = 1
    private states: (string|table)[] = []
    private extra: any|undefined = {}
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