import * as z from "zod";
const $byte = z.number({
    error: "must be a byte"
})
export type byte = z.infer<typeof $byte>