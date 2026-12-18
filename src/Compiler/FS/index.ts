import {open as openFile} from "node:fs/promises"

export abstract class FileSystem {
    open(name: string): Bun.BunFile {
        let Handler = Bun.file(name)
        return Handler
    }
    async exists(File: Bun.BunFile): Promise<boolean> {
        let exists: boolean = await File.exists()
        return exists
    }
    async delete(File: Bun.BunFile): Promise<void> {
        await File.delete()
    }
    async read(File: Bun.BunFile): Promise<Uint8Array> {
        let content = await File.bytes()
        return content
    }
    async write(File: Bun.BunFile, content: Uint8Array): Promise<void> {
        let writer = await File.writer()
        writer.write(content)
        writer.flush()
        writer.end()
    }
    async append(File: Bun.BunFile, content: Uint8Array): Promise<void> {
        const handle = await openFile(File.name!, "a");

        try {
            await handle.writeFile(content);
        } finally {
            await handle.close();
        }
    }
}