import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readdir, readFile, realpath, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';

// Draws the preview pictures of the seed and publishes them in UPLOAD_DIR.
//
// The set is immutable and lives in <NAMESPACE>/<digest of the whole set>. It is
// written to a staging folder first and renamed into place, so an interrupted
// run never leaves a half-written set under the final name. A staging folder
// left by a killed run is never read and never removed. Nothing outside
// NAMESPACE is written, changed or deleted.

export const NAMESPACE = 'gradstudio-seed';

const SERVER_DIR = fileURLToPath(new URL('..', import.meta.url));
const WIDTH = 320;
const HEIGHT = 240;

export class PreviewError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PreviewError';
  }
}

// --- PNG -------------------------------------------------------------------

function adler32(bytes) {
  let a = 1;
  let b = 0;
  for (const byte of bytes) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function uint32(value) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

// Stored blocks only. zlib may compress the same input differently in another
// Node version, and the bytes must be the same everywhere.
function zlibStored(data) {
  const parts = [Buffer.from([0x78, 0x01])];
  for (let start = 0; start < data.length; start += 0xffff) {
    const block = data.subarray(start, start + 0xffff);
    const header = Buffer.alloc(5);
    header[0] = start + block.length === data.length ? 1 : 0;
    header.writeUInt16LE(block.length, 1);
    header.writeUInt16LE(0xffff - block.length, 3);
    parts.push(header, block);
  }
  parts.push(uint32(adler32(data)));
  return Buffer.concat(parts);
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  return Buffer.concat([uint32(data.length), body, uint32(crc32(body))]);
}

// pixels holds one palette index from 0 to 15 per pixel.
function encodePng(pixels, palette) {
  const rowBytes = WIDTH / 2;
  const raw = Buffer.alloc((rowBytes + 1) * HEIGHT);
  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 2) {
      const at = y * WIDTH + x;
      raw[y * (rowBytes + 1) + 1 + x / 2] = (pixels[at] << 4) | pixels[at + 1];
    }
  }
  // Bit depth 4, colour type 3 (palette), no interlace.
  const header = Buffer.concat([uint32(WIDTH), uint32(HEIGHT), Buffer.from([4, 3, 0, 0, 0])]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(palette.join(''), 'hex')),
    chunk('IDAT', zlibStored(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- Drawing ---------------------------------------------------------------

// Every palette: wall, floor, light, shape, shape edge, accent, paper, ink.
const PALETTES = [
  ['f6ead7', 'd9b98c', 'f7cf6b', '26445f', '16293a', 'c4512d', 'fffaf0', '2b2b2b'],
  ['dfeaf0', 'a9c0c9', 'ffffff', '7b2d3b', '4d1a24', 'e0a030', 'fdf6e3', '22313a'],
  ['e9efe0', 'b3c199', 'f3e08a', '35563f', '1f3526', 'd9713c', 'fffdf5', '26302a'],
  ['f3e1dd', 'd3a79b', 'fbe9c0', '4b3a66', '2d2240', 'b8434e', 'fff8f2', '33283a'],
];

const DIGIT_ROWS = {
  0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711',
  5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717',
};

function createCanvas() {
  const pixels = new Uint8Array(WIDTH * HEIGHT);
  function fill(left, top, right, bottom, color, isInside = () => true) {
    const endY = Math.min(HEIGHT, Math.ceil(bottom));
    const endX = Math.min(WIDTH, Math.ceil(right));
    for (let y = Math.max(0, Math.floor(top)); y < endY; y += 1) {
      for (let x = Math.max(0, Math.floor(left)); x < endX; x += 1) {
        if (isInside(x, y)) {
          pixels[y * WIDTH + x] = color;
        }
      }
    }
  }
  return {
    pixels,
    rect: (x, y, width, height, color) => fill(x, y, x + width, y + height, color),
    ellipse: (cx, cy, rx, ry, color) => fill(cx - rx, cy - ry, cx + rx, cy + ry, color, (x, y) => (
      ((x - cx) * ry) ** 2 + ((y - cy) * rx) ** 2 <= (rx * ry) ** 2
    )),
    diamond: (cx, cy, rx, ry, color) => fill(cx - rx, cy - ry, cx + rx, cy + ry, color, (x, y) => (
      Math.abs(x - cx) * ry + Math.abs(y - cy) * rx <= rx * ry
    )),
    number: (value, x, y, size, color) => {
      [...String(value).padStart(2, '0')].forEach((digit, place) => {
        [...DIGIT_ROWS[digit]].forEach((bits, row) => {
          for (let column = 0; column < 3; column += 1) {
            if (Number(bits) & (4 >> column)) {
              const left = x + (place * 4 + column) * size;
              fill(left, y + row * size, left + size, y + (row + 1) * size, color);
            }
          }
        });
      });
    },
  };
}

function drawGraduationCap(canvas, x, y) {
  canvas.rect(x - 34, y, 68, 36, 4);
  canvas.ellipse(x, y + 36, 34, 10, 4);
  canvas.diamond(x, y, 78, 30, 3);
  canvas.rect(x + 54, y, 4, 48, 5);
  canvas.ellipse(x + 56, y + 52, 7, 11, 5);
}

function drawProfileSheet(canvas, x, y) {
  canvas.rect(x - 40, y - 46, 84, 112, 4);
  canvas.rect(x - 44, y - 50, 84, 112, 6);
  canvas.rect(x - 34, y - 40, 26, 30, 5);
  for (let line = 0; line < 6; line += 1) {
    canvas.rect(x - 34, y + line * 9, line % 2 ? 48 : 64, 3, 3);
  }
  canvas.rect(x, y - 36, 30, 4, 7);
  canvas.rect(x, y - 26, 22, 3, 7);
}

function drawTwoFlowers(canvas, x, y) {
  for (const [offset, color] of [[-34, 5], [34, 3]]) {
    canvas.rect(x + offset - 2, y, 4, 66, 4);
    canvas.ellipse(x + offset - 17, y, 14, 9, color);
    canvas.ellipse(x + offset + 17, y, 14, 9, color);
    canvas.ellipse(x + offset, y - 16, 9, 15, color);
    canvas.ellipse(x + offset, y + 14, 9, 13, color);
    canvas.ellipse(x + offset, y, 8, 8, 2);
  }
}

const MOTIFS = {
  graduation: drawGraduationCap,
  profile: drawProfileSheet,
  couple: drawTwoFlowers,
};

function drawPreview(motif, number) {
  const canvas = createCanvas();
  const step = number - 1;
  canvas.rect(0, 0, WIDTH, HEIGHT, 0);
  canvas.ellipse(40 + (step * 53) % 240, 46 + (step * 7) % 22, 26, 26, 2);
  canvas.rect(0, 176, WIDTH, 64, 1);
  canvas.ellipse(160, 196, 104, 15, 0);
  MOTIFS[motif](canvas, 128 + (step * 17) % 66, 92 + (step * 11) % 28);
  // The plate with the number tells the pictures of one booking apart.
  canvas.rect(262, 206, 48, 28, 6);
  canvas.number(number, 269, 210, 5, 7);
  return encodePng(canvas.pixels, PALETTES[step % PALETTES.length]);
}

function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

// photos: [{ id, number, motif }]. Touches no disk.
export function drawPreviewSet(photos) {
  const files = photos.map(({ id, number, motif }) => {
    const bytes = drawPreview(motif, number);
    return { id, name: `${id}.png`, bytes, sha256: sha256(bytes) };
  });
  const digest = sha256(files.map((file) => `${file.name} ${file.sha256}\n`).join(''));
  return {
    digest,
    files: files.map((file) => ({ ...file, storageKey: `${NAMESPACE}/${digest}/${file.name}` })),
  };
}

// --- Upload folder ---------------------------------------------------------

async function statOrNull(target) {
  try {
    return await lstat(target);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

function isInside(parent, child) {
  const relative = path.relative(parent, child);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

// A link or a junction reports itself as a symbolic link here.
async function requireRealFolder(folder) {
  const stats = await statOrNull(folder);
  if (stats === null) {
    return false;
  }
  if (!stats.isDirectory() || path.relative(await realpath(folder), folder) !== '') {
    throw new PreviewError('The upload folder holds a link or a file where a plain folder is expected.');
  }
  return true;
}

// Resolves UPLOAD_DIR and refuses a folder that is not private. A relative path
// starts at server/, whatever the current folder is. Changes nothing.
export async function resolveUploadRoot(uploadDir) {
  if (typeof uploadDir !== 'string' || uploadDir.trim() === '') {
    throw new PreviewError('UPLOAD_DIR is required.');
  }
  if (uploadDir.includes('\0') || /^[\\/]{2}/.test(uploadDir)) {
    throw new PreviewError('UPLOAD_DIR must be a folder on this machine.');
  }
  const serverDir = await realpath(SERVER_DIR);
  const wanted = path.resolve(serverDir, uploadDir);

  // Links above the folder are followed, so that the place checked below is the
  // place that is written to. The folder itself must not be a link.
  const missing = [];
  let existing = wanted;
  while ((await statOrNull(existing)) === null) {
    missing.unshift(path.basename(existing));
    const parent = path.dirname(existing);
    if (parent === existing) {
      throw new PreviewError('UPLOAD_DIR is on a drive that does not exist.');
    }
    existing = parent;
  }
  if (existing === wanted && (await lstat(wanted)).isSymbolicLink()) {
    throw new PreviewError('UPLOAD_DIR must not be a link.');
  }
  const root = path.join(await realpath(existing), ...missing);
  if (!(await lstat(await realpath(existing))).isDirectory()) {
    throw new PreviewError('UPLOAD_DIR must be a folder.');
  }

  const repository = path.dirname(serverDir);
  const isPublic = isInside(root, serverDir)
    || (isInside(serverDir, root) && !isInside(path.join(serverDir, 'uploads'), root))
    || ['.git', 'client', 'docs', 'mock'].some((name) => isInside(path.join(repository, name), root));
  if (isPublic || root === path.parse(root).root) {
    throw new PreviewError('UPLOAD_DIR must be a private folder: server/uploads, or one outside the project.');
  }
  return root;
}

// Returns the names that are missing. Anything unexpected is refused, because
// the seed never overwrites or removes a file it cannot recognise.
async function findMissing(folder, files) {
  const expected = new Map(files.map((file) => [file.name, file]));
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = expected.get(entry.name);
    if (!file || !entry.isFile() || sha256(await readFile(path.join(folder, entry.name))) !== file.sha256) {
      throw new PreviewError('The published previews hold an unknown or changed file. Move it away and seed again.');
    }
    expected.delete(entry.name);
  }
  return [...expected.keys()];
}

// A virus scanner may hold a new file for a moment on Windows.
async function renameWithRetry(from, to) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      if (attempt === 5 || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) {
        throw error;
      }
      await delay(100 * attempt);
    }
  }
}

// Makes the whole set available under its final name and checks it there. A
// complete set is used again. Missing files are put back.
export async function publishPreviewSet(root, { digest, files }) {
  await mkdir(root, { recursive: true, mode: 0o700 });
  const namespace = path.join(root, NAMESPACE);
  const published = path.join(namespace, digest);
  await requireRealFolder(root);
  if (!(await requireRealFolder(namespace))) {
    await mkdir(namespace, { recursive: true, mode: 0o700 });
    await requireRealFolder(namespace);
  }
  if ((await requireRealFolder(published)) && (await findMissing(published, files)).length === 0) {
    return;
  }

  const staging = path.join(namespace, `.staging-${randomUUID()}`);
  await mkdir(staging, { mode: 0o700 });
  try {
    for (const file of files) {
      await writeFile(path.join(staging, file.name), file.bytes, { flag: 'wx', mode: 0o600, flush: true });
    }
    if ((await findMissing(staging, files)).length > 0) {
      throw new PreviewError('The previews could not be written completely.');
    }
    if (await requireRealFolder(published)) {
      for (const name of await findMissing(published, files)) {
        await renameWithRetry(path.join(staging, name), path.join(published, name));
      }
    } else {
      try {
        await renameWithRetry(staging, published);
      } catch (error) {
        // Another run may have published the same set in the meantime.
        if (!(await requireRealFolder(published))) {
          throw error;
        }
      }
    }
  } finally {
    await removeStaging(staging, files);
  }
  if ((await findMissing(published, files)).length > 0) {
    throw new PreviewError('The previews could not be published completely.');
  }
}

// Removes only the files this run wrote, then the empty folder.
async function removeStaging(staging, files) {
  if ((await statOrNull(staging)) === null) {
    return;
  }
  for (const file of files) {
    if ((await statOrNull(path.join(staging, file.name))) !== null) {
      await unlink(path.join(staging, file.name));
    }
  }
  await rmdir(staging);
}
