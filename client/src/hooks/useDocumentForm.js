import { useState } from 'react';
import { EMPTY_FORM, inferClientFileType } from '../constants.js';

export function useDocumentForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [fileKey, setFileKey] = useState(0);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setForm((prev) => ({ ...prev, file: null }));
      return true;
    }
    const inferred = inferClientFileType(file.name);
    if (!inferred) {
      return false;
    }
    setForm((prev) => ({
      ...prev,
      file,
      fileName: prev.fileName || file.name.replace(/\.[^.]+$/, ''),
      fileType: inferred,
      fileSizeBytes: String(file.size)
    }));
    return true;
  }

  function clearFile() {
    setForm((prev) => ({ ...prev, file: null }));
    setFileKey((value) => value + 1);
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFileKey((value) => value + 1);
  }

  function startEdit(doc) {
    setEditingId(doc.id);
    setForm({
      fileName: doc.fileName,
      fileType: doc.fileType,
      fileSizeBytes: String(doc.fileSizeBytes ?? ''),
      status: doc.status,
      author: doc.author || '',
      file: null
    });
  }

  function toPayload() {
    return {
      fileName: form.fileName.trim(),
      fileType: form.fileType,
      fileSizeBytes: Number(form.fileSizeBytes) || 0,
      status: form.status,
      author: form.author.trim(),
      file: form.file
    };
  }

  return {
    form,
    editingId,
    handleChange,
    handleFileChange,
    clearFile,
    resetForm,
    startEdit,
    toPayload,
    fileKey
  };
}
