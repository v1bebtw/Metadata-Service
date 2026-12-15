const express = require('express');
const multer = require('multer');
const { Document, DocumentShare, User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { documentStatus } = require('../lib/events');
const {
  canManage,
  canView,
  listScopeWhere,
  newShareToken,
  publicShareUrl,
  toClient
} = require('../lib/access');
const {
  MAX_FILE_BYTES,
  inferFileType,
  mimeForType,
  validateDocument,
  buildPayload
} = require('../lib/fileMeta');
const { saveBuffer, readBuffer, removeObject } = require('../lib/storage');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES }
});

function parseBody(req) {
  const body = { ...req.body };
  if (typeof body.metadata === 'string') {
    try {
      body.metadata = JSON.parse(body.metadata);
    } catch {
      body.metadata = {};
    }
  }
  if (body.fileSizeBytes !== undefined) {
    body.fileSizeBytes = Number(body.fileSizeBytes);
  }
  return body;
}

async function loadDocument(req, res) {
  const doc = await Document.findByPk(req.params.id);
  if (!doc) {
    res.status(404).json({
      success: false,
      error: `Документ с ID ${req.params.id} не найден`
    });
    return null;
  }
  return doc;
}

async function applyUploadedFile(doc, file, fallbackName) {
  const fileType = inferFileType(file.originalname, file.mimetype);
  if (!fileType) {
    const error = new Error('Недопустимый формат файла. Разрешены: pdf, docx, image');
    error.status = 400;
    throw error;
  }
  const mimeType = mimeForType(fileType, file.mimetype);
  const storageKey = await saveBuffer({
    buffer: file.buffer,
    originalName: file.originalname,
    mimeType
  });
  if (doc.storageKey) {
    await removeObject(doc.storageKey);
  }
  const nextName = String(fallbackName || doc.fileName || file.originalname).trim();
  await doc.update({
    storageKey,
    mimeType,
    fileType,
    fileSizeBytes: file.size,
    fileName: nextName
  });
  return doc;
}

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const where = await listScopeWhere(req.user);
    const documents = await Document.findAll({
      where,
      order: [['id', 'ASC']]
    });
    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents.map((doc) => toClient(doc, req.user))
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/file', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!(await canView(req.user, doc))) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    if (!doc.storageKey) {
      return res.status(404).json({ success: false, error: 'У документа нет загруженного файла' });
    }
    const buffer = await readBuffer(doc.storageKey);
    res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/file', upload.single('file'), async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!(await canView(req.user, doc))) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Прикрепите файл (поле file)' });
    }
    await applyUploadedFile(doc, req.file, doc.fileName);
    res.status(200).json({ success: true, data: toClient(doc, req.user) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/shares', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!canManage(req.user, doc)) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    const shares = await DocumentShare.findAll({
      where: { documentId: doc.id },
      include: [{ model: User, as: 'user', attributes: ['id', 'displayName'] }],
      order: [['id', 'ASC']]
    });
    res.status(200).json({
      success: true,
      data: {
        shareToken: doc.shareToken,
        shareUrl: doc.shareToken ? publicShareUrl(doc.shareToken) : null,
        recipients: shares.map((row) => ({
          id: row.id,
          userId: row.userId,
          displayName: row.user?.displayName || 'Пользователь'
        }))
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/share', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!canManage(req.user, doc)) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    if (!doc.shareToken) {
      await doc.update({ shareToken: newShareToken() });
    }
    res.status(200).json({
      success: true,
      data: {
        shareToken: doc.shareToken,
        shareUrl: publicShareUrl(doc.shareToken)
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/share/rotate', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!canManage(req.user, doc)) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    await doc.update({ shareToken: newShareToken() });
    res.status(200).json({
      success: true,
      data: {
        shareToken: doc.shareToken,
        shareUrl: publicShareUrl(doc.shareToken)
      }
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/share', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!canManage(req.user, doc)) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    await DocumentShare.destroy({ where: { documentId: doc.id } });
    await doc.update({ shareToken: null });
    res.status(200).json({
      success: true,
      message: 'Доступ по ссылке отозван'
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/shares/:userId', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!canManage(req.user, doc)) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    await DocumentShare.destroy({
      where: { documentId: doc.id, userId: req.params.userId }
    });
    res.status(200).json({ success: true, message: 'Доступ пользователя отозван' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/leave', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (Number(doc.userId) === Number(req.user.id)) {
      return res.status(400).json({ success: false, error: 'Владелец не может покинуть свой документ' });
    }
    await DocumentShare.destroy({
      where: { documentId: doc.id, userId: Number(req.user.id) }
    });
    res.status(200).json({ success: true, message: 'Документ убран из вашего каталога' });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!(await canView(req.user, doc))) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    res.status(200).json({ success: true, data: toClient(doc, req.user) });
  } catch (err) {
    next(err);
  }
});

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    const body = parseBody(req);
    if (req.file && !body.fileType) {
      body.fileType = inferFileType(req.file.originalname, req.file.mimetype);
    }
    if (req.file && !body.fileName) {
      body.fileName = req.file.originalname;
    }
    const error = validateDocument(body);
    if (error) {
      return res.status(400).json({ success: false, error });
    }
    if (req.file && !inferFileType(req.file.originalname, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        error: 'Недопустимый формат файла. Разрешены: pdf, docx, image'
      });
    }

    const doc = await Document.create({
      ...buildPayload(body),
      userId: req.user.id
    });
    if (req.file) {
      await applyUploadedFile(doc, req.file, body.fileName);
    }
    res.status(201).json({ success: true, data: toClient(doc, req.user) });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', upload.single('file'), async (req, res, next) => {
  try {
    const body = parseBody(req);
    const error = validateDocument(body);
    if (error) {
      return res.status(400).json({ success: false, error });
    }

    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!(await canView(req.user, doc))) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }

    const fromStatus = doc.status;
    if (doc.storageKey && !req.file) {
      body.fileType = doc.fileType;
    }
    await doc.update(buildPayload(body));
    if (req.file) {
      if (!inferFileType(req.file.originalname, req.file.mimetype)) {
        return res.status(400).json({
          success: false,
          error: 'Недопустимый формат файла. Разрешены: pdf, docx, image'
        });
      }
      await applyUploadedFile(doc, req.file, body.fileName);
    }

    if (fromStatus !== doc.status) {
      documentStatus({
        documentId: doc.id,
        fileName: doc.fileName,
        fromStatus,
        status: doc.status,
        name: req.user.name || 'Пользователь'
      });
    }

    res.status(200).json({ success: true, data: toClient(doc, req.user) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const doc = await loadDocument(req, res);
    if (!doc) return;
    if (!canManage(req.user, doc)) {
      return res.status(403).json({ success: false, error: 'Нет доступа к этому документу' });
    }
    const storageKey = doc.storageKey;
    await DocumentShare.destroy({ where: { documentId: doc.id } });
    await doc.destroy();
    await removeObject(storageKey);
    res.status(200).json({
      success: true,
      message: `Документ с ID ${req.params.id} удален`,
      data: toClient(doc, req.user)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
