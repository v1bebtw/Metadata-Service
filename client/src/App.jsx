import './App.css';
import DocumentChat from './components/DocumentChat.jsx';
import DocumentEditor from './components/DocumentEditor.jsx';
import DocumentList from './components/DocumentList.jsx';
import DocumentStats from './components/DocumentStats.jsx';
import LoginForm from './components/LoginForm.jsx';
import Notification from './components/Notification.jsx';
import { useAuth } from './hooks/useAuth.js';
import { useDocumentsLogic } from './hooks/useDocumentsLogic.js';
import { useSocket } from './hooks/useSocket.js';
import { LOBBY_ID } from './socket.js';

function App() {
  const { token, user, loading: authLoading, error: authError, login, logout } = useAuth();
  const {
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
    applyRemoteStatus,
    form,
    editingId,
    handleChange,
    resetForm,
    startEdit,
    documents
  } = useDocumentsLogic(Boolean(token));
  const {
    connected,
    roomId,
    messages,
    typing,
    liveNotice,
    setLiveNotice,
    joinRoom,
    sendMessage,
    sendTyping
  } = useSocket(token, user, {
    onDocumentStatus: (payload) => {
      applyRemoteStatus(payload.documentId, payload.status);
    }
  });

  const chatDoc = documents.find((doc) => String(doc.id) === String(roomId));

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">MS</span>
          <div>
            <strong>Metadata Service</strong>
            <p>Каталог документов и метаданных</p>
          </div>
        </div>
        {user ? (
          <div className="top-actions">
            <span className="chip">{user.email}</span>
            <button type="button" className="secondary" onClick={logout}>
              Выйти
            </button>
          </div>
        ) : null}
      </header>

      <main className="app">
        {!token ? (
          <LoginForm onLogin={login} loading={authLoading} error={authError} />
        ) : (
          <>
            <Notification
              message={liveNotice || notice}
              tone={liveNotice ? 'ok' : noticeTone}
              onClose={() => {
                if (liveNotice) setLiveNotice('');
                else setNotice('');
              }}
            />

            {loading && (
              <div className="banner">
                <span className="spinner" aria-hidden="true" />
                Загрузка документов
                {attempt > 1 ? ` · повтор ${attempt} из 3` : '…'}
              </div>
            )}

            {error && !loading && (
              <div className="banner banner-error">
                <p>{error}</p>
                <button type="button" onClick={loadDocuments}>Повторить</button>
              </div>
            )}

            <section className="layout">
              <DocumentEditor
                form={form}
                editingId={editingId}
                onChange={handleChange}
                onSubmit={handleSubmit}
                onCancel={resetForm}
              />

              <div className="stack">
                <DocumentStats stats={stats} />
                <DocumentList
                  visible={visible}
                  filterType={filterType}
                  onFilterChange={setFilterType}
                  selectedId={roomId}
                  onSelect={(doc) => joinRoom(doc.id)}
                  onEdit={startEdit}
                  onDelete={handleRemove}
                />
                <DocumentChat
                  connected={connected}
                  roomId={roomId}
                  roomTitle={chatDoc?.fileName}
                  messages={messages}
                  typing={typing}
                  currentEmail={user?.email}
                  onJoinLobby={() => joinRoom(LOBBY_ID)}
                  onSend={sendMessage}
                  onTyping={sendTyping}
                />
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
