import { io } from 'socket.io-client';

function socketOrigin() {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
  if (apiUrl.startsWith('/')) {
    return window.location.origin;
  }
  return new URL(apiUrl).origin;
}

export function connectSocket(token) {
  return io(socketOrigin(), {
    auth: { token },
    autoConnect: true
  });
}

export const LOBBY_ID = 'lobby';
