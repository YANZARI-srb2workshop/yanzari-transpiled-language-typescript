import { expect, test } from "bun:test";
import { Scanner } from ".";
import { SourceCode } from "../SourceCode/init";

test("Is the object created without error?",() => {
    let ScannerObject: Scanner = new Scanner(
        new SourceCode({
            content: "HI"
        })
    )
    expect(ScannerObject).toBeInstanceOf(Scanner)
})