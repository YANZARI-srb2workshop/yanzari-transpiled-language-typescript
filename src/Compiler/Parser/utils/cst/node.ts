import * as z from "zod"

interface NodeInter {
    id: string,
    content: {
        [key: string]:
        string|number|boolean|Node|undefined
    }
}
export class Node implements NodeInter {
    id: string
    content: {
        [key: string]:
        string | number | boolean | Node | undefined
    }

    constructor(Options: NodeInter) {
        var $Node: z.ZodObject = z.object({
            id: z.string(),
            content: z.record(
                z.string(),
                z.union([z.string(),z.number(),z.boolean(),z.instanceof(Node),z.undefined()])
            )
        })
        $Node = z.object({
            id: z.string(),
            content: z.record(
                z.string(),
                z.union([z.string(),z.number(),z.boolean(),z.instanceof(Node),$Node,z.undefined()])
            )
        })

        $Node.parse(Options)

        this.id = Options.id
        this.content = Options.content
    }
}