import { open as openFile } from "node:fs/promises";

export abstract class FileSystem {
  static open(name: string): Bun.BunFile {
    let Handler = Bun.file(name);
    return Handler;
  }
  static async exists(File: Bun.BunFile): Promise<boolean> {
    let exists: boolean = await File.exists();
    return exists;
  }
  static async delete(File: Bun.BunFile): Promise<void> {
    await File.delete();
  }
  static async read(File: Bun.BunFile): Promise<Uint8Array> {
    let content = await File.bytes();
    return content;
  }
  static async write(File: Bun.BunFile, content: Uint8Array): Promise<void> {
    let writer = await File.writer();
    writer.write(content);
    writer.flush();
    writer.end();
  }
  static async append(File: Bun.BunFile, content: Uint8Array): Promise<void> {
    const handle = await openFile(File.name!, "a");

    try {
      await handle.writeFile(content);
    } finally {
      await handle.close();
    }
  }
}
