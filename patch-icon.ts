// By ChatGPT
import fs from "node:fs";
import path from "node:path";

type ResourceKey = number | string;

interface ResourceLeaf {
  bytes: Buffer;
  codePage: number;
  reserved: number;
}

interface ResourceNode {
  children: Map<ResourceKey, ResourceNode>;
  leaf?: ResourceLeaf;
}

interface Section {
  name: string;
  virtualSize: number;
  virtualAddress: number;
  rawSize: number;
  rawPointer: number;
}

const RT_ICON = 3;
const RT_GROUP_ICON = 14;

function fail(message: string): never {
  throw new Error(message);
}

function align(value: number, alignment: number): number {
  return Math.ceil(value / alignment) * alignment;
}

function root(): ResourceNode {
  return { children: new Map() };
}

function getNode(
  node: ResourceNode,
  key: ResourceKey,
  create = false,
): ResourceNode {
  let child = node.children.get(key);

  if (!child) {
    if (!create) fail(`Resource node not found: ${String(key)}`);
    child = root();
    node.children.set(key, child);
  }

  return child;
}

function setLeaf(
  node: ResourceNode,
  keys: ResourceKey[],
  leaf: ResourceLeaf,
): void {
  let current = node;

  for (const key of keys) {
    current = getNode(current, key, true);
  }

  current.leaf = leaf;
}

function getLeaf(
  node: ResourceNode,
  keys: ResourceKey[],
): ResourceLeaf | undefined {
  let current = node;

  for (const key of keys) {
    const next = current.children.get(key);
    if (!next) return undefined;
    current = next;
  }

  return current.leaf;
}

function readU16(data: Buffer, offset: number): number {
  if (offset < 0 || offset + 2 > data.length) {
    fail("Unexpected end of file.");
  }
  return data.readUInt16LE(offset);
}

function readU32(data: Buffer, offset: number): number {
  if (offset < 0 || offset + 4 > data.length) {
    fail("Unexpected end of file.");
  }
  return data.readUInt32LE(offset);
}

function writeU16(data: Buffer, offset: number, value: number): void {
  data.writeUInt16LE(value, offset);
}

function writeU32(data: Buffer, offset: number, value: number): void {
  data.writeUInt32LE(value >>> 0, offset);
}

function readString(data: Buffer, offset: number): string {
  const length = readU16(data, offset);
  const end = offset + 2 + length * 2;

  if (end > data.length) fail("Invalid PE resource string.");

  return data.toString("utf16le", offset + 2, end);
}

function keyOrder(a: ResourceKey, b: ResourceKey): number {
  if (typeof a === "string" && typeof b !== "string") return -1;
  if (typeof a !== "string" && typeof b === "string") return 1;

  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }

  return String(a).localeCompare(String(b));
}

function readIconFile(data: Buffer): Buffer[] {
  if (data.length < 6) fail("Invalid ICO file.");

  if (readU16(data, 0) !== 0 || readU16(data, 2) !== 1) {
    fail("The input file is not a valid ICO.");
  }

  const count = readU16(data, 4);

  if (count === 0 || 6 + count * 16 > data.length) {
    fail("Invalid ICO directory.");
  }

  const icons: Buffer[] = [];

  for (let i = 0; i < count; i++) {
    const entry = 6 + i * 16;
    const size = readU32(data, entry + 8);
    const offset = readU32(data, entry + 12);

    if (
      size === 0 ||
      offset < 6 + count * 16 ||
      offset + size > data.length
    ) {
      fail(`Invalid ICO image entry ${i}.`);
    }

    icons.push(Buffer.from(data.subarray(offset, offset + size)));
  }

  return icons;
}

