import * as z from "zod";
import { $byte, type byte, type everything, type primitives } from "../aliases.ts";
import { SourceCode } from "../SourceCode/init.ts";
import { ErrorBucket } from "./utils/handling/errors.ts";
import { Cursor } from "./utils/scanning/cursor.ts";
import { Token } from "./utils/token.ts";
import { ThrowError } from "../ZodUtils/index.ts";
import type { TokenKinds } from "./utils/enum.ts";
import { Rule } from "./utils/scanning/rules.ts";
import { assert } from "../Shared/assert.ts";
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
  }) => Generator<ScannerRuleProducing,void,void>|Generator<never,void,unknown>,
): Generator<ScannerRuleProducing,boolean,void>|boolean {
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
    var Result = callback({ base: base, token: token });
    let Result_from_callback = Result.next()
    if (typeof Result_from_callback.value=="object") {
      yield* callback({ base: base, token: token });
    }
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
  private current_output_pos: number = 0;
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

  /**
   * emits a token and places it in the `tokens` buffer
   * 
   * at the buffer position determined by `this.current_output_pos`.
   * @param {Token} token Token Token to Emit
   * @returns {void}
   */
  emitToken(token: Token): void {
    // Type Checking
    let SafeResult = $Token.safeParse(token);
    if (SafeResult.success == false) {
    /**/ThrowError(SafeResult);///////
    }/////////////////////////////////

    // Add Token to the self.tokens buffer
    this.tokens[this.current_output_pos]?.push(token);
  }

  /**
  * get a token already present in the output.
  *
  * If the `offset` is not provided,
  * it returns all inserted tokens.
  * @param {number|null} offset the offset to get the Token.
  * 
  */
  public getInsertedToken(offset: number|null): Token|Token[]|undefined {
    // Typing Check
    if (offset!=null) {
      assert(typeof offset =='number','offset must be a number')
    }///////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////
    if (offset==null) {
      return this.tokens[this.current_output_pos]
    }
    const line = this.tokens[this.current_output_pos]
    if (line==undefined) return undefined
    return line[offset]
  }

  public async runRules() {
    let thisOutsideRunRules = this
    let Times = 0
    let Ended = false
    return async function* inner(): AsyncGenerator<
      ScannerRuleProducing,
      ScannerRuleProduced,
      void
    > {
      Times += 1
      var thisScanner = thisOutsideRunRules
      if (thisScanner.rules.size <= 0) {
        return {
          output: null,
          number_of_tokens: 0,
          number_of_unknown_characters: 0,
          ended: true,
        };
      }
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
      var stop_the_scanner: boolean = false
      function* UnknownRuleCallback(options: {base: Scanner, token?: Token|boolean|null}): Generator<never,void,unknown> {
        let safeResult = z.nullable(z.boolean()).safeParse(options.token)
        if (safeResult.success==false) {
          ThrowError(safeResult)
        }
        number_of_tokens=number_of_tokens-1
        if (options.token==true
        || options.token==null
        || options.token==undefined) {
          stop_the_scanner = true
        } else {
          stop_the_scanner = false
        }
      }
      let number_of_tokens = 0;
      let number_of_unknown_characters = 0;
      if (Times==1) {
        if (thisScanner.rules.get("StartOfFile")!=undefined) {
          let ExecStartRule: boolean|Generator<ScannerRuleProducing,boolean,void>|IteratorResult<ScannerRuleProducing, boolean> = runRule(thisScanner,thisScanner.rules.get("StartOfFile"), RuleCallback)
          if (typeof ExecStartRule!="boolean") {
            let result = ExecStartRule.next()
            ExecStartRule.next()
            if (!result.done) {
              yield result.value
            }
          }
        }
      }
      let passed = false
      while (true) {
        passed = false

        let BreakingCrossFunction: boolean = false
        thisScanner.rules.forEach((rule,rulename) => {
          if (typeof rulename!="string") {
            var ended: boolean|IteratorResult<ScannerRuleProducing, boolean>|Generator<ScannerRuleProducing,boolean,void> = runRule(thisScanner,rule,RuleCallback)
            let ended_value
            let ended_result
            if (typeof ended!="boolean") {
              ended_value = ended.next().value
              ended_result = ended.next().value
            }
            if (ended_result==true) {
              passed = true
              BreakingCrossFunction = true
              return
            }
          }
        })

        if (BreakingCrossFunction) {
          break
        }
        if (thisScanner.cursor.isEOF()) {
          if (Ended) {
            break
          }
          if (typeof thisScanner.rules.get("EndOfFile")!="undefined") {
            let ExecEndRule = runRule(thisScanner,thisScanner.rules.get("EndOfFile"),RuleCallback)
            if (typeof ExecEndRule!="boolean") {
              let yieldresult = ExecEndRule.next()
              ExecEndRule.next()
              if (typeof yieldresult.value!="boolean") {
                Ended = true
                yield yieldresult.value
              }
            }
          }
          break
        }
        if (passed==false) {
          if (thisScanner.rules.get("Unknown")!=undefined) {
            number_of_unknown_characters += 1
            /////////////////////////////////

            var can_break = runRule(thisScanner,thisScanner.rules.get("Unknown"),UnknownRuleCallback)
            if (typeof can_break!="boolean") {
              var can_break_result = can_break.next()
              assert(can_break_result.value==true,"The result of the 'unknown' generator must be a true.")
              if (stop_the_scanner) {
                break
              }
            } else {
              assert(can_break==true,"The result of the 'unknown' function must be a true.")
              if (stop_the_scanner) {
                break
              }
            }
          } else {
            break
          }
        }
      }
      return {
        output: thisScanner.tokens,
        number_of_tokens: number_of_tokens,
        number_of_unknown_characters: number_of_unknown_characters,
        ended: true,
      };
    }
  }
}
