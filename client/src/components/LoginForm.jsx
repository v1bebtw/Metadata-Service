import { useState } from 'react';

const DEMOS = [
  { email: 'user@metadata.local', password: 'user123', label: 'user' },
  { email: 'user2@metadata.local', password: 'user123', label: 'user2' },
  { email: 'admin@metadata.local', password: 'admin123', label: 'admin' }
];

function LoginForm({
  onLogin,
  onRegister,
  loading,
  error,
  info
}) {
  const [mode, setMode] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('user@metadata.local');
  const [password, setPassword] = useState('user123');
  const [passwordRepeat, setPasswordRepeat] = useState('');
  const [localError, setLocalError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setLocalError('');
    if (mode === 'register') {
      if (password !== passwordRepeat) {
        setLocalError('Пароли не совпадают');
        return;
      }
      const ok = await onRegister({ displayName, email, password });
      if (ok) {
        setMode('login');
        setPassword('');
        setPasswordRepeat('');
      }
      return;
    }
    await onLogin(email, password);
  }

  const shownError = localError || error;

  return (
    <div className="login-screen">
      <section className="login-hero">
        <div className="login-hero-brand">
          <span className="logo">MS</span>
          <strong>Metadata Service</strong>
        </div>
        <h1>Каталог документов<br />в одном месте</h1>
        <p className="login-hero-lead">
          {window.location.pathname.startsWith('/share/')
            ? 'Войдите, чтобы файл по ссылке появился в вашем каталоге и чате.'
            : 'Метаданные, статусы и живой чат по файлам — с JWT и ролями.'}
        </p>
        <ul className="login-features">
          <li>
            <span>01</span>
            <div>
              <strong>Каталог</strong>
              <p>pdf, docx, image и фильтры по типу</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>Доступ</strong>
              <p>свои файлы, ссылки и подтверждённая почта</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>Сокеты</strong>
              <p>чат лобби и комнаты документов</p>
            </div>
          </li>
        </ul>
        <div className="login-preview">
          <article>
            <b>diploma_draft.docx</b>
            <small>docx · загружен</small>
          </article>
          <article>
            <b>analytics_report.pdf</b>
            <small>pdf · обработка</small>
          </article>
          <article>
            <b>photo_scan.png</b>
            <small>image · готов</small>
          </article>
        </div>
      </section>

      <section className="login-panel">
        <aside className="card form-card login-card">
          <div className="login-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'login-tab active' : 'login-tab'}
              onClick={() => setMode('login')}
            >
              Вход
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'login-tab active' : 'login-tab'}
              onClick={() => {
                setMode('register');
                setEmail('');
                setPassword('');
                setPasswordRepeat('');
              }}
            >
              Регистрация
            </button>
          </div>

          <div className="login-head">
            <h2>{mode === 'login' ? 'Вход в каталог' : 'Новый аккаунт'}</h2>
            <p className="login-sub">
              {mode === 'login'
                ? 'Введите почту и пароль, чтобы открыть каталог.'
                : 'Придумайте имя, укажите почту и пароль. Имя будет видно другим в чате.'}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <label>
                Имя аккаунта
                <input
                  type="text"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  autoComplete="nickname"
                  minLength={2}
                  maxLength={40}
                  required
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label>
              Пароль
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={6}
                required
              />
            </label>
            {mode === 'register' && (
              <label>
                Повтор пароля
                <input
                  type="password"
                  value={passwordRepeat}
                  onChange={(event) => setPasswordRepeat(event.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>
            )}
            {info ? <p className="form-ok">{info}</p> : null}
            {shownError ? <p className="form-error">{shownError}</p> : null}
            <button type="submit" className="login-submit" disabled={loading}>
              {loading
                ? 'Подождите…'
                : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="login-demos">
              <p>Демо-аккаунты</p>
              <div>
                {DEMOS.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    className={email === demo.email ? 'login-demo active' : 'login-demo'}
                    onClick={() => {
                      setEmail(demo.email);
                      setPassword(demo.password);
                    }}
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}

export default LoginForm;
