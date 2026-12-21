import { expect, test } from "bun:test";
import { Scanner } from ".";
import { SourceCode } from "../SourceCode/init";
import { FileSystem } from "../FS";

test("Is the object created without error?", () => {
  let ScannerObject: Scanner = new Scanner(
    new SourceCode({
      content: "HI",
    }),
  );
  expect(ScannerObject).toBeInstanceOf(Scanner);
});
test("What is created when generating tokens?", async function(){
  let ScannerObject: Scanner = new Scanner(
    new SourceCode({
      content: "",
    }),
  );
  let Handler = FileSystem.open("./result.json")
  let result: (() => AsyncGenerator<unknown,any,any>)|AsyncGenerator<unknown,any,any> = await ScannerObject.runRules()
  result = await result()
  let TheResult = await result.next()
  while (true) {
    if (TheResult.done==true) {
      break
    }
    TheResult = await result.next()
  }
  FileSystem.write(Handler,new TextEncoder().encode(JSON.stringify(TheResult.value)))
})