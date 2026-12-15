function SharePanel({
  shareState,
  onCopy,
  onRotate,
  onRevoke,
  onRevokeRecipient,
  onClose
}) {
  if (!shareState) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="card share-card" onClick={(event) => event.stopPropagation()} role="dialog">
        <h2>Доступ к «{shareState.document?.fileName}»</h2>
        <p className="hint">
          Получатель входит в аккаунт и открывает ссылку — файл появляется в его каталоге
          вместе с тем же чатом. Он сможет просматривать и редактировать документ.
        </p>
        <label>
          Ссылка
          <input readOnly value={shareState.shareUrl || ''} />
        </label>
        <div className="actions">
          <button type="button" onClick={onCopy}>Скопировать</button>
          <button type="button" className="secondary" onClick={onRotate}>Новая ссылка</button>
          <button type="button" className="danger" onClick={onRevoke}>Отозвать доступ</button>
        </div>
        <h3>Кто уже открыл ссылку</h3>
        {shareState.recipients?.length ? (
          <ul className="share-list">
            {shareState.recipients.map((row) => (
              <li key={row.id}>
                <span>{row.displayName || 'Пользователь'}</span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => onRevokeRecipient(row.userId)}
                >
                  Отозвать
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Пока никто не принял ссылку.</p>
        )}
        <button type="button" className="secondary" onClick={onClose}>Закрыть</button>
      </div>
    </div>
  );
}

export default SharePanel;
