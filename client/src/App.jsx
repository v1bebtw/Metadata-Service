import { useState } from 'react';
import './App.css';
import DocumentChat from './components/DocumentChat.jsx';
import DocumentEditor from './components/DocumentEditor.jsx';
import DocumentList from './components/DocumentList.jsx';
import DocumentStats from './components/DocumentStats.jsx';
import LoginForm from './components/LoginForm.jsx';
import Notification from './components/Notification.jsx';
import ProfilePanel from './components/ProfilePanel.jsx';
import SharePanel from './components/SharePanel.jsx';
import { useAuth } from './hooks/useAuth.js';
import { capturePendingShare, useDocumentsLogic } from './hooks/useDocumentsLogic.js';
import { useSocket } from './hooks/useSocket.js';
import { LOBBY_ID } from './socket.js';

function App() {
  const {
    token,
    user,
    loading: authLoading,
    error: authError,
    info: authInfo,
    login,
    register,
    updateProfile,
    logout
  } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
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
    form,
    editingId,
    handleChange,
    handleFileChange,
    clearFile,
    resetForm,
    startEdit,
    fileKey,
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

  if (!token) {
    capturePendingShare();
    return (
      <LoginForm
        onLogin={login}
        onRegister={register}
        loading={authLoading}
        error={authError}
        info={authInfo}
      />
    );
  }

  return (
    <div className="shell app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">MS</span>
          <div>
            <strong>Metadata Service</strong>
            <p>Каталог документов и метаданных</p>
          </div>
        </div>
        <div className="top-actions">
          <span className="chip">{user.displayName || user.email}</span>
          <button type="button" className="secondary" onClick={() => setProfileOpen(true)}>
            Профиль
          </button>
          <button type="button" className="secondary" onClick={logout}>
            Выйти
          </button>
        </div>
      </header>

      <main className="app">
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
                fileKey={fileKey}
                hasExistingFile={Boolean(documents.find((doc) => doc.id === editingId)?.hasFile)}
                onChange={handleChange}
                onFileChange={handleFileChange}
                onFileClear={clearFile}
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
                  onDownload={handleDownload}
                  onShare={handleShare}
                  onLeave={handleLeave}
                />
                <DocumentChat
                  connected={connected}
                  roomId={roomId}
                  roomTitle={chatDoc?.fileName}
                  messages={messages}
                  typing={typing}
                  currentUser={user}
                  onJoinLobby={() => joinRoom(LOBBY_ID)}
                  onSend={sendMessage}
                  onTyping={sendTyping}
                />
              </div>
            </section>
      </main>
      {profileOpen && (
        <ProfilePanel
          user={user}
          loading={authLoading}
          onSave={updateProfile}
          onClose={() => setProfileOpen(false)}
        />
      )}
      <SharePanel
        shareState={shareState}
        onCopy={copyShareLink}
        onRotate={handleRotateShare}
        onRevoke={handleRevokeShare}
        onRevokeRecipient={handleRevokeRecipient}
        onClose={() => setShareState(null)}
      />
    </div>
  );
}

export default App;
