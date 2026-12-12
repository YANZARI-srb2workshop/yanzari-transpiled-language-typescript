import { Span } from "../../../Shared/span";

export class Marker extends Span {
    constructor (
        public line: number = 0,
        public column: number = 0 
    ) {
        super(line,column)
    }
}