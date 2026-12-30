import * as z from "zod"

export const Node = {
  Program: 0,
  VarDeclaration: 1,
  FunctionDeclaraction: 2,
  FunctionCall: 3,
  TypeDefinition: 4,
  StructDefinition: 5,
  Expression: 6,
  ClassDefinition: 7,
  NewInstance: 8,
  GetProperty: 9,
  SetProperty: 10,
  DeleteVariable: 11,
}

const $Node = z.enum(Node)

export type Node = z.infer<typeof $Node>