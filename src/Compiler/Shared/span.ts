import * as z from "zod"
import { ThrowError } from "../ZodUtils"

const $Number = z.number()
export class Span {
    constructor(
        public line: number = 0,
        public column: number = 0
    ) {
        let $line = $Number.safeParse(line)
        let $column = $Number.safeParse(column)
        if ($line.success==false) {
            ThrowError($line)
        }
        if ($column.success==false) {
            ThrowError($column)
        }
    }
}