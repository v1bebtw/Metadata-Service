const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const CLIENT_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const LOBBY = 'lobby';

let io = null;

function roomName(documentId) {
  return `doc:${documentId || LOBBY}`;
}

function attachSockets(httpServer) {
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
    const email = socket.user.email;
    console.log('User connected', socket.id, email);

    socket.join(roomName(LOBBY));
    io.emit('presence', {
      type: 'join',
      email,
      socketId: socket.id
    });

    socket.on('join_document', (documentId) => {
      const nextRoom = roomName(documentId);
      for (const room of socket.rooms) {
        if (room.startsWith('doc:') && room !== nextRoom) {
          socket.leave(room);
        }
      }
      socket.join(nextRoom);
      socket.to(nextRoom).emit('room_user', {
        type: 'join',
        email,
        documentId: documentId || LOBBY
      });
    });

    socket.on('leave_document', (documentId) => {
      const room = roomName(documentId);
      socket.leave(room);
      socket.to(room).emit('room_user', {
        type: 'leave',
        email,
        documentId: documentId || LOBBY
      });
    });

    socket.on('chat_message', (payload = {}) => {
      const text = String(payload.text || '').trim();
      if (!text) return;

      const documentId = payload.documentId || LOBBY;
      io.to(roomName(documentId)).emit('chat_message', {
        documentId,
        text: text.slice(0, 500),
        email,
        at: new Date().toISOString()
      });
    });

    socket.on('typing', (payload = {}) => {
      const documentId = payload.documentId || LOBBY;
      socket.to(roomName(documentId)).emit('typing', {
        documentId,
        email,
        typing: Boolean(payload.typing)
      });
    });

    socket.on('disconnect', () => {
      console.log('User disconnected', socket.id, email);
      io.emit('presence', {
        type: 'leave',
        email,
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
