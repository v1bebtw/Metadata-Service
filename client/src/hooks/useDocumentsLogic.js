import { useEffect, useState } from 'react';
import { MAX_FILE_BYTES } from '../constants.js';
import { useDocuments } from './useDocuments.js';
import { useDocumentForm } from './useDocumentForm.js';
import { useDocumentFilter } from './useDocumentFilter.js';

const PENDING_SHARE = 'pending-share';

export function readShareToken() {
  const match = window.location.pathname.match(/^\/share\/([^/?#]+)$/);
  if (!match?.[1]) return '';
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function capturePendingShare() {
  const token = readShareToken();
  if (token) {
    sessionStorage.setItem(PENDING_SHARE, token);
  }
}

export function useDocumentsLogic(enabled) {
  const {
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
  } = useDocuments(enabled);
  const formState = useDocumentForm();
  const { filterType, setFilterType, visible } = useDocumentFilter(documents);
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState('ok');
  const [shareState, setShareState] = useState(null);

  useEffect(() => {
    document.title = enabled ? `Документы (${documents.length})` : 'Metadata Service';
    return () => {
      document.title = 'Metadata Service';
    };
  }, [documents.length, enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    const token = readShareToken() || sessionStorage.getItem(PENDING_SHARE);
    if (!token) return undefined;
    let cancelled = false;
    claimShare(token).then((result) => {
      if (cancelled) return;
      sessionStorage.removeItem(PENDING_SHARE);
      window.history.replaceState({}, '', '/');
      if (result.ok) {
        showNotice(result.message || 'Документ добавлен по ссылке');
      } else {
        showNotice(result.error, 'error');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const stats = {
    total: documents.length,
    pdf: documents.filter((d) => d.fileType === 'pdf').length,
    docx: documents.filter((d) => d.fileType === 'docx').length,
    image: documents.filter((d) => d.fileType === 'image').length
  };

  function showNotice(message, tone = 'ok') {
    setNoticeTone(tone);
    setNotice(message);
  }

  function handleFilePick(event) {
    const ok = formState.handleFileChange(event);
    if (ok === false) {
      showNotice('Разрешены только pdf, docx и изображения', 'error');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = formState.toPayload();
    if (!payload.fileName) return;
    if (payload.fileName.length < 2) {
      showNotice('Имя файла должно содержать не менее 2 символов', 'error');
      return;
    }
    if (payload.file && payload.file.size > MAX_FILE_BYTES) {
      showNotice('Размер файла не может превышать 10 МБ', 'error');
      return;
    }
    if (payload.file && payload.fileSizeBytes > MAX_FILE_BYTES) {
      showNotice('Размер файла не может превышать 10 МБ', 'error');
      return;
    }

    if (formState.editingId !== null) {
      const result = await updateDocument(formState.editingId, payload);
      if (!result.ok) {
        showNotice(result.error, 'error');
        return;
      }
      showNotice('Документ обновлён');
    } else {
      const result = await addDocument(payload);
      if (!result.ok) {
        showNotice(result.error, 'error');
        return;
      }
      showNotice(payload.file ? 'Документ загружен' : 'Карточка добавлена в каталог');
    }

    formState.resetForm();
  }

  async function handleRemove(id) {
    const result = await removeDocument(id);
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    if (formState.editingId === id) formState.resetForm();
    showNotice('Документ удалён');
  }

  async function handleDownload(doc) {
    const result = await downloadDocument(doc);
    if (!result.ok) showNotice(result.error, 'error');
  }

  async function handleShare(doc) {
    const result = await openShare(doc.id);
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    setShareState({ document: doc, ...result.data });
  }

  async function handleRotateShare() {
    if (!shareState?.document) return;
    const result = await rotateShare(shareState.document.id);
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    setShareState((prev) => ({ ...prev, ...result.data }));
    showNotice('Ссылка обновлена, старая больше не действует');
  }

  async function handleRevokeShare() {
    if (!shareState?.document) return;
    const result = await revokeShare(shareState.document.id);
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    setShareState(null);
    showNotice('Доступ по ссылке отозван');
  }

  async function handleRevokeRecipient(userId) {
    if (!shareState?.document) return;
    const result = await revokeRecipient(shareState.document.id, userId);
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    setShareState((prev) => ({ ...prev, ...result.data }));
  }

  async function handleLeave(id) {
    const result = await leaveShared(id);
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    showNotice('Документ убран из вашего каталога');
  }

  async function copyShareLink() {
    if (!shareState?.shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareState.shareUrl);
      showNotice('Ссылка скопирована');
    } catch {
      showNotice(shareState.shareUrl);
    }
  }

  return {
    documents,
    visible,
    stats,
    loading,
    error,
    attempt,
    loadDocuments,
    filterType,
    setFilterType,
    notice,
    noticeTone,
    setNotice,
    handleSubmit,
    handleRemove,
    handleDownload,
    handleShare,
    handleLeave,
    handleRotateShare,
    handleRevokeShare,
    handleRevokeRecipient,
    copyShareLink,
    shareState,
    setShareState,
    applyRemoteStatus,
    ...formState,
    handleFileChange: handleFilePick
  };
}
