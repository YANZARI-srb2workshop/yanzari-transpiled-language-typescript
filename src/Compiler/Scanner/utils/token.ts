import * as z from "zod"
import { Span } from "../../Shared/span"
import { ThrowError } from "../../ZodUtils"
import { $byte } from "../../aliases"
import { CommentSize, MiscellaneousTokenKinds, OperatorsTokenKinds, TokenDirection, TokenKinds } from "./enum"

const $GenericToken = <Key extends TokenKinds = TokenKinds>(): z.ZodCustom<Key,Key> => z.custom<Key>((Key) => {
    if (typeof Key!="string") {
        return false
    }
    if (Object.values(TokenKinds).includes(Key)) {
        return true
    }
    return false
})

const $TokenKind = <Category extends TokenKinds>() => z.object({
    category: $GenericToken<Category>(),
    keyword: z.optional(z.number()), // Keywords Soon
    miscellaneous: z.optional(z.enum(MiscellaneousTokenKinds)),
    operator: z.optional(z.enum(OperatorsTokenKinds)),
    size: z.optional(z.enum(CommentSize)),
    direction: z.optional(z.enum(TokenDirection)),
})
type TokenKind<Category extends TokenKinds = TokenKinds> = z.infer<ReturnType<typeof $TokenKind<Category>>>

const $Token = <Category extends TokenKinds = TokenKinds>() => z.object({
    kind: $TokenKind<Category>(),
    token: z.array($byte),
    location: z.object({
        start: z.instanceof(Span),
        end: z.instanceof(Span)
    }),
    extra: z.optional(z.any())
})

type TokenType<Category extends TokenKinds = TokenKinds> = z.infer<ReturnType<typeof $Token<Category>>>
export class Token<Category extends TokenKinds = TokenKinds> {
    protected kind;
    protected token;
    protected location;
    public extra;

    constructor(options: TokenType<Category>) {
        // Zod is a huge help;
        // I don’t even miss Lua’s asserts.
        let SafeResult = $Token().safeParse(options)
        if (SafeResult.success==false) {
            ThrowError(SafeResult)
        }
        this.kind = options.kind
        this.token = options.token
        this.location = options.location
        this.extra = options.extra
    }
}