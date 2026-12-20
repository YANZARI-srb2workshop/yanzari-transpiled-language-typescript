import * as z from "zod";
import { $byte, type byte, type everything, type primitives } from "../aliases";
import { SourceCode } from "../SourceCode/init";
import { ErrorBucket } from "./utils/handling/errors";
import { Cursor } from "./utils/scanning/cursor";
import { Token } from "./utils/token";
import { ThrowError } from "../ZodUtils";
import type { TokenKinds } from "./utils/enum";
import type { TokenFlags } from "typescript/unstable/ast";
import { Rule } from "./utils/scanning/rules";
//import { Rules } from "./rules";

const MAX_OUTPUT_POS = 256;
const BYTE_MAX_VALUE = 255;
const $SourceCode = z.instanceof(SourceCode);
const $Number = z.number();
const $Token = z.instanceof(Token);

// Seriously?
//
// TypeScript is easier to work with because of its asynchronous functions.
// That’s why I’m not a fan of Lua coroutines.
export type ScannerRuleProducing = {
  token: Token;
  ended: false;
};
export type ScannerRuleProduced = {
  output: Token[][] | null;
  number_of_tokens: number;
  number_of_unknown_characters: number;
  ended: true;
};

function* runRule(
  base: Scanner,
  rule: Rule,
  callback: (options: {
    base: Scanner;
    token?: Token | boolean | null;
  }) => Generator<ScannerRuleProducing,void,void>,
): Generator<ScannerRuleProducing,boolean,void> {
  let entered: boolean;
  let token: Token | boolean | null;

  [entered, token] = rule.run(base);
  if (entered == true) {
    if (token != true && token != false && token != null) {
      let safeResult = z.instanceof(Token).safeParse(token)
      if (safeResult.success == false) {
        ThrowError(safeResult)
      }
    }
    yield* callback({ base: base, token: token });
    base.token = [];
    return true;
  }
  return false;
}
// I think people might want to use my scanner as a foundation
// for building an AI tokenizer,
// or perhaps even a different language.

/**
 * This class handles text tokenization.
 *
 * It transforms the text into tokens so that the parser
 *
 * can convert them into a Concrete Syntax Tree.
 */
export class Scanner {
  private source: SourceCode;
  public cursor: Cursor;
  public tokens: Token[][] = [[]];
  public token: byte[] = [];
  private current_output_pos: number = 1;
  public states: (string | Map<primitives, primitives>)[] = [];
  public extra: everything = {};
  public errors: ErrorBucket = new ErrorBucket([], "SyntaxError");
  public warnings: ErrorBucket = new ErrorBucket([], "SyntaxWarning");
  public rules: Map<any,any>
  constructor(source: SourceCode) {
    let SafeResult = $SourceCode.safeParse(source);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    this.source = source;
    this.cursor = new Cursor(this.source);
    this.rules = require("./rules/index").Rules
  }

  insertChar(char?: byte): null {
    if (char == undefined) {
      char = this.cursor.getCurrentCharacter();
    }
    let SafeResult = $byte.safeParse(char);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    if (char == undefined) {
      return null;
    }
    this.token.push(char);
    return null;
  }

  removeInsertedChar() {
    this.token.pop();
  }

  getInsertedChar(offset: number | null) {
    // Typing Check
    if (offset != null) {
      //assert(type(offset)=='number','offset must be a number')
    }
    //////
    if (offset == null) {
      return this.token;
    }
    return this.token[offset];
  }

  emitToken(token: Token): void {
    // Type Checking
    let SafeResult = $Token.safeParse(token);
    if (SafeResult.success == false) {
      ////////
      /**/ ThrowError(SafeResult); //////////////
    } ///////////////////////////////////////

    // Add Token to the self.tokens buffer
    this.tokens[this.current_output_pos]?.push(token);
  }

  public async *runRules(): AsyncGenerator<
    ScannerRuleProducing,
    ScannerRuleProduced,
    void
  > {
    if (this.rules.size <= 0) {
      return {
        output: null,
        number_of_tokens: 0,
        number_of_unknown_characters: 0,
        ended: true,
      };
    }
    let thisScanner = this;
    function* RuleCallback(options: {base: Scanner, token?: Token|boolean|null}): Generator<ScannerRuleProducing,void,void> {
			if (options.token!=null && typeof options.token!="boolean") {
				let safeResult = z.instanceof(Token).safeParse(options.token)
        if (safeResult.success==false) {
          ThrowError(safeResult)
        }
				
				number_of_tokens=number_of_tokens+1
        yield {
					token: options.token,
					ended: false
				}
        thisScanner.emitToken(options.token)
      }
    }
    let number_of_tokens = 0;
    let number_of_unknown_characters = 0;
    if (this.rules.get("StartOfFile")!=undefined) {
      let result = runRule(this,this.rules.get("StartOfFile"), RuleCallback).next()
      if (!result.done) {
        yield result.value
      }
    }
    /* Wrong Loop */
    /* I Vibecoded (With Nemotron) the loop, sorry! */

    return {
      output: this.tokens,
      number_of_tokens,
      number_of_unknown_characters,
      ended: true,
    };
  }
}
