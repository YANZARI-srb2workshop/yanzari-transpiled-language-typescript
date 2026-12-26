import * as z from "zod";
import { Token } from "../token";
import { ThrowError } from "../../../ZodUtils";
import { Scanner } from "../../index";

const $Scanner = z.instanceof(Scanner);

/**
 * Zod schema for a scanner rule definition.
 *
 * @see {@link ScannerRuleType}
 */
const $ScannerRuleType = z.object({
  enter: z.function({
    input: z.tuple([$Scanner]),
    output: z.boolean(),
  }),
  loop: z.function({
    input: z.tuple([$Scanner]),
    output: z.nullable(z.union([z.instanceof(Token), z.boolean()])),
  }),
  exit: z.optional(
    z.function({
      input: z.tuple([$Scanner]),
      output: z.null(),
    }),
  ),
  exportable: z.optional(z.array(z.any())),
});

/**
 * Interface used to create a scanner rule.
 *
 * @property enter - Called to decide whether the rule matches at the current cursor position.
 * @property loop - Called when the rule is accepted; produces a token, boolean, or `null`.
 * @property exit - Optional hook called when the rule scan is complete.
 * @property exportable - Optional exportable content attached to the rule.
 */
type ScannerRuleType = z.infer<typeof $ScannerRuleType>;

/**
 * A scanner rule.
 *
 * @remarks
 * Based on the Lua `ScannerRule`/`Rules` module. A rule has an `enter` check,
 * a `loop` that consumes input and may produce a token, and an optional `exit`.
 *
 * @see {@link Scanner}
 * @see {@link Token}
 */
export class Rule {
  /** Entry check: returns `true` when this rule should run. */
  protected enter;
  /** Main rule body: consumes/scans and returns a token, boolean, or `null`. */
  protected loop;
  /** Optional exit hook called after a successful run. */
  protected exit;
  /** Optional exportable content exposed by the rule. */
  public exportable;

  /**
   * Creates a new scanner rule.
   *
   * @param options - Rule definition ({@link ScannerRuleType}).
   * @throws If `options` does not match the rule schema.
   */
  constructor(options: ScannerRuleType) {
    let SafeResult = $ScannerRuleType.safeParse(options);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    this.enter = options.enter;
    this.loop = options.loop;
    this.exit = options.exit;
    this.exportable = options.exportable;
  }

  /**
   * Runs the rule against a scanner instance.
   *
   * @param base - Scanner instance.
   * @returns A tuple `[entered, token]`:
   * - `entered`: whether the rule matched (`enter()` returned `true`).
   * - `token`: token/boolean produced by `loop()`, or `null`.
   */
  public run(base: Scanner): [boolean, Token | boolean | null] {
    let SafeResult = $Scanner.safeParse(base);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    let enter;
    let token;
    //---------

    enter = this.enter(base);
    if (enter != true) {
      return [false, null];
    }
    token = this.loop(base);
    if (token == null) {
      return [true, null];
    }
    if (this.exit != undefined) {
      this.exit(base);
    }
    return [true, token];
  }
}