function parsePE(data: Buffer) {
  if (data.toString("ascii", 0, 2) !== "MZ") {
    fail("Not a Windows PE executable.");
  }

  const peOffset = readU32(data, 0x3c);

  if (data.toString("ascii", peOffset, peOffset + 4) !== "PE\0\0") {
    fail("Invalid PE signature.");
  }

  const coff = peOffset + 4;
  const sectionCount = readU16(data, coff + 2);
  const optionalSize = readU16(data, coff + 16);
  const optional = coff + 20;

  const magic = readU16(data, optional);

  if (magic !== 0x10b && magic !== 0x20b) {
    fail("Unsupported PE optional header.");
  }

  const is64 = magic === 0x20b;
  const directoryOffset = optional + (is64 ? 112 : 96);
  const numberOfDirectories = readU32(
    data,
    optional + (is64 ? 108 : 92),
  );

  if (numberOfDirectories <= 2) {
    fail("PE does not have a resource data directory.");
  }

  const resourceRva = readU32(data, directoryOffset + 16);
  const resourceSize = readU32(data, directoryOffset + 20);

  if (!resourceRva || !resourceSize) {
    fail("Executable has no existing resource section.");
  }

  const sectionTable = optional + optionalSize;
  const sections: Section[] = [];

  for (let i = 0; i < sectionCount; i++) {
    const offset = sectionTable + i * 40;

    sections.push({
      name: data.toString("ascii", offset, offset + 8)
        .replace(/\0.*$/, ""),
      virtualSize: readU32(data, offset + 8),
      virtualAddress: readU32(data, offset + 12),
      rawSize: readU32(data, offset + 16),
      rawPointer: readU32(data, offset + 20),
    });
  }

  const rsrcSection = sections.find(
    (section) =>
      resourceRva >= section.virtualAddress &&
      resourceRva < section.virtualAddress +
        Math.max(section.virtualSize, section.rawSize),
  );

  if (!rsrcSection || rsrcSection==undefined) {
    throw new Error("Cannot locate resource section.");
  }

  const rsrcOffset =
    rsrcSection.rawPointer +
    resourceRva -
    rsrcSection.virtualAddress;

  function rvaToOffset(rva: number): number {
    if (rsrcSection && rva < rsrcSection.virtualAddress) {
      fail("Invalid resource RVA.");
    }

    const section = sections.find(
      (s) =>
        rva >= s.virtualAddress &&
        rva < s.virtualAddress + s.rawSize,
    );

    if (!section) fail(`Cannot map RVA 0x${rva.toString(16)}.`);

    const offset = section.rawPointer + rva - section.virtualAddress;

    if (offset >= data.length) fail("Resource outside executable.");

    return offset;
  }

  return {
    coff,
    optional,
    optionalSize,
    sectionCount,
    sectionTable,
    directoryOffset,
    resourceRva,
    resourceSize,
    rsrcOffset,
    sections,
    rvaToOffset,
  };
}

function parseResources(
  data: Buffer,
  pe: ReturnType<typeof parsePE>,
): ResourceNode {
  const result = root();
  const visited = new Set<number>();

  function directory(relative: number, depth: number, node: ResourceNode) {
    if (depth > 8) fail("Resource tree is too deep.");
    if (visited.has(relative)) fail("Circular resource directory.");
    visited.add(relative);

    const offset = pe.rsrcOffset + relative;

    const named = readU16(data, offset + 12);
    const ids = readU16(data, offset + 14);
    const count = named + ids;

    if (offset + 16 + count * 8 > data.length) {
      fail("Invalid resource directory.");
    }

    for (let i = 0; i < count; i++) {
      const entry = offset + 16 + i * 8;
      const name = readU32(data, entry);
      const target = readU32(data, entry + 4);

      const key: ResourceKey =
        name & 0x80000000
          ? readString(data, pe.rsrcOffset + (name & 0x7fffffff))
          : name;

      const child = getNode(node, key, true);
      const targetOffset = target & 0x7fffffff;

      if (target & 0x80000000) {
        directory(targetOffset, depth + 1, child);
      } else {
        const descriptor = pe.rsrcOffset + targetOffset;

        const rva = readU32(data, descriptor);
        const size = readU32(data, descriptor + 4);
        const codePage = readU32(data, descriptor + 8);
        const reserved = readU32(data, descriptor + 12);

        const fileOffset = pe.rvaToOffset(rva);

        if (size > data.length - fileOffset) {
          fail("Invalid resource data size.");
        }

        child.leaf = {
          bytes: Buffer.from(data.subarray(fileOffset, fileOffset + size)),
          codePage,
          reserved,
        };
      }
    }

    visited.delete(relative);
  }

  directory(0, 0, result);
  return result;
}

