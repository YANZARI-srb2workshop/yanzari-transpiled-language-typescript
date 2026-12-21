import * as z from "zod"
import { ThrowError } from "../ZodUtils"

export function assert(cond: boolean,message: string) {
    let $cond = z.boolean({
        error: "must be a boolean"
    }).safeParse(cond)
    let $message = z.string({
        error: "must be a string"
    }).safeParse(message)
    if ($cond.success==false) {
        ThrowError($cond)
    }
    if ($message.success==false) {
        ThrowError($message)
    }
    if (cond==false) {
        throw new Error(message)
    }
}