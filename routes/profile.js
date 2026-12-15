const express = require('express');
const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { signToken } = require('./auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Пользователь не найден' });
    }
    res.status(200).json({ success: true, data: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.patch('/', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Пользователь не найден' });
    }

    const displayName = req.body.displayName !== undefined
      ? String(req.body.displayName).trim()
      : undefined;
    const newEmail = req.body.email !== undefined
      ? String(req.body.email).trim().toLowerCase()
      : undefined;
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = req.body.newPassword !== undefined
      ? String(req.body.newPassword)
      : undefined;

    const needsSecret = Boolean((newEmail && newEmail !== user.email) || newPassword);
    if (needsSecret) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          error: 'Для смены почты или пароля укажите текущий пароль'
        });
      }
      const matches = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!matches) {
        return res.status(401).json({ success: false, error: 'Неверный текущий пароль' });
      }
    }

    if (displayName !== undefined) {
      if (displayName.length < 2 || displayName.length > 40) {
        return res.status(400).json({
          success: false,
          error: 'Имя должно содержать от 2 до 40 символов'
        });
      }
      user.displayName = displayName;
    }

    if (newPassword !== undefined && newPassword !== '') {
      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Новый пароль должен содержать не менее 6 символов'
        });
      }
      user.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (newEmail && newEmail !== user.email) {
      if (!EMAIL_RE.test(newEmail)) {
        return res.status(400).json({ success: false, error: 'Некорректный формат email' });
      }
      const taken = await User.findOne({
        where: {
          email: newEmail,
          id: { [Op.ne]: user.id }
        }
      });
      if (taken) {
        return res.status(409).json({
          success: false,
          error: 'Этот email уже занят'
        });
      }
      user.email = newEmail;
    }

    await user.save();
    const token = signToken(user);
    res.status(200).json({
      success: true,
      token,
      message: 'Профиль обновлён',
      data: user.toSafeJSON()
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
