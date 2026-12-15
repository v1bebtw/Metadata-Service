const crypto = require('crypto');
const { Op } = require('sequelize');
const { DocumentShare } = require('../models');

function canManage(user, doc) {
  return Boolean(
    user && doc && (user.role === 'admin' || Number(doc.userId) === Number(user.id))
  );
}

async function canView(user, doc) {
  if (!user || !doc) return false;
  if (canManage(user, doc)) return true;
  const row = await DocumentShare.findOne({
    where: { documentId: doc.id, userId: Number(user.id) }
  });
  return Boolean(row);
}

async function listScopeWhere(user) {
  if (user.role === 'admin') return {};
  const shares = await DocumentShare.findAll({
    where: { userId: Number(user.id) },
    attributes: ['documentId']
  });
  const ids = shares.map((row) => row.documentId);
  const or = [{ userId: user.id }];
  if (ids.length) {
    or.push({ id: { [Op.in]: ids } });
  }
  return { [Op.or]: or };
}

function newShareToken() {
  return crypto.randomBytes(24).toString('base64url');
}

function publicShareUrl(token) {
  const base = String(process.env.CLIENT_PUBLIC_URL || '').replace(/\/$/, '')
    || 'http://localhost:5173';
  return `${base}/share/${token}`;
}

function toClient(doc, user) {
  const json = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const storageKey = json.storageKey;
  const manage = canManage(user, json);
  delete json.storageKey;
  if (!manage) {
    delete json.shareToken;
  }
  return {
    ...json,
    author: json.metadata?.author || '',
    hasFile: Boolean(storageKey),
    isOwner: Number(json.userId) === Number(user.id),
    canManage: manage,
    canEdit: true,
    access: Number(json.userId) === Number(user.id)
      ? 'owner'
      : (user.role === 'admin' ? 'admin' : 'shared')
  };
}

module.exports = {
  canManage,
  canView,
  listScopeWhere,
  newShareToken,
  publicShareUrl,
  toClient
};
