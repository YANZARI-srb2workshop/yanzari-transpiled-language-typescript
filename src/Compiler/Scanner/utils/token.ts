import * as z from "zod"
import { Span } from "../../Shared/span"
import { ThrowError } from "../../ZodUtils"

const $TokenKind = z.object({
    category: z.number(),
    keyword: z.optional(z.number()),
    miscellaneous: z.optional(z.number()),
    operator: z.optional(z.number()),
    size: z.optional(z.number()),
    direction: z.optional(z.number()),
})
const $Token = z.object({
    kind: $TokenKind,
    token: z.array(z.number()),
    location: z.object({
        start: z.instanceof(Span),
        end: z.instanceof(Span)
    }),
    extra: z.optional(z.any())
})

type TokenKind = z.infer<typeof $TokenKind>
export class Token {
    protected kind = undefined;
    protected token = undefined;
    protected location = undefined;
    public extra = undefined;

    constructor(options: Token) {
        let SafeResult = $Token.safeParse(options)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        this.kind = options.kind
        this.token = options.token
        this.location = options.location
        this.extra = options.extra
    }
}