import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";

const file = process.env.DATA_FILE || "data/db.json";

export const db = {
  nextProjectId: 1,
  nextTaskId: 1,
  projects: [],
  tasks: [],
};

export async function load() {
  try {
    const text = await readFile(file, "utf8");
    Object.assign(db, JSON.parse(text));
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}

export async function save() {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file + ".tmp", JSON.stringify(db, null, 2));
  await rename(file + ".tmp", file);
}
