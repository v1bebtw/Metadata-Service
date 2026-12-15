import { useState } from 'react';
import { LOBBY_ID } from '../socket.js';

function DocumentChat({
  connected,
  roomId,
  roomTitle,
  messages,
  typing,
  currentUser,
  onJoinLobby,
  onSend,
  onTyping
}) {
  const [text, setText] = useState('');
  const isLobby = roomId === LOBBY_ID;

  function handleSubmit(event) {
    event.preventDefault();
    onSend(text);
    setText('');
    onTyping(false);
  }

  return (
    <div className="card chat-card">
      <div className="toolbar">
        <h2>Чат</h2>
        <span className={connected ? 'chip chip-live' : 'chip'}>
          {connected ? 'сокет онлайн' : 'нет сокета'}
        </span>
      </div>
      <p className="hint">
        Комната: {isLobby ? 'общий чат каталога' : roomTitle || `документ ${roomId}`}.
        Нажмите строку файла в каталоге, чтобы войти в его комнату.
      </p>
      {!isLobby ? (
        <button type="button" className="secondary" onClick={onJoinLobby}>
          Вернуться в общий чат
        </button>
      ) : null}

      <ul className="chat-log">
        {messages.length === 0 ? (
          <li className="empty">Пока нет сообщений в этой комнате.</li>
        ) : (
          messages.map((item, index) => (
            <li
              key={item._id || `${item.at}-${index}`}
              className={
                Number(item.userId) === Number(currentUser?.id) ? 'chat-mine' : ''
              }
            >
              <strong>{item.name || 'Участник'}</strong>
              <span>{item.text}</span>
            </li>
          ))
        )}
      </ul>
      {typing ? <p className="chat-typing">{typing}</p> : null}

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            onTyping(Boolean(event.target.value.trim()));
          }}
          placeholder="Сообщение…"
          maxLength={500}
          disabled={!connected}
        />
        <button type="submit" disabled={!connected || !text.trim()}>
          Отправить
        </button>
      </form>
    </div>
  );
}

export default DocumentChat;
