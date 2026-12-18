import * as z from "zod";
import { Rule } from "../utils/scanning/rules";
import { StartRule } from "./points/start";

const _LiteralRules: [
    'StartOfFile',
    'EndOfFile',
    'Unknown'
] = [
    'StartOfFile',
    'EndOfFile',
    'Unknown'
]
const $LiteralRules = z.enum(_LiteralRules)
type LiteralRules = z.infer<typeof $LiteralRules>
const $Rules = z.map(
    z.union([z.number(),$LiteralRules]),
    z.instanceof(Rule)
)
type Rules = z.infer<typeof $Rules>

var ImpRules: Rules = new Map()
ImpRules.set("StartOfFile", StartRule)