import * as z from "zod"
import { SourceCode } from "../../../SourceCode/init"
import { ThrowError } from "../../../ZodUtils"
import { Span } from "../../../Shared/span"
import type { byte } from "../../../aliases"
import type { Marker } from "../backtracking/marker"
import { ToDo } from "../../../Errors/TODO"

const BYTE_MAX_VALUE = 255
const RANGE_MAX_VALUE = 255
const $SourceCodeInstance = z.instanceof(SourceCode)
const $OptionalNumber = z.optional(z.number())

export class Cursor {
    source: SourceCode
    previous: byte|undefined
    current: byte|undefined
    next: byte|undefined

    constructor(
        public location: Span = new Span(0,0),

        source: SourceCode
    )  {
        let Result = $SourceCodeInstance.safeParse(source)
        if (Result.success==false) {
            ThrowError(Result)
        }
        this.source = source
        if (this.source.content.normalized.length>=1) {
            let Line = this.source.content.normalized[this.location.line]
            if (Line!=undefined) {
                this.previous = Line[this.location.column-1]
                this.current = Line[this.location.column]
                this.next = Line[this.location.column+1]
            }
        }
    }
    public advance(limit: number|undefined): void|null {
        if (this.current==undefined && this.source.content.normalized[this.location.line+1]==undefined) {
            return null
        }
        let SafeResult = $OptionalNumber.safeParse(limit)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        if (limit==undefined) {
            limit = 1
        }
        for (let _ = 1 ;_ < limit; _++) {
            let cur = this.current
            let jumplines: number = 0
            if (cur==undefined) {
                let NextLine = this.source.content.normalized[this.location.line+1]
                if (NextLine==undefined) break
                jumplines = 1
            }
            if (jumplines>=1) {
                this.location = new Span(this.location.line+jumplines,1)
            } else {
                this.location = new Span(this.location.line,this.location.column+1)
            }
            let currentLine = this.source.content.normalized[this.location.line]
            if (currentLine!=undefined) {
                this.previous = currentLine[this.location.column-1]
                this.current = currentLine[this.location.column]
                this.next = currentLine[this.location.column+1]
            }
        }
    }

    // TODO
    public backtrack(marker: Marker): never {
        throw new ToDo('not implemented yet')
    }
    // TODO
    public isEOL(): never {
        throw new ToDo('not implemented yet')
    }
    // TODO
    public isEOF(): never {
        throw new ToDo('not implemented yet')
    }
    // TODO
    public getCharacter(line: number, column: number): never {
        throw new ToDo('not implemented yet')
    }
    // TODO
    public matchACharacter(the_char_used_for_match: byte|undefined,the_char_to_match: byte): never {
        throw new ToDo('not implemented yet')
    }
    // TODO
    public matchRangeAChar(the_char_used_for_match: byte|undefined,start_range: byte,end_range: byte) {
        throw new ToDo('not implemented yet')
    }
    // TODO
    public matchOutOfRangeAChar(the_char_used_for_match: byte|undefined,start_range: byte,end_range: byte) {
        throw new ToDo('not implemented yet')
    }

    public newSpan() {
        return new Span(this.location.line, this.location.column)
    }
}