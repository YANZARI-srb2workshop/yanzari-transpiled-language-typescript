import { type byte } from "../../aliases"

// Carriage Return
const CR: number = 13

// Line Feed
const LF: number = 10

// Byte Array To 2D Byte Array
export function ByteArrayTo2DByteArray(array: byte[]): byte[][] {
    let output: byte[][] = [[]]
    let lines: number = 1
    {
        let k: number = 0
        while (true) {
            if (k>array.length) {
                break
            }
            let v1: number|undefined = array.at(k)
            let v2: number|undefined = array.at(k+1)
            if (v1==CR) {
                if (v2==LF) {
                    k = k + 1
                }
                lines = lines+1
                output.push([])
            } else if (v1==LF) {
                if (v2==CR) {
                    k = k + 1
                }
                lines = lines+1
                output.push([])
            } else {
                if ( v1 !== undefined ) {
                    output.at(output.length-1)?.push(v1)
                }
            }
            k += 1
        }
    }
    return output
}

// 2D Byte Array To Byte Array
export function ByteArrayFrom2DByteArray(array: byte[][]): byte[] {
    const output: number[] = []
    array.forEach(
        (
            value: number[],
            index: number
        ) => {
            value.forEach(
                (
                    value: number
                ) => {
                    output.push(value)
                }
            )
            if (index != array.length) {
                output.push(LF)
            }
        }
    )
    return output
}