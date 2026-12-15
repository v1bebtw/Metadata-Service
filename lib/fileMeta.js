const MAX_FILE_BYTES = Number(process.env.MAX_FILE_BYTES) || 10_000_000;
const ALLOWED_TYPES = ['pdf', 'docx', 'image'];
const ALLOWED_STATUSES = ['uploaded', 'processing', 'ready'];
const IMAGE_EXT = /\.(png|jpe?g|gif|webp)$/i;

function inferFileType(originalName, mime) {
  const name = String(originalName || '').toLowerCase();
  const type = String(mime || '').toLowerCase();

  if (name.endsWith('.pdf') || type === 'application/pdf') {
    return 'pdf';
  }
  if (
    name.endsWith('.docx')
    || type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (IMAGE_EXT.test(name) || type.startsWith('image/')) {
    return 'image';
  }
  return null;
}

function mimeForType(fileType, originalMime) {
  if (fileType === 'pdf') return 'application/pdf';
  if (fileType === 'docx') {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (originalMime && String(originalMime).startsWith('image/')) {
    return originalMime;
  }
  return 'application/octet-stream';
}

function validateDocument(body) {
  const { fileName, fileType, status } = body;

  if (!fileName || !fileType) {
    return "Поля 'fileName' и 'fileType' обязательны!";
  }

  if (String(fileName).trim().length < 2) {
    return 'Имя файла должно содержать не менее 2 символов';
  }

  if (!ALLOWED_TYPES.includes(String(fileType).toLowerCase())) {
    return `Недопустимый формат файла. Разрешены: ${ALLOWED_TYPES.join(', ')}`;
  }

  if (status && !ALLOWED_STATUSES.includes(status)) {
    return `Недопустимый статус. Разрешены: ${ALLOWED_STATUSES.join(', ')}`;
  }

  return null;
}

function buildPayload(body) {
  const metadata = body.metadata && typeof body.metadata === 'object'
    ? body.metadata
    : {};
  if (body.author !== undefined) {
    metadata.author = String(body.author || '');
  }

  return {
    fileName: String(body.fileName).trim(),
    fileType: String(body.fileType).toLowerCase(),
    fileSizeBytes: body.fileSizeBytes !== undefined ? Number(body.fileSizeBytes) || 0 : 0,
    uploadDate: body.uploadDate || new Date(),
    metadata,
    status: body.status || 'uploaded'
  };
}

module.exports = {
  MAX_FILE_BYTES,
  ALLOWED_TYPES,
  ALLOWED_STATUSES,
  inferFileType,
  mimeForType,
  validateDocument,
  buildPayload
};
