import { describe, expect, it, test } from "bun:test";
import { Node } from "./node";

describe("testing the Node class",() => {
    test("creating a new instance",() => {
        const InstanceNode = new Node({
            id: "TestingNode",
            content: {}
        })
        expect(InstanceNode).toBeInstanceOf(Node)
    })
    test("testing a new instance",() => {
        const InstanceNode = new Node({
            id: "TestingNode",
            content: {
                key: "value"
            }
        })
        expect(InstanceNode.id).toBeString()
        expect(InstanceNode.content).toBeObject()
        expect(InstanceNode.content).toContainKey("key")
        expect(InstanceNode.content.key).toBeString()
        expect(InstanceNode.content.key).toBe("value")
    })
})