import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isServerlessRuntime } from "@/lib/db";

const TMP_STORAGE_ROOT = path.resolve(os.tmpdir(), "epack-academy-storage");

export function getWritableUploadTarget(
  subFolder: "videos" | "subtitles",
  filename: string
): { absPath: string; storedPath: string } {
  const safeName = path.basename(filename);
  if (isServerlessRuntime()) {
    const dir = path.join(TMP_STORAGE_ROOT, "uploads", subFolder);
    fs.mkdirSync(dir, { recursive: true });
    return {
      absPath: path.join(dir, safeName),
      storedPath: `tmp://uploads/${subFolder}/${safeName}`,
    };
  }

  const localDir = path.join(process.cwd(), "storage", "uploads", subFolder);
  try {
    fs.mkdirSync(localDir, { recursive: true });
    return {
      absPath: path.join(localDir, safeName),
      storedPath: path.join("storage", "uploads", subFolder, safeName),
    };
  } catch {
    const dir = path.join(TMP_STORAGE_ROOT, "uploads", subFolder);
    fs.mkdirSync(dir, { recursive: true });
    return {
      absPath: path.join(dir, safeName),
      storedPath: `tmp://uploads/${subFolder}/${safeName}`,
    };
  }
}

export function resolveStoredMediaPath(storedPath: string): string | null {
  if (!storedPath) return null;

  if (storedPath.startsWith("tmp://")) {
    const rel = storedPath.slice("tmp://".length);
    const absPath = path.resolve(TMP_STORAGE_ROOT, rel);
    if (!absPath.startsWith(TMP_STORAGE_ROOT + path.sep)) return null;
    return fs.existsSync(absPath) ? absPath : null;
  }

  const storageRoot = path.resolve(process.cwd(), "storage");
  const absPath = path.resolve(process.cwd(), storedPath);
  if (!absPath.startsWith(storageRoot + path.sep)) return null;
  return fs.existsSync(absPath) ? absPath : null;
}
