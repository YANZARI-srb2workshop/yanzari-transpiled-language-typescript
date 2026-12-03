import * as z from "zod"
import { type byte } from "../aliases"
import { StringToByteArray } from "./utils/Arrayizer"
import { ByteArrayTo2DByteArray } from "./utils/Liner"
import { ThrowError } from "../ZodUtils"

export type SourceCodeContentText = byte[][]

interface SourceCodeInterface {
    filename?: string,
    content: string
}

const $SourceCodeInterface = z.object({
    filename: z.optional(z.string({
        error: "must be a string"
    })),
    content: z.string({
        error: "must be a string"
    })
})

interface SourceCodeContent {
    raw: string,
    normalized: SourceCodeContentText
}

export class SourceCode {
    filename?: string;
    content: SourceCodeContent;

    constructor(
        options: SourceCodeInterface
    ) {
        let ParsingResult = $SourceCodeInterface.safeParse(options)
        if (ParsingResult.success==false) {
            ThrowError(ParsingResult)
        }
        this.filename = options?.filename

        // a byte array containing the file's content.
        const ByteArray: byte[] = StringToByteArray(options.content)

        // a 2D array containing byte arrays, derived from the byte array; this 2D array contains each line of the file.
        const LineByteArray: byte[][] = ByteArrayTo2DByteArray(ByteArray)

        this.content = {
            raw: options.content, // the raw content of the file
            normalized: LineByteArray // the normalized content of the file
        }
    }
}