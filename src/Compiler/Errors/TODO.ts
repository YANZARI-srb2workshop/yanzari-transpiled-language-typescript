export class ToDo extends Error {
    constructor(message: string) {
        super(message);
        this.name = "TODO"
    }
}