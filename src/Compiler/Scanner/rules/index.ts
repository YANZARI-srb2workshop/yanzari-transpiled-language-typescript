import * as z from "zod";
import { Rule } from "../utils/scanning/rules";
import { StartRule } from "./points/start";
import { EndRule } from "./points/end";
import { UnknownRule } from "./points/unknown";

const _LiteralRules: ["StartOfFile", "EndOfFile", "Unknown"] = [
  "StartOfFile",
  "EndOfFile",
  "Unknown",
];
const $LiteralRules = z.enum(_LiteralRules);
type LiteralRules = z.infer<typeof $LiteralRules>;
const $Rules = z.map(z.union([z.number(), $LiteralRules]), z.instanceof(Rule));
type Rules = z.infer<typeof $Rules>;

/**
 * This object contains all the Scanner rules.
 *
 * contains these Rules:
 * - StartOfFile: {@link Rule}
 * - EndOfFile: {@link Rule}
 * - Unknown: {@link Rule}
 * @see Rule to understand how rules are created
 * @see Rules to understand the typing
 */
var ImpRules: Rules = new Map();
ImpRules.set("StartOfFile", StartRule);
ImpRules.set("EndOfFile", EndRule);
ImpRules.set("Unknown", UnknownRule);
export {
  ImpRules as Rules
}
