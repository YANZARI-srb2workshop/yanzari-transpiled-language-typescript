import * as z from "zod";
import { Span } from "../../../Shared/span";
import { ThrowError } from "../../../ZodUtils";

/**
 * Zod schema for a scanner error/warning entry.
 *
 * @see {@link ErrorInterface}
 */
const $Error = z.object({
  type: z.optional(
    z.string({
      error: "must be a string",
    }),
  ),
  text: z.string({
    error: "must be a string",
  }),
  location: z.object(
    {
      start: z.instanceof(Span, {
        error: "must be a Span instance",
      }),
      end: z.instanceof(Span, {
        error: "must be a Span instance",
      }),
    },
    {
      error: "must be a ErrorInterface",
    },
  ),
});

/**
 * Zod schema for the default error type.
 * @internal
 */
const $default_type = z.optional(
  z.string({
    error: "must be a string",
  }),
);

/**
 * Error/warning entry emitted by the scanner.
 *
 * @property type - Error type (defaults to the bucket's default type when omitted).
 * @property text - Error message.
 * @property location - Error span (start/end).
 */
type Error = z.infer<typeof $Error>;

/**
 * A bucket that stores scanner errors/warnings.
 *
 * @remarks
 * Based on the Lua `ScannerErrorBucket`/`Errors` module. Used by the scanner
 * to collect diagnostics such as syntax errors and warnings.
 *
 * @see {@link Span}
 */
export class ErrorBucket {
  /** Default error type used when an emitted error has no explicit type. */
  default_type: string | undefined = "SyntaxError";

  /**
   * Creates a new error bucket.
   *
   * @param bucket - Initial bucket entries (defaults to empty).
   * @param default_type - Default error type (defaults to `"SyntaxError"` when not a string).
   * @throws If `default_type` is provided and is not a string/undefined.
   */
  constructor(
    /** A bucket that stores all the errors issued. */
    public bucket: Error[] = [],
    default_type: string | undefined,
  ) {
    let Result = $default_type.safeParse(default_type);
    if (Result.success == false) {
      ThrowError(Result);
    }
    if (typeof default_type == "string") {
      this.default_type = default_type;
    } else {
      this.default_type = "SyntaxError";
    }
  }

  /**
   * Emits an error into the bucket.
   *
   * @param options - Error entry to emit.
   * @returns Nothing.
   * @throws If `options` does not match the error schema.
   */
  emit(options: Error) {
    let Result = $Error.safeParse(options);
    if (Result.success == false) {
      ThrowError(Result);
    }
    this.bucket.push({
      type: typeof options.type == "string" ? options.type : this.default_type,
      text: options.text,
      location: options.location,
    });
  }
}
