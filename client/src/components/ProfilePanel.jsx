import { useState } from 'react';

function ProfilePanel({ user, loading, onSave, onClose }) {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const result = await onSave({
      displayName,
      email,
      currentPassword,
      newPassword
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNotice(result.message || 'Сохранено');
    setCurrentPassword('');
    setNewPassword('');
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="card share-card profile-card" onClick={(event) => event.stopPropagation()} role="dialog">
        <h2>Профиль</h2>
        <p className="hint">
          Имя видно другим в чате. Почта в чате не показывается.
        </p>
        <form onSubmit={handleSubmit}>
          <label>
            Имя аккаунта
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              minLength={2}
              maxLength={40}
              required
            />
          </label>
          <label>
            Почта
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Текущий пароль
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="нужен для смены почты или пароля"
            />
          </label>
          <label>
            Новый пароль
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={6}
              placeholder="оставьте пустым, если не меняете"
            />
          </label>
          {notice ? <p className="form-ok">{notice}</p> : null}
          {error ? <p className="form-error">{error}</p> : null}
          <div className="actions">
            <button type="submit" disabled={loading}>
              {loading ? 'Сохранение…' : 'Сохранить'}
            </button>
            <button type="button" className="secondary" onClick={onClose}>
              Закрыть
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProfilePanel;
