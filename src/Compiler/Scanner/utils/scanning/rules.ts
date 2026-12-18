import * as z from "zod";
import { Token } from "../token";
import { ThrowError } from "../../../ZodUtils";
import { Scanner } from "../..";

const $Scanner = z.instanceof(Scanner)

const $ScannerRuleType = z.object({
    enter: z.function({
        input: z.tuple([$Scanner]),
        output: z.boolean()
    }),
    loop: z.function({
        input: z.tuple([$Scanner]),
        output: z.nullable(z.union([z.instanceof(Token),z.boolean()]))
    }),
    exit: z.optional(z.function({
        input: z.tuple([$Scanner]),
        output: z.null()
    })),
    exportable: z.optional(z.array(z.any()))
})

type ScannerRuleType = z.infer<typeof $ScannerRuleType>

export class Rule {
    protected enter
    protected loop
    protected exit
    public exportable
    constructor(
        options: ScannerRuleType
    ) {
        let SafeResult = $ScannerRuleType.safeParse(options)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        this.enter = options.enter
        this.loop = options.loop
        this.exit = options.exit
        this.exportable = options.exportable
    }
    public run(base: Scanner): [boolean,Token|boolean|null] {
        let SafeResult = $Scanner.safeParse(base)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        let enter
        let token

        enter = this.enter(base)
        if (enter!=true) {
            return [false, null]
        }
        token = this.loop(base)
        if (token==null) {
            return [true, null]
        }
        if (this.exit!=undefined) {
            this.exit(base)
        }
        return [true,token]
    }
}