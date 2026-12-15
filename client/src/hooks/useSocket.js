import { useCallback, useEffect, useRef, useState } from 'react';
import { connectSocket, LOBBY_ID } from '../socket.js';

function sameUser(payload, user) {
  if (!user) return false;
  if (payload.userId && user.id) return Number(payload.userId) === Number(user.id);
  return payload.name && user.displayName && payload.name === user.displayName;
}

export function useSocket(token, user, { onDocumentStatus } = {}) {
  const socketRef = useRef(null);
  const statusHandler = useRef(onDocumentStatus);
  statusHandler.current = onDocumentStatus;
  const [connected, setConnected] = useState(false);
  const [roomId, setRoomId] = useState(LOBBY_ID);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState('');
  const [liveNotice, setLiveNotice] = useState('');
  const typingTimer = useRef(null);

  useEffect(() => {
    if (!token) {
      setConnected(false);
      setMessages([]);
      setTyping('');
      return undefined;
    }

    const socket = connectSocket(token);
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join_document', LOBBY_ID);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('presence', (payload) => {
      if (sameUser(payload, user)) return;
      const who = payload.name || 'Участник';
      const verb = payload.type === 'join' ? 'подключился' : 'отключился';
      setLiveNotice(`${who} ${verb}`);
    });

    socket.on('room_user', (payload) => {
      if (sameUser(payload, user)) return;
      const who = payload.name || 'Участник';
      const verb = payload.type === 'join' ? 'зашёл в комнату' : 'вышел из комнаты';
      setLiveNotice(`${who} ${verb}`);
    });

    socket.on('chat_history', (history) => {
      setMessages(Array.isArray(history) ? history : []);
    });

    socket.on('chat_message', (payload) => {
      setMessages((prev) => {
        if (payload._id && prev.some((item) => item._id === payload._id)) {
          return prev;
        }
        return [...prev, payload];
      });
    });

    socket.on('typing', (payload) => {
      if (sameUser(payload, user)) return;
      const who = payload.name || 'Участник';
      setTyping(payload.typing ? `${who} печатает…` : '');
    });

    socket.on('document_status', (payload) => {
      statusHandler.current?.(payload);
      if (sameUser(payload, user)) return;
      const who = payload.name || 'Участник';
      setLiveNotice(
        `${who} сменил статус «${payload.fileName}»: ${payload.fromStatus} → ${payload.status}`
      );
    });

    socket.on('chat_error', (payload) => {
      setLiveNotice(payload?.error || 'Нет доступа к чату');
    });

    socket.on('connect_error', () => {
      setConnected(false);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, user?.id, user?.displayName]);

  const joinRoom = useCallback((documentId) => {
    const next = documentId || LOBBY_ID;
    const socket = socketRef.current;
    if (socket) {
      socket.emit('join_document', next);
    }
    setRoomId(next);
    setTyping('');
  }, []);

  const sendMessage = useCallback((text) => {
    const socket = socketRef.current;
    if (!socket || !text.trim()) return;
    socket.emit('chat_message', { documentId: roomId, text });
    socket.emit('typing', { documentId: roomId, typing: false });
  }, [roomId]);

  const sendTyping = useCallback((isTyping) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('typing', { documentId: roomId, typing: isTyping });
    clearTimeout(typingTimer.current);
    if (isTyping) {
      typingTimer.current = setTimeout(() => {
        socket.emit('typing', { documentId: roomId, typing: false });
      }, 1500);
    }
  }, [roomId]);

  return {
    connected,
    roomId,
    messages,
    typing,
    liveNotice,
    setLiveNotice,
    joinRoom,
    sendMessage,
    sendTyping,
    LOBBY_ID
  };
}