interface DirectoryRecord {
  node: ResourceNode;
  offset: number;
  entries: [ResourceKey, ResourceNode][];
}

function serializeResources(
  tree: ResourceNode,
  sectionRva: number,
): Buffer {
  let cursor = 0;

  const directories: DirectoryRecord[] = [];
  const strings = new Map<string, number>();

  function allocate(size: number, alignment = 1): number {
    cursor = align(cursor, alignment);
    const result = cursor;
    cursor += size;
    return result;
  }

  function collect(node: ResourceNode): void {
    if (node.leaf) return;

    const entries = [...node.children.entries()].sort(
      ([a], [b]) => keyOrder(a, b),
    );

    const offset = allocate(16 + entries.length * 8, 4);

    directories.push({ node, offset, entries });

    for (const [key, child] of entries) {
      if (typeof key === "string" && !strings.has(key)) {
        strings.set(
          key,
          allocate(2 + Buffer.byteLength(key, "utf16le"), 2),
        );
      }

      if (!child.leaf) collect(child);
    }
  }

  collect(tree);

  const stringEnd = cursor;

  const leaves: {
    leaf: ResourceLeaf;
    descriptor: number;
    blob: number;
  }[] = [];

  function collectLeaves(node: ResourceNode): void {
    if (node.leaf) {
      const descriptor = allocate(16, 4);
      const blob = allocate(node.leaf.bytes.length, 4);

      leaves.push({ leaf: node.leaf, descriptor, blob });
      return;
    }

    for (const child of node.children.values()) {
      collectLeaves(child);
    }
  }

  collectLeaves(tree);

  const output = Buffer.alloc(align(cursor, 4));

  for (const record of directories) {
    const { node, offset, entries } = record;

    const namedCount = entries.filter(
      ([key]) => typeof key === "string",
    ).length;

    writeU16(output, offset + 12, namedCount);
    writeU16(output, offset + 14, entries.length - namedCount);

    entries.forEach(([key, child], index) => {
      const entry = offset + 16 + index * 8;

      if (typeof key === "string") {
        writeU32(output, entry, 0x80000000 | strings.get(key)!);
      } else {
        writeU32(output, entry, key);
      }

      const target = child.leaf
        ? leaves.find((item) => item.leaf === child.leaf)!.descriptor
        : directories.find((item) => item.node === child)!.offset;

      writeU32(
        output,
        entry + 4,
        child.leaf ? target : 0x80000000 | target,
      );
    });
  }

  for (const [value, offset] of strings) {
    const encoded = Buffer.from(value, "utf16le");
    writeU16(output, offset, encoded.length / 2);
    encoded.copy(output, offset + 2);
  }

  for (const item of leaves) {
    writeU32(output, item.descriptor, sectionRva + item.blob);
    writeU32(output, item.descriptor + 4, item.leaf.bytes.length);
    writeU32(output, item.descriptor + 8, item.leaf.codePage);
    writeU32(output, item.descriptor + 12, item.leaf.reserved);

    item.leaf.bytes.copy(output, item.blob);
  }

  return output.subarray(0, cursor);
}

function replaceIcons(
  tree: ResourceNode,
  ico: Buffer,
): void {
  const icons = readIconFile(ico);

  const oldGroup = getNode(tree, RT_GROUP_ICON);
  const firstGroup = oldGroup.children.values().next().value as
    | ResourceNode
    | undefined;

  const firstLanguage = firstGroup?.children.keys().next().value;
  const language =
    typeof firstLanguage === "number" ? firstLanguage : 0;

  // Remove all previous icon resources.
  tree.children.delete(RT_ICON);
  tree.children.delete(RT_GROUP_ICON);

  const iconGroup = Buffer.alloc(6 + icons.length * 14);

  writeU16(iconGroup, 2, 1);
  writeU16(iconGroup, 4, icons.length);

  for (let i = 0; i < icons.length; i++) {

    const icon = icons[i];

    if (!icon) {
      fail(`Missing icon image at index ${i}`);
    }

    const entry = 6 + i * 14;
    const icoEntry = 6 + i * 16;

    // Copy the ICO image metadata.
    ico.copy(iconGroup, entry, icoEntry, icoEntry + 8);

    writeU32(iconGroup, entry + 8, icon.length);
    writeU16(iconGroup, entry + 12, i + 1);

    setLeaf(
      tree,
      [RT_ICON, i + 1, language],
      {
        bytes: icon,
        codePage: 0,
        reserved: 0,
      },
    );
  }

  setLeaf(
    tree,
    [RT_GROUP_ICON, 1, language],
    {
      bytes: iconGroup,
      codePage: 0,
      reserved: 0,
    },
  );
}

