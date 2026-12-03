import * as z from "zod";

export function ThrowError(Result: z.ZodSafeParseResult<any>) {
    let message: string = ""

    Result.error?.issues.forEach((
        value,
        index
    ) => {
        message += "\n"
        value.path.forEach((
            value
        ) => {
            message += value.toString()
            message += ": "
        })
        message += value.message
    });
    throw message
}

export function ThrowWarning(Result: z.ZodSafeParseResult<any>) {
    let message: string = ""

    Result.error?.issues.forEach((
        value,
        index
    ) => {
        message += "\n"
        value.path.forEach((
            value
        ) => {
            message += value.toString()
            message += ": "
        })
        message += value.message
    });
    console.warn(message)
}