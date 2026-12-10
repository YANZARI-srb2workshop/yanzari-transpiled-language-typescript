import { Span } from "../../../Shared/span";

export class Marker extends Span {
    constructor (
        public line: number,
        public column: number 
    ) {
        super(line,column)
    }
}