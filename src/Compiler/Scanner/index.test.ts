import { expect, test } from "bun:test";
import { Scanner } from ".";
import { SourceCode } from "../SourceCode/init";
import { FileSystem } from "../FS";

console.log("1")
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
  let result = await ScannerObject.runRules().next()
  FileSystem.write(Handler,new TextEncoder().encode(JSON.stringify(result.value)))
})