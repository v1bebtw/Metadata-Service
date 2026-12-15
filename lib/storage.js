const crypto = require('crypto');
const fsp = require('fs/promises');
const path = require('path');
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand
} = require('@aws-sdk/client-s3');

function driver() {
  const explicit = String(process.env.STORAGE_DRIVER || '').toLowerCase();
  if (explicit === 's3' || process.env.S3_BUCKET) return 's3';
  return 'local';
}

function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));
}

function makeKey(originalName) {
  const ext = path.extname(originalName || '').slice(0, 12);
  return `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
}

let s3;

function s3Client() {
  if (!s3) {
    const endpoint = process.env.S3_ENDPOINT || undefined;
    s3 = new S3Client({
      region: process.env.S3_REGION || 'auto',
      endpoint,
      forcePathStyle: Boolean(endpoint),
      credentials: process.env.S3_ACCESS_KEY_ID
        ? {
          accessKeyId: process.env.S3_ACCESS_KEY_ID,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY
        }
        : undefined
    });
  }
  return s3;
}

async function saveBuffer({ buffer, originalName, mimeType }) {
  const key = makeKey(originalName);
  if (driver() === 's3') {
    await s3Client().send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimeType
    }));
    return key;
  }

  const dir = uploadDir();
  await fsp.mkdir(dir, { recursive: true });
  await fsp.writeFile(path.join(dir, key), buffer);
  return key;
}

async function readBuffer(key) {
  if (driver() === 's3') {
    const out = await s3Client().send(new GetObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key
    }));
    return Buffer.from(await out.Body.transformToByteArray());
  }
  return fsp.readFile(path.join(uploadDir(), key));
}

async function removeObject(key) {
  if (!key) return;
  try {
    if (driver() === 's3') {
      await s3Client().send(new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key
      }));
      return;
    }
    await fsp.unlink(path.join(uploadDir(), key));
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('Не удалось удалить файл из хранилища:', err.message);
    }
  }
}

module.exports = {
  driver,
  saveBuffer,
  readBuffer,
  removeObject
};
