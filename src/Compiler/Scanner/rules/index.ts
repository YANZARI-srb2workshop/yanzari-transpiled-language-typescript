import * as z from "zod";
import { Rule } from "../utils/scanning/rules";
import { StartRule } from "./points/start";
import { EndRule } from "./points/end";
import { UnknownRule } from "./points/unknown";
import { OperatorRule } from "./operator";
import { ShortStringRule } from "./literal/string/short";
import { LongStringRule } from "./literal/string/long";
import { TemplateStringRule } from "./literal/string/template";
import { BitStringRule } from "./literal/string/bitstring";
import { IdentifierRule } from "./literal/identifier";
import { DirectiveRule } from "./directive";
import { DocumentationRule } from "./literal/documentation";
import { WildcardRule } from "./literal/wildcard";
import { HexadecimalRule } from "./literal/numeric/hexadecimal";
import { BinaryRule } from "./literal/numeric/binary";
import { OctalRule } from "./literal/numeric/octal";
import { NumberRule } from "./literal/numeric/number";
import { SemicolonRule } from "./layout/semicolon";
import { ShortCommentRule } from "./layout/comment/short";
import { LongCommentRule } from "./layout/comment/long";
import { NewlineRule } from "./layout/newline";
import { IndentationRule } from "./layout/indentation";
import { SpaceRule } from "./layout/space";
import { ParentesisRule } from "./literal/parentesis";

const _LiteralRules: ["StartOfFile", "EndOfFile", "Unknown"] = [
  "StartOfFile",
  "EndOfFile",
  "Unknown",
];
const $LiteralRules = z.enum(_LiteralRules);
type LiteralRules = z.infer<typeof $LiteralRules>;
const $Rules = z.map(z.union([z.number(), $LiteralRules]), z.instanceof(Rule));
type Rules = z.infer<typeof $Rules>;

var ImpRules: Rules = new Map();
ImpRules.set("StartOfFile", StartRule);
ImpRules.set("EndOfFile", EndRule);
ImpRules.set("Unknown", UnknownRule);
ImpRules.set(0, NewlineRule);
ImpRules.set(1, IndentationRule);
ImpRules.set(2, SpaceRule);
ImpRules.set(3, LongStringRule);
ImpRules.set(4, TemplateStringRule);
ImpRules.set(5, ShortStringRule);
ImpRules.set(6, DocumentationRule);
ImpRules.set(7, LongCommentRule);
ImpRules.set(8, ShortCommentRule);
ImpRules.set(9, DirectiveRule);
ImpRules.set(10, BitStringRule);
ImpRules.set(11, HexadecimalRule);
ImpRules.set(12, BinaryRule);
ImpRules.set(13, OctalRule);
ImpRules.set(14, NumberRule);
ImpRules.set(15, WildcardRule);
ImpRules.set(16, ParentesisRule);
ImpRules.set(17, SemicolonRule);
ImpRules.set(18, IdentifierRule);
ImpRules.set(19, OperatorRule);
export { ImpRules as Rules };
