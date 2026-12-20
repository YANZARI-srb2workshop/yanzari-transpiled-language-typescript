import * as z from "zod";
export const $byte = z
  .number({
    error: "must be a byte",
  })
  .max(255)
  .min(0);
export type byte = z.infer<typeof $byte>;
export type primitives = string | number | boolean | bigint | object | symbol;
export type everything =
  | primitives
  | Set<primitives>
  | Array<everything>
  | Map<primitives, primitives>;
