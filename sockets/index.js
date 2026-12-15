const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { Document } = require('../models');
const { canView } = require('../lib/access');
const { setDocumentStatusEmitter } = require('../lib/events');
const { ChatMessage, toClient, loadHistory } = require('../mongo/chatMessage');

function clientOrigins() {
  const extra = String(process.env.CLIENT_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost',
    'http://127.0.0.1',
    'http://localhost:80',
    'http://127.0.0.1:80',
    ...extra
  ];
}

const CLIENT_ORIGINS = clientOrigins();
const LOBBY = 'lobby';

async function assertRoomAccess(user, documentId) {
  const slug = String(documentId || LOBBY);
  if (!slug || slug === LOBBY) return true;
  const doc = await Document.findByPk(slug);
  if (!doc) return false;
  return canView(user, doc);
}

let io = null;

function roomName(documentId) {
  return `doc:${documentId || LOBBY}`;
}

function attachSockets(httpServer) {
  setDocumentStatusEmitter(emitDocumentStatus);
  io = new Server(httpServer, {
    cors: {
      origin: CLIENT_ORIGINS,
      methods: ['GET', 'POST']
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Требуется JWT для сокета'));
    }

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch (err) {
      next(new Error('Недействительный или просроченный токен'));
    }
  });

  io.on('connection', (socket) => {
    const displayName = socket.user.name || 'Пользователь';
    const userId = socket.user.id;
    console.log('User connected', socket.id, displayName);

    socket.join(roomName(LOBBY));
    io.emit('presence', {
      type: 'join',
      name: displayName,
      userId,
      socketId: socket.id
    });
    loadHistory(LOBBY)
      .then((history) => socket.emit('chat_history', history))
      .catch(() => socket.emit('chat_history', []));

    socket.on('join_document', async (documentId) => {
      const roomSlug = String(documentId || LOBBY);
      const allowed = await assertRoomAccess(socket.user, roomSlug);
      if (!allowed) {
        socket.emit('chat_error', { error: 'Нет доступа к чату этого документа' });
        return;
      }
      const nextRoom = roomName(roomSlug);
      for (const room of socket.rooms) {
        if (room.startsWith('doc:') && room !== nextRoom) {
          socket.leave(room);
        }
      }
      socket.join(nextRoom);
      socket.to(nextRoom).emit('room_user', {
        type: 'join',
        name: displayName,
        userId,
        documentId: roomSlug
      });
      try {
        const history = await loadHistory(roomSlug);
        socket.emit('chat_history', history);
      } catch (err) {
        socket.emit('chat_history', []);
      }
    });

    socket.on('leave_document', (documentId) => {
      const room = roomName(documentId);
      socket.leave(room);
      socket.to(room).emit('room_user', {
        type: 'leave',
        name: displayName,
        userId,
        documentId: documentId || LOBBY
      });
    });

    socket.on('chat_message', async (payload = {}) => {
      const text = String(payload.text || '').trim().slice(0, 500);
      if (!text) return;

      const documentId = String(payload.documentId || LOBBY);
      const allowed = await assertRoomAccess(socket.user, documentId);
      if (!allowed) {
        socket.emit('chat_error', { error: 'Нет доступа к чату этого документа' });
        return;
      }
      let message = {
        documentId,
        text,
        name: displayName,
        userId,
        at: new Date().toISOString()
      };

      try {
        const saved = await ChatMessage.create({
          room: documentId,
          authorName: displayName,
          userId,
          text
        });
        message = toClient(saved);
      } catch (err) {
        console.error('Не удалось сохранить сообщение чата:', err.message);
      }

      io.to(roomName(documentId)).emit('chat_message', message);
    });

    socket.on('typing', async (payload = {}) => {
      const documentId = payload.documentId || LOBBY;
      const allowed = await assertRoomAccess(socket.user, documentId);
      if (!allowed) return;
      socket.to(roomName(documentId)).emit('typing', {
        documentId,
        name: displayName,
        userId,
        typing: Boolean(payload.typing)
      });
    });

    socket.on('disconnect', () => {
      console.log('User disconnected', socket.id, displayName);
      io.emit('presence', {
        type: 'leave',
        name: displayName,
        userId,
        socketId: socket.id
      });
    });
  });

  return io;
}

function emitDocumentStatus(payload) {
  if (!io) return;
  io.emit('document_status', payload);
}

module.exports = {
  attachSockets,
  emitDocumentStatus,
  LOBBY
};
