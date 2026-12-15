import { useState } from 'react';
import {
  getErrorMessage,
  loginRequest,
  registerRequest,
  updateProfileRequest
} from '../api.js';

const USER_KEY = 'metadata-user';

function readUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function useAuth() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(readUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function login(email, password) {
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const { data } = await loginRequest(email, password);
      saveSession(data.token, data.data);
      setToken(data.token);
      setUser(data.data);
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function register({ displayName, email, password }) {
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const { data } = await registerRequest({ displayName, email, password });
      setInfo(data.message || 'Аккаунт создан. Теперь можно войти.');
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function updateProfile(payload) {
    setLoading(true);
    setError('');
    try {
      const { data } = await updateProfileRequest(payload);
      if (data.token) {
        saveSession(data.token, data.data);
        setToken(data.token);
      } else {
        localStorage.setItem(USER_KEY, JSON.stringify(data.data));
      }
      setUser(data.data);
      return { ok: true, message: data.message };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }

  return {
    token,
    user,
    loading,
    error,
    info,
    login,
    register,
    updateProfile,
    logout,
    setError,
    setInfo
  };
}
