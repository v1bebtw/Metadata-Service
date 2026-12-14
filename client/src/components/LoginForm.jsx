import { useState } from 'react';

const DEMOS = [
  { email: 'user@metadata.local', password: 'user123', label: 'user' },
  { email: 'user2@metadata.local', password: 'user123', label: 'user2' },
  { email: 'admin@metadata.local', password: 'admin123', label: 'admin' }
];

function LoginForm({ onLogin, loading, error }) {
  const [email, setEmail] = useState('user@metadata.local');
  const [password, setPassword] = useState('user123');

  async function handleSubmit(event) {
    event.preventDefault();
    await onLogin(email, password);
  }

  return (
    <div className="login-screen">
      <section className="login-hero">
        <div className="login-hero-brand">
          <span className="logo">MS</span>
          <strong>Metadata Service</strong>
        </div>
        <h1>Каталог документов<br />в одном месте</h1>
        <p className="login-hero-lead">
          Метаданные, статусы и живой чат по файлам — с JWT и ролями.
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
              <p>user видит своё, admin — весь список</p>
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
          <div className="login-head">
            <h2>Вход в каталог</h2>
            <p className="login-sub">Без JWT API документов недоступен</p>
          </div>

          <form onSubmit={handleSubmit}>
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
                autoComplete="current-password"
                required
              />
            </label>
            {error ? <p className="form-error">{error}</p> : null}
            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? 'Вход…' : 'Войти'}
            </button>
          </form>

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
        </aside>
      </section>
    </div>
  );
}

export default LoginForm;
