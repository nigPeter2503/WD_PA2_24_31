import { constants } from 'node:fs';
import { lstat, mkdir, open, realpath, unlink } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { resolveUploadRoot } from './seed-previews.js';

// No supplied label is ever used in a storage path.
export async function preparePhotoRoot(uploadDir) {
  const root = await resolveUploadRoot(uploadDir);
  await mkdir(root, { recursive: true, mode: 0o700 });
  if ((await lstat(root)).isSymbolicLink() || (await realpath(root)) !== root) {
    throw new Error('The private photo folder changed.');
  }
  return root;
}

export async function createPhotoFile(root) {
  const key = `preview-${randomUUID()}`;
  const target = path.join(root, key);
  const handle = await open(target, 'wx', 0o600);
  return { key, target, handle };
}

// Only files exclusively created by this request enter this collection.
export async function discardPhotoFiles(owned) {
  await Promise.allSettled([...owned].map((file) => file.finished));
  for (const file of owned) {
    if (!file.target) {
      owned.delete(file);
      continue;
    }
    try {
      await unlink(file.target);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
    owned.delete(file);
  }
}

// Seed keys have subfolders. Check every component without following links.
export async function readPhotoFile(root, key) {
  if (
    typeof key !== 'string' ||
    key.includes('\0') ||
    key.includes('\\') ||
    path.isAbsolute(key) ||
    key.split('/').some((part) => !part || part === '.' || part === '..')
  ) {
    throw new Error('Invalid private photo key.');
  }
  let target = root;
  const parts = key.split('/');
  for (const [index, part] of parts.entries()) {
    target = path.join(target, part);
    const stat = await lstat(target);
    if (stat.isSymbolicLink() || (index < parts.length - 1 ? !stat.isDirectory() : !stat.isFile())) {
      throw new Error('The private photo path is not a plain file.');
    }
  }
  const relative = path.relative(root, await realpath(target));
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error('The private photo path escaped its root.');
  }
  const before = await lstat(target);
  const handle = await open(target, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const after = await handle.stat();
    if (!after.isFile() || before.ino !== after.ino || before.dev !== after.dev || after.size > 5_242_880) {
      throw new Error('The private photo file changed.');
    }
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}
