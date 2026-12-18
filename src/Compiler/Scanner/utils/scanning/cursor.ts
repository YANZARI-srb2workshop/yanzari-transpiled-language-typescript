import * as z from "zod"
import { SourceCode } from "../../../SourceCode/init"
import { ThrowError } from "../../../ZodUtils"
import { Span } from "../../../Shared/span"
import type { byte } from "../../../aliases"
import { Marker } from "../backtracking/marker"
import { ToDo } from "../../../Errors/TODO"

const BYTE_MAX_VALUE = 255
const RANGE_MAX_VALUE = 255
const $SourceCodeInstance = z.instanceof(SourceCode)
const $OptionalNumber = z.optional(z.number())
const $Marker = z.instanceof(Marker)

// I can agree that Microsoft made the right call here by including `const`.
// It fits perfectly for constants or things that don’t need to change.
export class Cursor {
    private source: SourceCode
    protected previous: byte|undefined
    protected current: byte|undefined
    protected next: byte|undefined
    protected location: Span = new Span(0,0)

    constructor(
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
    public advance(limit: number = 0): void|null {
        if (this.current==undefined && this.source.content.normalized[this.location.line+1]==undefined) {
            return null
        }
        let SafeResult = $OptionalNumber.safeParse(limit)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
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
    public backtrack(marker: Marker): byte|undefined {
        let SafeResult = $Marker.safeParse(marker)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        this.location = new Span(marker.line,marker.column)
        
        let Line = this.source.content.normalized[this.location.line]
        if (Line==undefined) return undefined
        let old = Line[this.location.column]

        this.previous = Line[this.location.column-1]
        this.current = Line[this.location.column]
        this.next = Line[this.location.column+1]
        return old
    }
    public isEOL(): boolean {
        if (this.current==null && this.source.content.normalized[this.location.line+1]!=null) {
            return true
        }
        return false
    }
    public isEOF(): boolean {
        if (this.current==null && this.source.content.normalized[this.location.line+1]==null) {
            return true
        }
        return false
    }
    public getPreviousCharacter(): Readonly<byte|undefined> {
        return this.previous
    }
    public getCurrentCharacter(): Readonly<byte|undefined> {
        return this.current
    }
    public getNextCharacter(): Readonly<byte|undefined> {
        return this.next
    }
    public getCharacter(
            line: number = 0,
            column: number = 0
        ): byte|undefined {
        let SafeResult = $OptionalNumber.safeParse(line)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        SafeResult = $OptionalNumber.safeParse(column)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        let Line = this.source.content.normalized[this.location.line+line]
        if (Line==undefined) {
            return undefined
        }
        if (line>=1) {
            if (!(this.location.line+line<=this.source.content.normalized.length)) {
                return undefined
            }
            if (!(typeof this.source.content.normalized[this.location.line+line]=="object")) {
                return undefined
            }
            if (!(column+1<=Line.length)) {
                return undefined
            }
        }
        if (!(this.location.line<=this.source.content.normalized.length)) {
            return undefined
        }
        if (!((this.location.column+column<=Line.length))) {
            return undefined
        }
        return Line[this.location.column+column]
    }
    public matchAChar(the_char_to_match: byte): boolean {
        return this.current === the_char_to_match;
    }
    public matchRangeAChar(start_range: byte, end_range: byte): boolean {
        if (this.current === undefined) return false;
        return this.current >= start_range && this.current <= end_range;
    }
    public matchOutOfRangeAChar(start_range: byte, end_range: byte): boolean {
        if (this.current === undefined) return false;
        return this.current < start_range || this.current > end_range;
    }
    public newSpan() {
        return new Span(this.location.line, this.location.column);
    }
}