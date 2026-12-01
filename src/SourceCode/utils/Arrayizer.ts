import { type byte } from "../../aliases"

// String To Byte Array
export function StringToByteArray(text: string): byte[] {
    let Encoder = new TextEncoder()
    let TextEncoded: Uint8Array<ArrayBufferLike> = Encoder.encode(text)
    const TextBytes: Array<byte> = Array.from(TextEncoded)
    return TextBytes
}

// Byte Array To String
export function ByteArrayToString(array: byte[]): string {
    let Decoder = new TextDecoder()
    let Uint8_To_ByteArray: Uint8Array<ArrayBuffer> = Uint8Array.from(array)
    const TextDecoded: string = Decoder.decode(Uint8_To_ByteArray)
    return TextDecoded
}