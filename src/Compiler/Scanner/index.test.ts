import { expect, test } from "bun:test";
import { Scanner } from ".";
import { SourceCode } from "../SourceCode/init";
import { FileSystem } from "../FS";
import { YAML } from "bun";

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
      content: "a = b+c",
    }),
  );
  let Handler = FileSystem.open("./result.yaml")
  let result: (() => AsyncGenerator<unknown,any,any>)|AsyncGenerator<unknown,any,any> = await ScannerObject.runRules()
  result = await result()
  let TheResult = await result.next()
  while (true) {
    if (TheResult.done==true) {
      break
    }
    TheResult = await result.next()
  }
  ScannerObject.errors.bucket.forEach((value) => {
    console.log(`${value.type}: ${value.text}`)
  })
  FileSystem.write(Handler,new TextEncoder().encode(YAML.stringify(TheResult.value)))
})