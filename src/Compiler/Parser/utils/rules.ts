import * as z from "zod";
import { ThrowError } from "../../ZodUtils";
import { Parser } from "../index";

const $Parser = z.instanceof(Parser);

/**
 * Zod schema for a parser rule definition.
 *
 * @see {@link ParserRuleType}
 */
const $ParserRuleType = z.object({
  enter: z.function({
    input: z.tuple([$Parser]),
    output: z.boolean(),
  }),
  loop: z.function({
    input: z.tuple([$Parser]),
    output: z.nullable(z.any()),
  }),
  exit: z.optional(
    z.function({
      input: z.tuple([$Parser]),
      output: z.null(),
    }),
  ),
  exportable: z.optional(z.array(z.any())),
});

/**
 * Interface used to create a parser rule.
 *
 * @property enter - Called to decide whether the rule matches at the current position.
 * @property loop - Called when the rule is accepted; produces a node, boolean, or `null`.
 * @property exit - Optional hook called when the rule run is complete.
 * @property exportable - Optional exportable content attached to the rule.
 */
type ParserRuleType = z.infer<typeof $ParserRuleType>;

/**
 * A parser rule.
 *
 * @remarks
 * Based on the scanner rule structure. A rule has an `enter` check,
 * a `loop` that consumes tokens and may produce a CST node, and an optional `exit`.
 *
 * @see {@link Parser}
 */
export class Rule {
  /** Entry check: returns `true` when this rule should run. */
  protected enter;
  /** Main rule body: consumes/parses and returns a node, boolean, or `null`. */
  protected loop;
  /** Optional exit hook called after a successful run. */
  protected exit;
  /** Optional exportable content exposed by the rule. */
  public exportable;

  /**
   * Creates a new parser rule.
   *
   * @param options - Rule definition ({@link ParserRuleType}).
   * @throws If `options` does not match the rule schema.
   */
  constructor(options: ParserRuleType) {
    let SafeResult = $ParserRuleType.safeParse(options);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }
    this.enter = options.enter;
    this.loop = options.loop;
    this.exit = options.exit;
    this.exportable = options.exportable;
  }

  /**
   * Runs the rule against a parser instance.
   *
   * @param base - Parser instance.
   * @returns A tuple `[entered, node]`:
   * - `entered`: whether the rule matched (`enter()` returned `true`).
   * - `node`: node/boolean produced by `loop()`, or `null`.
   */
  public run(base: Parser): [boolean, any | boolean | null] {
    let SafeResult = $Parser.safeParse(base);
    if (SafeResult.success == false) {
      ThrowError(SafeResult);
    }

    const entered = this.enter(base);
    if (entered != true) {
      return [false, null];
    }

    const node = this.loop(base);
    if (node == null) {
      return [true, null];
    }

    if (this.exit != undefined) {
      this.exit(base);
    }
    return [true, node];
  }
}
