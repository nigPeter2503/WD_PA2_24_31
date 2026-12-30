import { createHash } from 'node:crypto';
import multer from 'multer';
import { invalidFields } from './errors.js';
import { createPhotoFile, discardPhotoFiles, preparePhotoRoot } from './photo-storage.js';

const MAX_BYTES = 5_242_880;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff]);
const MESSAGES = {
  none: 'Vui lòng chọn ít nhất một ảnh.',
  count: 'Mỗi lần tải tối đa 10 ảnh.',
  type: 'Chỉ nhận ảnh PNG hoặc JPEG.',
  size: 'Mỗi ảnh tối đa 5 MB.',
};

function invalid(reason) {
  return invalidFields({ photos: MESSAGES[reason] });
}

function fileLabel(original, type) {
  // Multipart's ordinary filename parameter is decoded as Latin-1 by multer.
  // Recover UTF-8 bytes; extended parameters may already be Unicode.
  let name = original;
  if ([...name].every((character) => character.codePointAt(0) <= 255)) {
    try {
      name = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(name, 'latin1'));
    } catch {
      // Keep an already decoded extended parameter when it is not UTF-8 bytes.
    }
  }
  name = [
    ...name
      .split(/[\\/]/)
      .at(-1)
      .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
      .trim(),
  ]
    .slice(0, 255)
    .join('');
  return !name || name === '.' || name === '..' ? `anh-xem-truoc.${type === 'image/png' ? 'png' : 'jpg'}` : name;
}

function storageFor(root, owned) {
  return {
    _handleFile(req, file, callback) {
      // Register before the first asynchronous filesystem operation: a parser
      // error may otherwise finish cleanup while exclusive creation is pending.
      let finish;
      const saved = {
        finished: new Promise((resolve) => {
          finish = resolve;
        }),
      };
      owned.add(saved);
      const task = (async () => {
        let size = 0;
        let prefix = Buffer.alloc(0);
        const digest = createHash('sha256');
        try {
          Object.assign(saved, await createPhotoFile(root));
          for await (const chunk of file.stream) {
            size += chunk.length;
            if (prefix.length < 8) {
              prefix = Buffer.concat([prefix, chunk.subarray(0, 8 - prefix.length)]);
            }
            digest.update(chunk);
            // FileHandle.write can write fewer bytes than requested.
            let offset = 0;
            while (offset < chunk.length) {
              const result = await saved.handle.write(chunk, offset, chunk.length - offset);
              if (!result.bytesWritten) {
                throw new Error('The photo write made no progress.');
              }
              offset += result.bytesWritten;
            }
          }
          const signature = file.mimetype === 'image/png' ? PNG : JPEG;
          if (!prefix.subarray(0, signature.length).equals(signature)) {
            throw invalid('type');
          }
          if (size > MAX_BYTES || file.stream.truncated) {
            throw invalid('size');
          }
          return {
            storageKey: saved.key,
            size,
            digest: digest.digest(),
            fileName: fileLabel(file.originalname, file.mimetype),
          };
        } finally {
          try {
            await saved.handle?.close();
          } finally {
            finish();
          }
        }
      })();
      task.then((info) => callback(null, info), callback);
    },
    _removeFile(req, file, callback) {
      // One cleanup owner covers all files, including a failed partial write.
      callback(null);
    },
  };
}

// Authentication, role and initial assignment checks must run before this.
export async function receivePhotoUpload(req, res, uploadDir) {
  const root = await preparePhotoRoot(uploadDir);
  const owned = new Set();
  let count = 0;
  const parser = multer({
    preservePath: true,
    storage: storageFor(root, owned),
    // Headroom accepts exactly MAX_BYTES. Other parts are bounded but ignored.
    limits: { fileSize: MAX_BYTES + 1, files: 32, fields: 32, parts: 64, fieldSize: 4096, fieldNameSize: 100 },
    fileFilter(request, file, callback) {
      if (file.fieldname !== 'photos') {
        callback(null, false);
        return;
      }
      count += 1;
      if (count > 10) {
        callback(invalid('count'));
      } else if (!['image/png', 'image/jpeg'].includes(file.mimetype)) {
        callback(invalid('type'));
      } else {
        callback(null, true);
      }
    },
  }).any();
  try {
    await new Promise((resolve, reject) => parser(req, res, (error) => (error ? reject(error) : resolve())));
    if (!req.files?.length) {
      throw invalid('none');
    }
    return { files: req.files, owned };
  } catch (error) {
    await discardPhotoFiles(owned);
    if (error instanceof multer.MulterError) {
      throw invalid(error.code === 'LIMIT_FILE_SIZE' ? 'size' : 'count');
    }
    if (/multipart|boundary|unexpected end|part header/i.test(error.message)) {
      throw invalid('none');
    }
    throw error;
  }
}
