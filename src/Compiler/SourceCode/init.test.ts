import type { byte } from "../aliases"
import { SourceCode } from "./init"
import { ByteArrayToString } from "./utils/Arrayizer"
import { expect, test } from "bun:test";

let SC: SourceCode = new SourceCode(
    {
        content: `HI`
    }
)

test("Do the Source Code (instance) Values ​​Match?",
    () => {
        function ExpectArrayValue(array: any[], index: number, value: any) {
            expect(array.at(index)).toBe(value)
        }

        let text: undefined|byte[] = undefined
        SC.content.normalized.forEach(
            (
                value: number[]
            ) => {
                expect(value).toBeArray()
                ExpectArrayValue(value,0,72)
                ExpectArrayValue(value,1,73)
            }
        )
    }
)