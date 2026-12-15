function DocumentActions({
  doc,
  onEdit,
  onDelete,
  onDownload,
  onShare,
  onLeave
}) {
  return (
    <div className="row-actions">
      {doc.hasFile && (
        <button type="button" className="secondary" onClick={onDownload}>
          Скачать
        </button>
      )}
      {doc.canManage && (
        <button type="button" className="secondary" onClick={onShare}>
          Поделиться
        </button>
      )}
      {doc.canEdit && (
        <button type="button" className="secondary" onClick={onEdit}>
          Изменить
        </button>
      )}
      {doc.canManage && (
        <button type="button" className="danger" onClick={onDelete}>
          Удалить
        </button>
      )}
      {doc.access === 'shared' && (
        <button type="button" className="secondary" onClick={onLeave}>
          Убрать
        </button>
      )}
    </div>
  );
}

export default DocumentActions;