function patchPE(input: Buffer, ico: Buffer): Buffer {
  const pe = parsePE(input);
  const tree = parseResources(input, pe);

  replaceIcons(tree, ico);

  const fileAlignment = readU32(input, pe.optional + 36);
  const sectionAlignment = readU32(input, pe.optional + 32);

  if (!fileAlignment || !sectionAlignment) {
    fail("Invalid PE alignment.");
  }

  const newVirtualAddress = align(
    Math.max(
      ...pe.sections.map(
        (s) => s.virtualAddress + Math.max(s.virtualSize, s.rawSize),
      ),
    ),
    sectionAlignment,
  );

  const newRawPointer = align(input.length, fileAlignment);

  const sectionContent = serializeResources(
    tree,
    newVirtualAddress,
  );

  const rawSize = align(sectionContent.length, fileAlignment);

  const newSectionHeader = pe.sectionTable + pe.sectionCount * 40;
  const firstRaw = Math.min(
    ...pe.sections.map((s) => s.rawPointer),
  );

  if (newSectionHeader + 40 > firstRaw) {
    fail(
      "No room for another PE section header. " +
      "Cannot safely patch this executable.",
    );
  }

  const output = Buffer.alloc(newRawPointer + rawSize);
  input.copy(output);

  sectionContent.copy(output, newRawPointer);

  // New section header.
  output.write(".rsrc2\0\0", newSectionHeader, 8, "ascii");

  writeU32(output, newSectionHeader + 8, sectionContent.length);
  writeU32(output, newSectionHeader + 12, newVirtualAddress);
  writeU32(output, newSectionHeader + 16, rawSize);
  writeU32(output, newSectionHeader + 20, newRawPointer);

  writeU32(output, newSectionHeader + 24, 0);
  writeU32(output, newSectionHeader + 28, 0);
  writeU16(output, newSectionHeader + 32, 0);
  writeU16(output, newSectionHeader + 34, 0);

  // Initialized data + readable.
  writeU32(output, newSectionHeader + 36, 0x40000040);

  // COFF header.
  writeU16(output, pe.coff + 2, pe.sectionCount + 1);

  // Resource data directory.
  writeU32(output, pe.directoryOffset + 16, newVirtualAddress);
  writeU32(output, pe.directoryOffset + 20, sectionContent.length);

  // SizeOfImage.
  writeU32(
    output,
    pe.optional + 56,
    align(newVirtualAddress + sectionContent.length, sectionAlignment),
  );

  // SizeOfInitializedData.
  writeU32(
    output,
    pe.optional + 8,
    readU32(input, pe.optional + 8) + rawSize,
  );

  // CheckSum must be recalculated or zeroed.
  writeU32(output, pe.optional + 64, 0);

  return output;
}

function main(): void {
  const [inputPath, icoPath, outputPath] = Bun.argv.slice(2);

  if (!inputPath || !icoPath || !outputPath) {
    fail(
      "Usage: bun icon-patcher.ts <input.exe> <icon.ico> <output.exe>",
    );
  }

  if (!fs.existsSync(inputPath)) fail("Input EXE not found.");
  if (!fs.existsSync(icoPath)) fail("ICO file not found.");

  const input = fs.readFileSync(inputPath);
  const ico = fs.readFileSync(icoPath);

  const patched = patchPE(input, ico);

  fs.mkdirSync(path.dirname(path.resolve(outputPath)), {
    recursive: true,
  });

  fs.writeFileSync(outputPath, patched);

  console.log(`Icon patched successfully: ${outputPath}`);
}

main();