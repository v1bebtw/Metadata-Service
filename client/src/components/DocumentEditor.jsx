import { STATUS_LABEL, STATUSES, TYPES, formatSize } from '../constants.js';

function DocumentEditor({
  form,
  editingId,
  fileKey,
  hasExistingFile,
  onChange,
  onFileChange,
  onFileClear,
  onSubmit,
  onCancel
}) {
  const typeLocked = Boolean(form.file || hasExistingFile);

  function handleNameChange(event) {
    event.target.setCustomValidity('');
    onChange(event);
  }

  function handleFormSubmit(event) {
    const nameInput = event.target.elements.fileName;
    if (nameInput?.value && !String(nameInput.value).trim()) {
      event.preventDefault();
      nameInput.setCustomValidity('Имя файла не должно состоять только из пробелов');
      nameInput.reportValidity();
      return;
    }
    nameInput?.setCustomValidity('');
    onSubmit(event);
  }

  function handleDrop(event) {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    onFileChange({ target: { files: [file] } });
  }

  return (
    <aside className="card form-card">
      <h2>{editingId !== null ? 'Редактирование' : 'Новый документ'}</h2>
      <p className="hint">
        {editingId !== null
          ? hasExistingFile
            ? 'Можно заменить файл на новую версию.'
            : 'Прикрепите pdf, docx или изображение — до 10 МБ.'
          : 'Можно сразу прикрепить файл или сначала добавить карточку, а файл — через «Изменить».'}
      </p>

      <form onSubmit={handleFormSubmit}>
        <div className="file-field">
          <span>Файл</span>
          {form.file ? (
            <div className="file-chosen">
              <div>
                <strong>{form.file.name}</strong>
                <span className="meta">
                  {formatSize(form.file.size)}
                  {editingId !== null && hasExistingFile ? ' · заменит текущий' : ' · будет загружен'}
                </span>
              </div>
              <button type="button" className="secondary" onClick={onFileClear}>
                Сбросить
              </button>
            </div>
          ) : (
            <label
              className="file-drop"
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              <input
                name="file"
                type="file"
                accept=".pdf,.docx,.png,.jpg,.jpeg,.gif,.webp"
                onChange={onFileChange}
                key={fileKey}
              />
              <strong>{hasExistingFile ? 'Заменить файл' : 'Прикрепить файл'}</strong>
              <span>
                Перетащите сюда или нажмите · pdf, docx, png, jpg · до 10 МБ
              </span>
            </label>
          )}
        </div>

        <label>
          Имя файла
          <input
            name="fileName"
            value={form.fileName}
            onChange={handleNameChange}
            placeholder="report.pdf"
            required
            minLength={2}
            maxLength={50}
          />
        </label>

        <label>
          Тип
          <select
            name="fileType"
            value={form.fileType}
            onChange={onChange}
            disabled={typeLocked}
          >
            {TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          {typeLocked && (
            <span className="meta">Тип берётся из загруженного файла и его нельзя сменить</span>
          )}
        </label>

        <label>
          Статус
          <select name="status" value={form.status} onChange={onChange}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{STATUS_LABEL[status]}</option>
            ))}
          </select>
        </label>

        <label>
          Автор
          <textarea
            name="author"
            value={form.author}
            onChange={onChange}
            placeholder="Иванов И.И."
            rows={2}
            maxLength={150}
          />
        </label>

        <div className="actions">
          <button type="submit">
            {editingId !== null ? 'Сохранить' : 'Добавить в каталог'}
          </button>
          {editingId !== null && (
            <button type="button" className="secondary" onClick={onCancel}>
              Отмена
            </button>
          )}
        </div>
      </form>
    </aside>
  );
}

export default DocumentEditor;
