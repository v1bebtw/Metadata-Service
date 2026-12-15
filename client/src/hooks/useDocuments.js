import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addDocumentRequest,
  claimShareRequest,
  createShareRequest,
  deleteDocumentRequest,
  downloadDocumentFile,
  fetchDocumentsWithRetry,
  fetchSharesRequest,
  getErrorMessage,
  leaveDocumentRequest,
  revokeRecipientRequest,
  revokeShareRequest,
  rotateShareRequest,
  updateDocumentRequest
} from '../api.js';

function normalize(doc) {
  return {
    id: doc.id,
    fileName: doc.fileName,
    fileType: doc.fileType,
    fileSizeBytes: doc.fileSizeBytes,
    status: doc.status,
    author: doc.author || doc.metadata?.author || '',
    metadata: doc.metadata || {},
    hasFile: Boolean(doc.hasFile),
    isOwner: Boolean(doc.isOwner),
    canManage: Boolean(doc.canManage),
    canEdit: doc.canEdit !== false,
    access: doc.access || 'owner',
    shareToken: doc.shareToken || ''
  };
}

function toServer(payload) {
  return {
    fileName: payload.fileName,
    fileType: payload.fileType,
    fileSizeBytes: Number(payload.fileSizeBytes) || 0,
    status: payload.status,
    metadata: { author: payload.author || '' }
  };
}

function toFormData(payload) {
  const data = new FormData();
  data.append('fileName', payload.fileName);
  data.append('fileType', payload.fileType);
  data.append('fileSizeBytes', String(Number(payload.fileSizeBytes) || 0));
  data.append('status', payload.status);
  data.append('author', payload.author || '');
  data.append('metadata', JSON.stringify({ author: payload.author || '' }));
  if (payload.file) data.append('file', payload.file);
  return data;
}

export function useDocuments(enabled) {
  const [documents, setDocuments] = useState([]);
  const documentsRef = useRef(documents);
  documentsRef.current = documents;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const loadDocuments = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError('');
    setAttempt(0);
    try {
      const { data } = await fetchDocumentsWithRetry((current) => {
        setAttempt(current);
      });
      setDocuments((data.data || []).map(normalize));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setDocuments([]);
      setError('');
      return undefined;
    }
    loadDocuments();
    return undefined;
  }, [enabled, loadDocuments]);

  async function addDocument(payload) {
    const tempId = Date.now();
    const optimistic = { id: tempId, ...payload, hasFile: Boolean(payload.file), canManage: true, canEdit: true, isOwner: true, access: 'owner' };
    setDocuments((prev) => [...prev, optimistic]);
    try {
      const body = payload.file ? toFormData(payload) : toServer(payload);
      const { data } = await addDocumentRequest(body);
      const saved = normalize(data.data);
      setDocuments((prev) => prev.map((doc) => (doc.id === tempId ? saved : doc)));
      return { ok: true };
    } catch (err) {
      setDocuments((prev) => prev.filter((doc) => doc.id !== tempId));
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function updateDocument(id, payload) {
    const snapshot = documentsRef.current.find((doc) => doc.id === id);
    setDocuments((prev) => prev.map((doc) => (
      doc.id === id ? { ...doc, ...payload } : doc
    )));
    try {
      const body = payload.file ? toFormData(payload) : toServer(payload);
      const { data } = await updateDocumentRequest(id, body);
      const saved = normalize(data.data);
      setDocuments((prev) => prev.map((doc) => (doc.id === id ? saved : doc)));
      return { ok: true };
    } catch (err) {
      if (snapshot) {
        setDocuments((prev) => prev.map((doc) => (doc.id === id ? snapshot : doc)));
      }
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  function applyRemoteStatus(documentId, status) {
    setDocuments((prev) => prev.map((doc) => (
      doc.id === documentId || String(doc.id) === String(documentId)
        ? { ...doc, status }
        : doc
    )));
  }

  async function removeDocument(id) {
    const snapshot = documentsRef.current.find((doc) => doc.id === id);
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    try {
      await deleteDocumentRequest(id);
      return { ok: true };
    } catch (err) {
      if (snapshot) {
        setDocuments((prev) => [...prev, snapshot].sort((a, b) => a.id - b.id));
      }
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function downloadDocument(doc) {
    try {
      await downloadDocumentFile(doc.id, doc.fileName);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function claimShare(token) {
    try {
      const { data } = await claimShareRequest(token);
      await loadDocuments();
      return { ok: true, message: data.message, document: data.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function leaveShared(id) {
    try {
      await leaveDocumentRequest(id);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function openShare(id) {
    try {
      await createShareRequest(id);
      const { data } = await fetchSharesRequest(id);
      return { ok: true, data: data.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function rotateShare(id) {
    try {
      await rotateShareRequest(id);
      const { data } = await fetchSharesRequest(id);
      return { ok: true, data: data.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function revokeShare(id) {
    try {
      await revokeShareRequest(id);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  async function revokeRecipient(id, userId) {
    try {
      await revokeRecipientRequest(id, userId);
      const { data } = await fetchSharesRequest(id);
      return { ok: true, data: data.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  return {
    documents,
    loading,
    error,
    attempt,
    loadDocuments,
    addDocument,
    updateDocument,
    removeDocument,
    applyRemoteStatus,
    downloadDocument,
    claimShare,
    leaveShared,
    openShare,
    rotateShare,
    revokeShare,
    revokeRecipient
  };
}
