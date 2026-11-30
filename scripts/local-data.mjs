import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const folder = new URL("../.local-data/", import.meta.url);
const file = new URL("snapshot.json", folder);

export async function readSnapshot() {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

export async function saveSnapshot(snapshot) {
  await mkdir(folder, { recursive: true });
  const temporary = new URL(randomUUID() + ".json", folder);
  await writeFile(temporary, JSON.stringify(snapshot));
  try {
    await rename(temporary, file);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}
