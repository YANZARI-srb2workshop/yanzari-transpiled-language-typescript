export class SyntaxWarning extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SyntaxWarning";
  }
}