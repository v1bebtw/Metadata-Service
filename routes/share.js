const express = require('express');
const { Document, DocumentShare } = require('../models');
const { authenticate } = require('../middleware/auth');
const { toClient } = require('../lib/access');

const router = express.Router();

router.post('/:token', authenticate, async (req, res, next) => {
  try {
    const token = String(req.params.token || '').trim();
    const doc = await Document.findOne({ where: { shareToken: token } });
    if (!doc) {
      return res.status(404).json({
        success: false,
        error: 'Ссылка недействительна или доступ отозван'
      });
    }

    const userId = Number(req.user.id);
    if (Number(doc.userId) === userId) {
      return res.status(200).json({
        success: true,
        message: 'Это ваш документ',
        data: toClient(doc, req.user)
      });
    }

    await DocumentShare.findOrCreate({
      where: { documentId: doc.id, userId },
      defaults: { documentId: doc.id, userId }
    });

    res.status(200).json({
      success: true,
      message: 'Документ добавлен в ваш каталог',
      data: toClient(doc, req.user)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
