import * as z from "zod";
import { Span } from "../../../Shared/span";
import { ThrowError } from "../../../ZodUtils";

const $Error = z.object({
    type: z.optional(z.string({
        error: "must be a string"
    })),
    text: z.string({
        error: "must be a string"
    }),
    location: z.object({
        start: z.instanceof(Span,{
        error: "must be a Span instance"
    }),
        end: z.instanceof(Span,{
        error: "must be a Span instance"
    })
    },{
        error: "must be a ErrorInterface"
    })
})
const $default_type = z.optional(z.string({
    error: "must be a string"
}))

type Error = z.infer<typeof $Error>
export class ErrorBucket {
    default_type: string|undefined = "SyntaxError";

    constructor(
        public bucket: Error[] = [],

        default_type: string|undefined
    ) {
        let Result = $default_type.safeParse(default_type)
        if (Result.success==false) {
            ThrowError(Result)
        }
        if (typeof default_type=="string") {
            this.default_type = default_type
        } else {
            this.default_type = "SyntaxError"
        }
    };
    
    emit(options: Error) {
        let Result = $Error.safeParse(options)
        if (Result.success==false) {
            ThrowError(Result)
        }
        this.bucket.push({
            type: (typeof options.type=="string") ? options.type : this.default_type,
            text: options.text,
            location: options.location
        })
    }
}